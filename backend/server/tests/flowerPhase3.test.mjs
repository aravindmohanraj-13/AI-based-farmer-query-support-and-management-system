/**
 * Phase 3 Flower Intelligence — Recommendations, Compare & allowAllStates Tests
 *
 * Run from backend/server:
 *   node tests/flowerPhase3.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_DIR = path.resolve(__dirname, '..');
const TEST_CWD = fs.mkdtempSync(path.join(os.tmpdir(), 'agrisaarthi-fi-p3-'));
fs.mkdirSync(path.join(TEST_CWD, 'database'), { recursive: true });
process.chdir(TEST_CWD);
process.env.NODE_ENV = 'test';
process.env.ALLOW_JSON_DB_FALLBACK = 'true';
process.env.REQUIRE_MYSQL = 'false';

const load = (rel) => import(pathToFileURL(path.join(SERVER_DIR, rel)).href);
const flwCtrl = await load('controllers/flowerController.js');
const { validateLgdRows, parseCsvText } = await load('scripts/importLgdLocations.js');

const callCtrl = async (fn, { query = {}, params = {}, body = {} } = {}) => {
  const res = { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(d) { this.body = d; return this; } };
  await fn({ query, params, body }, res);
  return res;
};

let passed = 0;
const pass = (msg) => { passed += 1; console.log(`PASS ${passed}: ${msg}`); };

try {
  // 1. Madurai + red_loam + moderate water prioritizes Madurai Malli (GI)
  const mdu = await callCtrl(flwCtrl.recommendFlowers, {
    body: { stateId: 'state_tn', districtId: 'dist_tn_madurai', soilType: 'red_loam', waterAvailability: 'moderate', season: 'kharif' }
  });
  assert.equal(mdu.statusCode, 200);
  assert.equal(mdu.body.locationProvided, true);
  assert.ok(mdu.body.recommendations.length > 0);
  const top = mdu.body.recommendations[0];
  assert.equal(top.slug, 'jasmine-gundumalli', `Expected jasmine-gundumalli top for Madurai, got ${top.slug}`);
  assert.equal(top.suitabilityTier, 'highly_suitable');
  assert.equal(top.variety.isGiTagged, true);
  assert.equal(top.estimatedInputCost, null, 'Must never fabricate estimated input cost');
  assert.equal(top.expectedYieldRange, null, 'Must never fabricate unverified yield range');
  assert.ok(mdu.body.disclaimer.includes('no yield') || mdu.body.disclaimer.toLowerCase().includes('no yield'));
  pass('Madurai recommendations prioritize GI-tagged Madurai Malli with zero fabricated yields/costs');

  // 2. Optional location: empty body returns general reference without blocking
  const noLoc = await callCtrl(flwCtrl.recommendFlowers, { body: {} });
  assert.equal(noLoc.statusCode, 200);
  assert.equal(noLoc.body.locationProvided, false);
  assert.ok(noLoc.body.recommendations.length >= 18);
  assert.ok(noLoc.body.recommendations.every(r => r.suitabilityTier === 'general_reference'));
  pass('No-location request succeeds with non-blocking general references');

  // 3. Nilgiris + protected surfaces Carnation
  const nilgiris = await callCtrl(flwCtrl.recommendFlowers, {
    body: { stateId: 'state_tn', districtId: 'dist_tn_the_nilgiris', cultivationPreference: 'protected', budgetLevel: 'high' }
  });
  assert.equal(nilgiris.statusCode, 200);
  const carn = nilgiris.body.recommendations.find(r => r.slug === 'carnation');
  assert.ok(carn && carn.suitabilityTier === 'protected_only');
  // Open-field filter excludes protected-only Carnation
  const openOnly = await callCtrl(flwCtrl.recommendFlowers, { body: { cultivationPreference: 'open_field' } });
  assert.ok(!openOnly.body.recommendations.some(r => r.slug === 'carnation'));
  pass('Nilgiris protected recommendation surfaces Carnation; open_field filter excludes it');

  // 4. Variety comparison validation & data integrity
  assert.equal((await callCtrl(flwCtrl.compareFlowerVarieties, { body: { varietyIds: ['var_madurai_malli'] } })).statusCode, 400);
  assert.equal((await callCtrl(flwCtrl.compareFlowerVarieties, { body: { varietyIds: ['a', 'b', 'c', 'd', 'e'] } })).statusCode, 400);
  assert.equal((await callCtrl(flwCtrl.compareFlowerVarieties, { body: { varietyIds: ['unknown1', 'unknown2'] } })).statusCode, 404);
  const cmp = await callCtrl(flwCtrl.compareFlowerVarieties, {
    body: { varietyIds: ['var_madurai_malli', 'var_mullai_std', 'var_tub_arka_prajwal'] }
  });
  assert.equal(cmp.statusCode, 200);
  assert.equal(cmp.body.count, 3);
  assert.ok(cmp.body.items.some(i => i.varietyId === 'var_mullai_std' && i.nutrientSchedule?.nKg === 0.12));
  assert.ok(cmp.body.items.some(i => i.varietyId === 'var_madurai_malli' && i.isGiTagged === true));
  pass('Variety comparison validates bounds and returns accurate verified NPK/GI traits');

  // 5. List flowers enriches varieties for UI compare checkboxes
  const listRes = await callCtrl(flwCtrl.listFlowers, { query: { category: 'jasmine' } });
  assert.equal(listRes.statusCode, 200);
  assert.ok(listRes.body.data.every(c => Array.isArray(c.varieties) && c.varieties.length > 0));
  pass('listFlowers enriches each crop with selectable varieties');

  // 6. LGD importer defaults to South India but supports allowAllStates=true for future expansion
  const csv = parseCsvText('state_lgd_code,state_name,district_lgd_code,district_name\n27,Maharashtra,501,Pune\n33,Tamil Nadu,572,Madurai');
  const defaultVal = validateLgdRows(csv, 'districts');
  assert.equal(defaultVal.validRows, 1);
  assert.equal(defaultVal.skippedOutsideSouthIndia, 1);
  const allVal = validateLgdRows(csv, 'districts', { allowAllStates: true });
  assert.equal(allVal.validRows, 2);
  assert.equal(allVal.skippedOutsideSouthIndia, 0);
  pass('LGD importer defaults to South India priority and supports future allowAllStates expansion');

  console.log(`\nALL ${passed}/6 PHASE 3 TEST GROUPS PASSED!`);
} finally {
  process.chdir(os.tmpdir());
  try { fs.rmSync(TEST_CWD, { recursive: true, force: true }); } catch {}
}
