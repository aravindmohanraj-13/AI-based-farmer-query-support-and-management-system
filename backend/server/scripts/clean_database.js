import { connectDB, MySQLCollection } from '../config/db.js';
import { getQueryDb } from '../models/Query.js';
import { getUserDb } from '../models/User.js';
import { getExpertDb } from '../models/Expert.js';

async function runCleanup() {
  console.log('🚀 Starting AgriSaarthi Database Deduplication & Cleanup...');
  await connectDB();

  const QueryDb = getQueryDb();
  const UserDb = getUserDb();
  const ExpertDb = getExpertDb();
  const ExpertCaseDb = new MySQLCollection('expert_cases');
  const ExpertResponseDb = new MySQLCollection('expert_responses');

  // 1. Deduplicate queries table
  console.log('\n--- Step 1: Deduplicating queries table ---');
  const allQueries = await QueryDb.find({});
  console.log(`Total queries found: ${allQueries.length}`);

  const seenQueries = new Map();
  const duplicateQueryIds = [];

  for (const q of allQueries) {
    const textKey = (q.query || q.query_text || '').trim().toLowerCase();
    const userKey = (q.user_id || 'guest').trim().toLowerCase();
    const dedupeKey = `${userKey}::${textKey}`;

    if (!seenQueries.has(dedupeKey)) {
      seenQueries.set(dedupeKey, q);
    } else {
      const original = seenQueries.get(dedupeKey);
      // Prefer keeping one that has an assigned expert or is resolved
      const isCurrentResolved = ['EXPERT_ANSWERED', 'RESOLVED', 'resolved', 'resolved_expert'].includes(q.status);
      const isOriginalResolved = ['EXPERT_ANSWERED', 'RESOLVED', 'resolved', 'resolved_expert'].includes(original.status);

      if (isCurrentResolved && !isOriginalResolved) {
        duplicateQueryIds.push(original.id);
        seenQueries.set(dedupeKey, q);
      } else {
        duplicateQueryIds.push(q.id);
      }
    }
  }

  console.log(`Identified ${duplicateQueryIds.length} duplicate queries out of ${allQueries.length}. Unique queries: ${seenQueries.size}`);

  if (duplicateQueryIds.length > 0) {
    for (const dupId of duplicateQueryIds) {
      await QueryDb.deleteOne({ id: dupId });
      await ExpertCaseDb.deleteMany({ query_id: dupId });
      await ExpertResponseDb.deleteMany({ query_id: dupId });
    }
    console.log(`✅ Successfully deleted ${duplicateQueryIds.length} duplicate query records and associated duplicate cases.`);
  }

  // 2. Clean up orphan and duplicate expert profiles
  console.log('\n--- Step 2: Cleaning orphan and duplicate expert profiles ---');
  const allUsers = await UserDb.find({});
  const validUserIds = new Set(allUsers.map(u => String(u.id || u._id)));
  const allExpertProfiles = await ExpertDb.find({});
  console.log(`Total expert profile rows: ${allExpertProfiles.length}`);

  let deletedOrphans = 0;
  const profilesByUser = new Map();

  for (const profile of allExpertProfiles) {
    const pUserId = String(profile.userId || '');
    if (!validUserIds.has(pUserId)) {
      await ExpertDb.deleteOne({ id: profile.id });
      deletedOrphans++;
      continue;
    }

    if (!profilesByUser.has(pUserId)) {
      profilesByUser.set(pUserId, [profile]);
    } else {
      profilesByUser.get(pUserId).push(profile);
    }
  }

  let deletedDuplicateProfiles = 0;
  for (const [uId, pList] of profilesByUser.entries()) {
    if (pList.length > 1) {
      pList.sort((a, b) => (b.crops?.length || 0) - (a.crops?.length || 0));
      for (let i = 1; i < pList.length; i++) {
        await ExpertDb.deleteOne({ id: pList[i].id });
        deletedDuplicateProfiles++;
      }
    }
  }

  console.log(`✅ Removed ${deletedOrphans} orphan expert profiles.`);
  console.log(`✅ Removed ${deletedDuplicateProfiles} duplicate expert profiles.`);

  // 3. Resynchronize expert workload counters
  console.log('\n--- Step 3: Resynchronizing expert workload and resolved counters ---');
  const remainingExperts = await ExpertDb.find({});
  const remainingQueries = await QueryDb.find({});

  for (const expert of remainingExperts) {
    const assignedQueries = remainingQueries.filter(q => {
      const isAssigned = String(q.expert_id) === String(expert.userId) || String(q.expert_id) === String(expert.id);
      const isPending = !['EXPERT_ANSWERED', 'RESOLVED', 'resolved', 'resolved_expert', 'AI_RESOLVED', 'resolved_ai'].includes(q.status);
      return isAssigned && isPending;
    }).length;

    const resolvedQueries = remainingQueries.filter(q => {
      const isAssigned = String(q.expert_id) === String(expert.userId) || String(q.expert_id) === String(expert.id);
      const isResolved = ['EXPERT_ANSWERED', 'RESOLVED', 'resolved', 'resolved_expert'].includes(q.status);
      return isAssigned && isResolved;
    }).length;

    await ExpertDb.findByIdAndUpdate(expert.id, {
      assignedQueries,
      resolvedQueries
    });

    console.log(`Expert [${expert.userId}] (${expert.specialization}): Pending Workload = ${assignedQueries}, Resolved = ${resolvedQueries}`);
  }

  // 4. Final verification metrics
  const finalQueries = await QueryDb.find({});
  const finalCases = await ExpertCaseDb.find({});
  const finalExperts = await ExpertDb.find({});

  console.log('\n========================================');
  console.log('🎉 Database Cleanup Complete!');
  console.log(`Total Genuine Queries: ${finalQueries.length}`);
  console.log(`Total Genuine Expert Cases: ${finalCases.length}`);
  console.log(`Total Genuine Expert Profiles: ${finalExperts.length}`);
  console.log('========================================\n');

  process.exit(0);
}

runCleanup().catch(err => {
  console.error('❌ Cleanup failed:', err);
  process.exit(1);
});
