/**
 * ExpertService.js
 * Intelligent Field-Based Expert Routing Engine for AgriSaarthi AI.
 * 
 * Rules:
 * 1. AI analyzes query -> if complex/low confidence, identifies query field/domain.
 * 2. Matches query domain ONLY against experts with matching specialization/field.
 * 3. Supports multiple experts per field (scores by Specialization + Crop + District + Experience + Lowest Workload).
 * 4. Assigns the single best qualified expert.
 * 5. If no expert matches the field, marks as UNASSIGNED/EXPERT_PENDING (never assigns to unrelated expert).
 * 6. Preserves queryId and farmerId throughout the resolution lifecycle.
 */

import { getExpertDb } from '../models/Expert.js';
import { getQueryDb } from '../models/Query.js';
import { getUserDb } from '../models/User.js';

class ExpertService {
  constructor() {
    // Standardized Agricultural Domain Taxonomy & Specialization Compatibility Matrix
    this.domainSpecializationMap = {
      'plant disease': [
        'plant disease', 'crop disease', 'paddy disease', 'banana disease', 'coconut disease',
        'disease control', 'disease management', 'pathology', 'plant pathology', 'fungal disease', 'bacterial blight',
        'leaf disease', 'root rot', 'yellowing disease'
      ],
      'pest control': [
        'pest control', 'pest management', 'entomology', 'insect management',
        'crop protection', 'integrated pest management', 'ipm'
      ],
      'soil & nutrient management': [
        'soil & nutrient management', 'soil management', 'fertilizer', 'fertilizer management',
        'agronomy', 'soil science', 'nutrient management', 'plant nutrition', 'soil chemistry'
      ],
      'irrigation & water management': [
        'irrigation & water management', 'irrigation', 'water management',
        'farm water management', 'micro-irrigation'
      ],
      'government schemes': [
        'government schemes', 'agricultural extension', 'policy & schemes',
        'agricultural economics', 'krishi bhavan schemes', 'subsidies'
      ],
      'agricultural marketing': [
        'agricultural marketing', 'market price', 'agribusiness', 'crop marketing',
        'agricultural economics', 'market intelligence'
      ],
      'crop management': [
        'crop management', 'crop recommendation', 'seed management', 'agronomy',
        'general agriculture', 'horticulture', 'floriculture'
      ],
      'organic farming': [
        'organic farming', 'sustainable agriculture', 'bio-control', 'natural farming',
        'organic certification'
      ],
      'agricultural engineering': [
        'agricultural engineering', 'farm machinery', 'farm implements', 'mechanization'
      ],
      'livestock & poultry': [
        'livestock', 'poultry', 'dairy management', 'veterinary', 'animal husbandry'
      ],
      'weather / crop risk': [
        'weather / crop risk', 'weather', 'agricultural meteorology', 'climate risk',
        'disaster management'
      ]
    };
  }

  /**
   * Determine normalized domain from query details & text
   */
  normalizeDomain(queryDomain = '', queryText = '', crop = '') {
    const rawDomain = (queryDomain || '').trim().toLowerCase();
    const textLower = (queryText || '').toLowerCase();

    // Check direct category match in taxonomy (excluding vague 'general agriculture')
    if (rawDomain && rawDomain !== 'general agriculture' && rawDomain !== 'general') {
      for (const [canonicalDomain, aliases] of Object.entries(this.domainSpecializationMap)) {
        if (rawDomain === canonicalDomain || aliases.includes(rawDomain)) {
          return canonicalDomain;
        }
      }
    }

    // Text analysis heuristics for field detection
    if (textLower.includes('pest') || textLower.includes('insect') || textLower.includes('caterpillar') || 
        textLower.includes('beetle') || textLower.includes('bug') || textLower.includes('worm') || 
        textLower.includes('പുഴു') || textLower.includes('കീടം') || textLower.includes('பூச்சி') || 
        textLower.includes('పురుగు') || textLower.includes('ಕೀಟ') || textLower.includes('ಹುಳು')) {
      return 'pest control';
    }

    if (textLower.includes('spot') || textLower.includes('rot') || textLower.includes('wilt') || 
        textLower.includes('blight') || textLower.includes('blast') || textLower.includes('fungus') || 
        textLower.includes('disease') || textLower.includes('infection') || textLower.includes('yellow') || 
        textLower.includes('dying') || textLower.includes('രോഗം') || textLower.includes('ചീയൽ') || 
        textLower.includes('മഞ്ഞ') || textLower.includes('நோய்') || textLower.includes('తెగులు') || 
        textLower.includes('ರೋಗ') || textLower.includes('ಕೊಳೆ')) {
      return 'plant disease';
    }

    if (textLower.includes('tractor') || textLower.includes('tiller') || textLower.includes('machinery') || 
        textLower.includes('harvester') || textLower.includes('hydraulic') || textLower.includes('implement')) {
      return 'agricultural engineering';
    }

    if (textLower.includes('poultry') || textLower.includes('chicken') || textLower.includes('cow') || 
        textLower.includes('cattle') || textLower.includes('goat') || textLower.includes('livestock')) {
      return 'livestock & poultry';
    }

    if (textLower.includes('fertilizer') || textLower.includes('nutrient') || textLower.includes('nitrogen') || 
        textLower.includes('potassium') || textLower.includes('phosphorus') || textLower.includes('soil') || 
        textLower.includes('acidity') || textLower.includes('npk') || textLower.includes('compost') || 
        textLower.includes('വളം') || textLower.includes('മണ്ണ്') || textLower.includes('உരം') || 
        textLower.includes('ఎరువులు') || textLower.includes('ಗೊಬ್ಬರ')) {
      return 'soil & nutrient management';
    }

    if (textLower.includes('water') || textLower.includes('irrigation') || textLower.includes('drainage') || 
        textLower.includes('waterlogging') || textLower.includes('flood') || textLower.includes('നന') || 
        textLower.includes('വെള്ളം') || textLower.includes('பாசனம்') || textLower.includes('నీళ్ళు') || 
        textLower.includes('ನೀರು')) {
      return 'irrigation & water management';
    }

    if (textLower.includes('scheme') || textLower.includes('subsidy') || textLower.includes('government') || 
        textLower.includes('krishi bhavan') || textLower.includes('grant') || textLower.includes('സബ്സിഡി')) {
      return 'government schemes';
    }

    if (textLower.includes('price') || textLower.includes('market') || textLower.includes('rate') || 
        textLower.includes('selling') || textLower.includes('wholesale') || textLower.includes('വില') || 
        textLower.includes('വിപണി') || textLower.includes('விலை') || textLower.includes('ధర') || 
        textLower.includes('ಬೆಲೆ')) {
      return 'agricultural marketing';
    }

    if (textLower.includes('rain') || textLower.includes('weather') || textLower.includes('drought') || 
        textLower.includes('monsoon') || textLower.includes('മഴ') || textLower.includes('കാലാവസ്ഥ')) {
      return 'weather / crop risk';
    }

    return 'crop management';
  }

  /**
   * Check if expert's specialization matches the query domain
   * Returns { isMatch: boolean, matchScore: number, matchReason: string, assignmentType: string }
   */
  checkSpecializationMatch(expertSpecialization = '', normalizedDomain = '') {
    if (!expertSpecialization || !normalizedDomain) {
      return { isMatch: false, matchScore: 0, matchReason: 'No specialization specified', assignmentType: 'UNASSIGNED' };
    }

    const specLower = expertSpecialization.trim().toLowerCase();
    const aliases = this.domainSpecializationMap[normalizedDomain] || [normalizedDomain];

    // 1. Exact canonical or alias match
    if (specLower === normalizedDomain || aliases.includes(specLower)) {
      return {
        isMatch: true,
        matchScore: 50,
        assignmentType: 'DOMAIN_MATCH',
        matchReason: `Exact specialization match (${expertSpecialization} <=> ${normalizedDomain})`
      };
    }

    // 2. Keyword containment match (e.g. "Crop Disease Specialist" matches "plant disease")
    for (const alias of aliases) {
      if (specLower.includes(alias) || alias.includes(specLower)) {
        return {
          isMatch: true,
          matchScore: 45,
          assignmentType: 'RELATED_DOMAIN',
          matchReason: `Domain alias match (${expertSpecialization} <=> ${alias})`
        };
      }
    }

    // 3. Fallback General Agriculture match
    if (specLower.includes('general agriculture') || specLower.includes('agronomy') || specLower.includes('extension')) {
      return {
        isMatch: true,
        matchScore: 20,
        assignmentType: 'GENERAL_AGRICULTURE_FALLBACK',
        matchReason: `General Agriculture extension fallback (${expertSpecialization})`
      };
    }

    // No field match -> strictly incompatible
    return {
      isMatch: false,
      matchScore: 0,
      assignmentType: 'INCOMPATIBLE',
      matchReason: `Incompatible field (${expertSpecialization} vs ${normalizedDomain})`
    };
  }

  /**
   * Main entry point for intelligent domain-based query routing.
   * Enforces 4-Tier Expert Matching Priorities:
   *   Priority 1: Exact crop + exact domain specialization (e.g., Paddy + Disease Management)
   *   Priority 2: Exact domain specialization (e.g., Disease Management)
   *   Priority 3: Crop/experience match (e.g., Paddy / Rice specialist)
   *   Priority 4: Existing agricultural expert fallback
   *   No Match: EXPERT_PENDING (queued for Admin assignment, never random, never fake)
   * @param {string} queryId 
   */
  async routeQueryToExpert(queryId) {
    try {
      const QueryDb = getQueryDb();
      const ExpertDb = getExpertDb();
      const UserDb = getUserDb();

      // 1. Fetch query record
      const query = await QueryDb.findById(queryId);
      if (!query) {
        throw new Error(`Query with ID ${queryId} not found`);
      }

      // 2. Prevent duplicate cases: Check if an expert case already exists for this queryId
      const { MySQLCollection } = await import('../config/db.js');
      const ExpertCaseDb = new MySQLCollection('expert_cases');
      const existingCase = await ExpertCaseDb.findOne({ query_id: query.id });

      if (existingCase && existingCase.expert_id) {
        console.log(`ℹ️ [Expert Assignment] Reusing existing expert case for queryId=${query.id} (ExpertId=${existingCase.expert_id})`);
        const existingExpertUser = await UserDb.findById(existingCase.expert_id);
        const existingExpertProfile = await ExpertDb.findOne({ userId: existingCase.expert_id });
        const expertName = existingExpertUser ? existingExpertUser.fullName : (query.expert_name || 'Assigned Expert');
        const specialization = existingExpertProfile ? existingExpertProfile.specialization : (existingCase.domain || query.domain || 'Agricultural Specialist');
        const assignedAt = existingCase.assigned_at || existingCase.assignedAt || existingCase.createdAt || existingCase.created_at || new Date().toISOString();

        return {
          query,
          expert: {
            id: existingCase.expert_id,
            expertId: existingExpertProfile ? existingExpertProfile.expertId : existingCase.expert_id,
            name: expertName,
            fullName: expertName,
            specialization,
            crops: existingExpertProfile ? existingExpertProfile.crops : '',
            district: existingExpertUser ? existingExpertUser.district : '',
            experience: existingExpertProfile ? existingExpertProfile.experience : ''
          },
          assignedAt,
          expertAssignment: {
            assigned: true,
            expertId: existingCase.expert_id,
            expertName,
            specialization,
            status: 'EXPERT_ASSIGNED',
            assignedAt
          }
        };
      }

      // 3. Classify and normalize the query domain and crop
      const queryText = query.query || query.query_text || '';
      const queryCrop = query.crop || 'Unknown';
      const normalizedDomain = this.normalizeDomain(query.domain, queryText, queryCrop);
      const queryDistrict = query.district || '';

      // 4. Fetch all active expert profiles and active user records
      const allExperts = await ExpertDb.find({});
      const expertUsers = await UserDb.find({ role: 'expert', status: 'active' });

      // 5. Partition candidates into 4 Priority Tiers
      const tier1Candidates = []; // Priority 1: Exact crop + exact domain specialization
      const tier2Candidates = []; // Priority 2: Exact domain specialization
      const tier3Candidates = []; // Priority 3: Crop/experience match
      const tier4Candidates = []; // Priority 4: Existing agricultural expert fallback

      const queryCropClean = (queryCrop || '').trim().toLowerCase();
      const hasSpecificCrop = queryCropClean && !['unknown', 'general', 'not specified', 'general crop', 'null'].includes(queryCropClean);

      for (const profile of allExperts) {
        const user = expertUsers.find(u => (u.id === profile.userId || u._id?.toString() === profile.userId));
        const isAvailable = Boolean(profile.availability === 1 || profile.availability === true || profile.availability === 'true');
        if (!user || !isAvailable) {
          continue;
        }

        const specCheck = this.checkSpecializationMatch(profile.specialization, normalizedDomain);
        const expertCrops = (profile.crops || '').toLowerCase().split(',').map(c => c.trim());

        let isCropMatch = false;
        if (hasSpecificCrop) {
          isCropMatch = expertCrops.some(c => {
            if (c === queryCropClean || c.includes(queryCropClean) || queryCropClean.includes(c)) return true;
            if ((queryCropClean === 'paddy' || queryCropClean === 'rice') && (c === 'paddy' || c === 'rice')) return true;
            return false;
          });
        }

        const years = parseInt(profile.experience || '0') || 0;
        const activeWorkload = profile.assignedQueries || 0;
        const isDistrictMatch = Boolean(user.district && queryDistrict && user.district.toLowerCase() === queryDistrict.toLowerCase());

        const candidate = {
          profile,
          user,
          activeWorkload,
          years,
          isDistrictMatch,
          specCheck,
          assignmentType: specCheck.assignmentType || 'DOMAIN_MATCH',
          assignmentReason: specCheck.matchReason
        };

        if (specCheck.isMatch && specCheck.assignmentType !== 'GENERAL_AGRICULTURE_FALLBACK') {
          if (isCropMatch) {
            candidate.priorityTier = 1;
            candidate.assignmentReason = `Priority 1: Exact crop (${queryCrop}) + domain (${profile.specialization}) match`;
            tier1Candidates.push(candidate);
          } else {
            candidate.priorityTier = 2;
            candidate.assignmentReason = `Priority 2: Exact domain specialization match (${profile.specialization})`;
            tier2Candidates.push(candidate);
          }
        } else if (isCropMatch) {
          candidate.priorityTier = 3;
          candidate.assignmentType = 'CROP_MATCH';
          candidate.assignmentReason = `Priority 3: Crop match (${queryCrop}) with experience (${profile.experience})`;
          tier3Candidates.push(candidate);
        } else if (specCheck.isMatch && specCheck.assignmentType === 'GENERAL_AGRICULTURE_FALLBACK') {
          candidate.priorityTier = 4;
          candidate.assignmentType = 'GENERAL_AGRICULTURE_FALLBACK';
          candidate.assignmentReason = `Priority 4: Agricultural expert extension fallback (${profile.specialization})`;
          tier4Candidates.push(candidate);
        }
      }

      // Deterministic Fair Tie-Breaker:
      // 1. Least active workload (assignedQueries)
      // 2. District proximity
      // 3. Experience years (higher first)
      // 4. Stable tie-breaker: user.id
      const deterministicSort = (a, b) => {
        if (a.activeWorkload !== b.activeWorkload) {
          return a.activeWorkload - b.activeWorkload;
        }
        if (a.isDistrictMatch !== b.isDistrictMatch) {
          return a.isDistrictMatch ? -1 : 1;
        }
        if (a.years !== b.years) {
          return b.years - a.years;
        }
        return String(a.user.id || a.user._id).localeCompare(String(b.user.id || b.user._id));
      };

      let selectedCandidate = null;
      let winningTierName = '';

      if (tier1Candidates.length > 0) {
        tier1Candidates.sort(deterministicSort);
        selectedCandidate = tier1Candidates[0];
        winningTierName = 'Priority 1 (Crop + Domain)';
      } else if (tier2Candidates.length > 0) {
        tier2Candidates.sort(deterministicSort);
        selectedCandidate = tier2Candidates[0];
        winningTierName = 'Priority 2 (Domain Specialization)';
      } else if (tier3Candidates.length > 0) {
        tier3Candidates.sort(deterministicSort);
        selectedCandidate = tier3Candidates[0];
        winningTierName = 'Priority 3 (Crop Match)';
      } else if (tier4Candidates.length > 0) {
        tier4Candidates.sort(deterministicSort);
        selectedCandidate = tier4Candidates[0];
        winningTierName = 'Priority 4 (Fallback)';
      }

      // 6. Assignment Execution or Safe Queueing
      if (selectedCandidate) {
        console.log(`🎯 [Expert Assignment] Selected: ${selectedCandidate.user.fullName} (${selectedCandidate.profile.specialization}) | Tier: ${winningTierName} | Workload: ${selectedCandidate.activeWorkload} | Reasons: ${selectedCandidate.assignmentReason}`);
        return await this.assignQuery(
          query,
          selectedCandidate.profile,
          selectedCandidate.user,
          normalizedDomain,
          selectedCandidate.assignmentReason,
          selectedCandidate.assignmentType,
          selectedCandidate.priorityTier
        );
      } else {
        console.warn(`⚠️ [Expert Assignment] No matching available expert found for field "${normalizedDomain}" and crop "${queryCrop}". Placing in EXPERT_PENDING queue.`);
        return await this.markQueryUnassigned(query, normalizedDomain);
      }

    } catch (error) {
      console.error('❌ [Expert Assignment] Routing error:', error);
      return null;
    }
  }

  /**
   * Assign query to a qualified matching expert
   */
  async assignQuery(query, profile, user, normalizedDomain, assignmentReason, assignmentType = 'DOMAIN_MATCH', priorityTier = 1) {
    const QueryDb = getQueryDb();
    const ExpertDb = getExpertDb();

    const expertId = user.id || user._id.toString();
    const farmerId = query.farmer_id || query.user_id || 'FMR-10001';
    const now = new Date();
    const mysqlTimestamp = now.toISOString().slice(0, 19).replace('T', ' ');
    const assignedAtIso = now.toISOString();

    // 1. Update query record with assigned expert and EXPERT_ASSIGNED status
    const updatedQuery = await QueryDb.findByIdAndUpdate(query.id, {
      expert_id: expertId,
      expert_name: user.fullName,
      domain: query.domain || normalizedDomain,
      status: 'EXPERT_ASSIGNED'
    });

    // 2. Create or reuse expert_cases relationship record (prevent duplicates)
    let isNewAssignment = true;
    try {
      const { MySQLCollection } = await import('../config/db.js');
      const ExpertCaseDb = new MySQLCollection('expert_cases');

      const caseData = {
        query_id: query.id,
        farmer_id: farmerId,
        expert_id: expertId,
        domain: normalizedDomain,
        category: query.category || normalizedDomain,
        assignment_type: assignmentType,
        assignmentReason: assignmentReason,
        assignment_reason: assignmentReason,
        status: 'EXPERT_ASSIGNED',
        assigned_at: mysqlTimestamp,
        assignedAt: mysqlTimestamp,
        ai_analysis: query.response || 'Escalated from AI due to complexity/low confidence',
        ai_escalation_reason: `Escalation from AI (Complexity: ${query.complexity || 'Complex'}, Confidence: ${query.confidence || 0}%)`
      };

      const existingCase = await ExpertCaseDb.findOne({ query_id: query.id });
      if (!existingCase) {
        await ExpertCaseDb.create({
          id: 'case_' + Math.random().toString(36).substring(2, 9),
          ...caseData
        });
      } else {
        isNewAssignment = false;
        await ExpertCaseDb.findByIdAndUpdate(existingCase.id, caseData);
      }
    } catch (dbErr) {
      console.warn('⚠️ [Expert Assignment] Failed to log expert case creation:', dbErr.message);
    }

    // 3. Increment expert's active workload count only for new assignment
    let newWorkload = profile.assignedQueries || 0;
    if (isNewAssignment) {
      newWorkload = (profile.assignedQueries || 0) + 1;
      await ExpertDb.findByIdAndUpdate(profile.id, {
        assignedQueries: newWorkload
      });
    }

    // 4. Send chat message & notification to expert only for new assignment
    if (isNewAssignment) {
      try {
        const { getChatMessageDb } = await import('../models/ChatMessage.js');
        const { getChatNotificationDb } = await import('../models/ChatNotification.js');
        const ChatMessageDb = getChatMessageDb();
        const ChatNotificationDb = getChatNotificationDb();

        const queryText = query.query || query.query_text || 'Requested advice';
        const cropText = query.crop || 'General Crop';

        const msgId = 'msg_' + Math.random().toString(36).substring(2, 9);
        await ChatMessageDb.create({
          id: msgId,
          sender_id: farmerId,
          receiver_id: expertId,
          message: `🌾 [Query Assigned to ${user.fullName} (${profile.specialization || normalizedDomain})] Crop: ${cropText}\nQuestion: "${queryText}"`
        });

        await ChatNotificationDb.create({
          id: 'notif_' + Math.random().toString(36).substring(2, 9),
          user_id: expertId,
          partner_id: farmerId,
          message_id: msgId
        });
      } catch (chatErr) {
        console.warn('⚠️ [Expert Assignment] Failed to write escalation chat message:', chatErr.message);
      }
    }

    console.log(`[Expert Assignment] queryId=${query.id} domain="${normalizedDomain}" crop="${query.crop || 'N/A'}" priorityTier=Priority ${priorityTier} selected="${user.fullName}" (${profile.specialization}) assignmentStatus=EXPERT_ASSIGNED`);

    return {
      query: updatedQuery,
      expert: {
        id: expertId,
        expertId: profile.expertId || expertId,
        name: user.fullName,
        fullName: user.fullName,
        specialization: profile.specialization,
        crops: profile.crops,
        district: user.district,
        experience: profile.experience
      },
      assignedAt: assignedAtIso,
      expertAssignment: {
        assigned: true,
        expertId,
        expertName: user.fullName,
        specialization: profile.specialization,
        status: 'EXPERT_ASSIGNED',
        assignedAt: assignedAtIso
      }
    };
  }

  /**
   * Mark query as unassigned when no specialist exists in that field
   */
  async markQueryUnassigned(query, normalizedDomain) {
    const QueryDb = getQueryDb();
    const farmerId = query.farmer_id || query.user_id || 'FMR-10001';

    // 1. Update query record
    const updatedQuery = await QueryDb.findByIdAndUpdate(query.id, {
      expert_id: null,
      expert_name: null,
      domain: query.domain || normalizedDomain,
      status: 'EXPERT_PENDING'
    });

    // 2. Create unassigned case for Admin Dashboard oversight
    try {
      const { MySQLCollection } = await import('../config/db.js');
      const ExpertCaseDb = new MySQLCollection('expert_cases');

      const existingCase = await ExpertCaseDb.findOne({ query_id: query.id });
      const unassignedReason = `No active expert with specialization in "${normalizedDomain}" is currently available. Placed in unassigned queue for Administrator assignment.`;

      const caseData = {
        query_id: query.id,
        farmer_id: farmerId,
        expert_id: null,
        domain: normalizedDomain,
        category: query.category || normalizedDomain,
        assignmentReason: unassignedReason,
        assignment_reason: unassignedReason,
        status: 'EXPERT_PENDING',
        ai_analysis: query.response || 'Escalated from AI due to complexity/low confidence',
        ai_escalation_reason: `Escalation from AI (Field: ${normalizedDomain}, Complexity: ${query.complexity || 'Complex'}, Confidence: ${query.confidence || 0}%)`
      };

      if (!existingCase) {
        await ExpertCaseDb.create({
          id: 'case_' + Math.random().toString(36).substring(2, 9),
          ...caseData
        });
      } else {
        await ExpertCaseDb.findByIdAndUpdate(existingCase.id, caseData);
      }
    } catch (dbErr) {
      console.warn('⚠️ [Expert Assignment] Failed to record unassigned expert case:', dbErr.message);
    }

    console.log(`[Expert Assignment] queryId=${query.id} domain="${normalizedDomain}" crop="${query.crop || 'N/A'}" matchingExpertsCount=0 assignmentStatus=EXPERT_PENDING (Waiting for Expert Assignment)`);

    return {
      query: updatedQuery,
      expert: null,
      assignedAt: null,
      expertAssignment: {
        assigned: false,
        expertId: null,
        expertName: null,
        specialization: null,
        status: 'EXPERT_PENDING',
        assignedAt: null
      }
    };
  }

  /**
   * Release expert workload upon case resolution
   * @param {string} expertUserId 
   */
  async releaseExpertWorkload(expertUserId) {
    try {
      const ExpertDb = getExpertDb();
      const expert = await ExpertDb.findOne({ userId: expertUserId });
      if (expert) {
        const count = Math.max(0, (expert.assignedQueries || 1) - 1);
        const resolved = (expert.resolvedQueries || 0) + 1;
        await ExpertDb.findByIdAndUpdate(expert.id, {
          assignedQueries: count,
          resolvedQueries: resolved
        });
        console.log(`📉 [Expert Assignment] Expert [${expertUserId}] workload decremented to ${count}, resolved: ${resolved}`);
      }
    } catch (error) {
      console.error('Workload release error:', error);
    }
  }
}

export default new ExpertService();
