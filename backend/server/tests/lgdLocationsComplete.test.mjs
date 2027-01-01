/**
 * lgdLocationsComplete.test.mjs
 * Verifies authentic bundled South India LGD datasets (1,896 taluks/mandals, 80,166 villages),
 * header validation, alias resolution (100% match to existing 148 districts), duplicate handling,
 * MySQL transaction/rollback behavior, locationController LIMIT safety, and multi-level search.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  readCsvFileText,
  parseCsvText,
  validateCsvHeaders,
  resolveDistrict,
  importLgdCsvRows
} from '../scripts/importLgdLocations.js';
import { SOUTH_INDIA_DISTRICTS } from '../data/southIndiaLocations.js';

const LGD_DIR = path.resolve(process.cwd(), '../database/lgd');
const TALUK_CSV = path.join(LGD_DIR, 'south_india_taluks_lgd.csv');
const VIL_GZ = path.join(LGD_DIR, 'south_india_villages_lgd.csv.gz');

let passed = 0;
let failed = 0;
const run = async (name, fn) => {
  try {
    await fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL: ${name}\n    ${err.stack || err.message}`);
    failed++;
  }
};

console.log('\n=== Authentic Official LGD Location Tests ===\n');

const distByCode = new Map(SOUTH_INDIA_DISTRICTS.map(d => [d.lgd_code, d]));
const distByKey = new Map(SOUTH_INDIA_DISTRICTS.map(d => [`${d.state_id}::${d.name_en.toLowerCase()}`, d]));
let talukCodes = new Set();

await run('1. Bundled official taluks CSV loads 1,896 rows & resolves 100% to existing 148 districts', () => {
  assert.ok(fs.existsSync(TALUK_CSV), 'Missing south_india_taluks_lgd.csv');
  const rows = parseCsvText(readCsvFileText(TALUK_CSV), { type: 'taluks' });
  assert.equal(rows.length, 1896, `Expected 1896 taluks/mandals, got ${rows.length}`);

  let unresolved = 0;
  let maduraiTaluks = [];
  for (const r of rows) {
    const stateId = { '28': 'state_ap', '29': 'state_ka', '32': 'state_kl', '33': 'state_tn', '34': 'state_py', '36': 'state_ts' }[r.state_lgd_code];
    const d = resolveDistrict({ stateId, districtCode: r.district_lgd_code, districtName: r.district_name }, distByCode, distByKey);
    if (!d) unresolved++;
    if (r.district_name.toLowerCase() === 'madurai') maduraiTaluks.push(r.subdistrict_name);
    talukCodes.add(r.subdistrict_lgd_code);
  }
  assert.equal(unresolved, 0, `Expected 0 unresolved taluks, got ${unresolved}`);
  assert.equal(talukCodes.size, 1896, 'Duplicate taluk LGD codes detected');
  assert.equal(maduraiTaluks.length, 11, `Expected 11 Madurai taluks, got ${maduraiTaluks.length}`);
  assert.ok(maduraiTaluks.some(t => t.toLowerCase() === 'melur'));
  assert.ok(maduraiTaluks.some(t => t.toLowerCase() === 'usilampatti'));
});

await run('2. Bundled official villages CSV.GZ loads 80,166 rows with 0 orphans (Madurai: 687)', () => {
  assert.ok(fs.existsSync(VIL_GZ), 'Missing south_india_villages_lgd.csv.gz');
  const rows = parseCsvText(readCsvFileText(VIL_GZ), { type: 'villages' });
  assert.equal(rows.length, 80166, `Expected 80166 villages, got ${rows.length}`);

  const seen = new Set();
  let orphans = 0;
  let maduraiVillages = 0;
  const maduraiTalukSet = new Set(
    parseCsvText(readCsvFileText(TALUK_CSV), { type: 'taluks' })
      .filter(t => t.district_name.toLowerCase() === 'madurai')
      .map(t => t.subdistrict_lgd_code)
  );
  for (const r of rows) {
    assert.ok(r.village_lgd_code && r.village_name, 'Empty village code or name');
    assert.equal(seen.has(r.village_lgd_code), false, `Duplicate village code ${r.village_lgd_code}`);
    seen.add(r.village_lgd_code);
    if (!talukCodes.has(r.subdistrict_lgd_code)) orphans++;
    if (maduraiTalukSet.has(r.subdistrict_lgd_code)) maduraiVillages++;
  }
  assert.equal(orphans, 0, `Expected 0 orphan villages, got ${orphans}`);
  assert.equal(maduraiVillages, 687, `Expected 687 Madurai villages, got ${maduraiVillages}`);
});

await run('3. Invalid CSV headers rejected clearly with expected column message', () => {
  const bad = validateCsvHeaders(['foo', 'bar'], 'taluks');
  assert.equal(bad.valid, false);
  assert.match(bad.message, /Missing required column/i);
  assert.throws(() => parseCsvText('foo,bar\n1,2', { type: 'villages' }), /Invalid villages CSV headers/i);
});

await run('4. Transactional idempotent import counts inserted vs updated and rolls back on DB error', async () => {
  const existing = new Set();
  let committed = 0;
  let rolledBack = 0;
  const mockPool = {
    getConnection: async () => ({
      beginTransaction: async () => {},
      commit: async () => { committed++; },
      rollback: async () => { rolledBack++; },
      release: () => {},
      execute: async (sql, params = []) => {
        if (sql.includes('SELECT id, state_id, lgd_code, name_en FROM districts')) {
          return [SOUTH_INDIA_DISTRICTS.slice(0, 50)];
        }
        if (sql.includes('SELECT lgd_code FROM taluks_mandals')) {
          return [[...existing].map(c => ({ lgd_code: c }))];
        }
        if (sql.startsWith('INSERT INTO taluks_mandals')) {
          for (let i = 0; i < params.length; i += 8) existing.add(params[i + 3]);
          return [{ affectedRows: params.length / 8 }];
        }
        return [[]];
      }
    })
  };

  const sample = [
    { state_lgd_code: '33', state_name: 'Tamil Nadu', district_lgd_code: '578', district_name: 'Madurai', subdistrict_lgd_code: '57001', subdistrict_name: 'Melur', unit_type: 'taluk' },
    { state_lgd_code: '33', state_name: 'Tamil Nadu', district_lgd_code: '578', district_name: 'Madurai', subdistrict_lgd_code: '57002', subdistrict_name: 'Vadipatti', unit_type: 'taluk' },
    // Duplicate in same CSV batch
    { state_lgd_code: '33', state_name: 'Tamil Nadu', district_lgd_code: '578', district_name: 'Madurai', subdistrict_lgd_code: '57001', subdistrict_name: 'Melur', unit_type: 'taluk' },
    // Non-South-India row skipped by default
    { state_lgd_code: '27', state_name: 'Maharashtra', district_lgd_code: '490', district_name: 'Pune', subdistrict_lgd_code: '99999', subdistrict_name: 'Haveli', unit_type: 'taluk' }
  ];

  const r1 = await importLgdCsvRows(sample, 'taluks', { dryRun: false, pool: mockPool });
  assert.equal(r1.inserted, 2);
  assert.equal(r1.updated, 0);
  assert.equal(r1.duplicateCodes, 1);
  assert.equal(r1.skippedOutsideSouthIndia, 1);
  assert.equal(committed, 1);

  const r2 = await importLgdCsvRows(sample, 'taluks', { dryRun: false, pool: mockPool });
  assert.equal(r2.inserted, 0);
  assert.equal(r2.updated, 2);
  assert.equal(committed, 2);

  // Verify rollback on DB failure
  const failPool = {
    getConnection: async () => ({
      beginTransaction: async () => {},
      commit: async () => {},
      rollback: async () => { rolledBack++; },
      release: () => {},
      execute: async (sql) => {
        if (sql.startsWith('INSERT')) throw new Error('Simulated DB write failure');
        if (sql.includes('FROM districts')) return [SOUTH_INDIA_DISTRICTS];
        return [[]];
      }
    })
  };
  await assert.rejects(() => importLgdCsvRows(sample, 'taluks', { dryRun: false, pool: failPool }), /Simulated DB write failure/);
  assert.equal(rolledBack, 1);
});

await run('5. Real LGD "Village Name (In Englsih)" header alias & allowAllStates work cleanly', () => {
  const rows = parseCsvText(
    'State Code,State Name (In English),District Code,District Name (In English),Subdistrict Code,Subdistrict Name (In English),Village Code,Village Name (In Englsih)\n27,Maharashtra,490,Pune,4192,Haveli,556001,Test Village',
    { type: 'villages' }
  );
  assert.equal(rows.length, 1);
  const dry = importLgdCsvRows(rows, 'villages', { dryRun: true, allowAllStates: true });
  return dry.then(res => {
    assert.equal(res.validRows, 1);
    assert.equal(res.skippedOutsideSouthIndia, 0);
  });
});

await run('6. locationController.js has no bound LIMIT ? and searches all 4 levels; LocationPicker renders taluks/states', () => {
  const ctrl = fs.readFileSync(path.resolve(process.cwd(), 'controllers/locationController.js'), 'utf8').replace(/\/\/.*$/gm, '');
  assert.equal(/LIMIT\s+\?/i.test(ctrl), false, 'Found forbidden bound LIMIT ? in locationController.js');
  assert.match(ctrl, /LIMIT \$\{limit\}/);
  assert.match(ctrl, /data:\s*\{\s*states,\s*districts,\s*taluks,\s*villages\s*\}/);

  const picker = fs.readFileSync(path.resolve(process.cwd(), '../../frontend/src/components/flower/LocationPicker.jsx'), 'utf8');
  assert.match(picker, /searchResults\.states\?\.map/);
  assert.match(picker, /searchResults\.taluks\?\.map/);
  assert.match(picker, /searchResults\.villages\?\.map/);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
