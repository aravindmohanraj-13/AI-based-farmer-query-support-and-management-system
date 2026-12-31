/**
 * Phase 2 Flower Intelligence — Database, Location, Flower Catalog, LGD Importer & API Tests
 *
 * Run from backend/server:
 *   node tests/flowerPhase2.test.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_DIR = path.resolve(__dirname, '..');
const MIGRATIONS_DIR = path.resolve(SERVER_DIR, '../database/migrations');
const TEST_CWD = fs.mkdtempSync(path.join(os.tmpdir(), 'agrisaarthi-fi-p2-'));
fs.mkdirSync(path.join(TEST_CWD, 'database'), { recursive: true });
process.chdir(TEST_CWD);

process.env.NODE_ENV = 'test';
process.env.ALLOW_JSON_DB_FALLBACK = 'true';
process.env.REQUIRE_MYSQL = 'false';

const load = (rel) => import(pathToFileURL(path.join(SERVER_DIR, rel)).href);

const { splitSqlStatements } = await load('config/migrations.js');
const { SOUTH_INDIA_STATES, SOUTH_INDIA_DISTRICTS, DISTRICT_COUNTS_BY_STATE } = await load('data/southIndiaLocations.js');
const {
  AGRICULTURAL_SOURCES,
  FLOWER_CROPS,
  FLOWER_VARIETIES,
  CROP_LOCATION_SUITABILITY,
  CROP_CULTIVATION_GUIDES,
  CROP_NUTRIENT_RECOMMENDATIONS,
  PLANT_DISEASE_CATALOG,
  DISEASE_SYMPTOMS,
  DISEASE_TREATMENTS
} = await load('data/flowerCatalog.js');
const { parseCsvText, validateLgdRows, importLgdCsvRows } = await load('scripts/importLgdLocations.js');
const locCtrl = await load('controllers/locationController.js');
const flwCtrl = await load('controllers/flowerController.js');

const callCtrl = async (fn, { query = {}, params = {}, body = {} } = {}) => {
  const res = {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(d) { this.body = d; return this; }
  };
  await fn({ query, params, body }, res);
  return res;
};

let passed = 0;
const pass = (msg) => { passed += 1; console.log(`PASS ${passed}: ${msg}`); };

try {
  // 1. All 6 South Indian states/UTs & 148 official unique districts
  assert.equal(SOUTH_INDIA_STATES.length, 6);
  assert.equal(SOUTH_INDIA_DISTRICTS.length, 148);
  for (const [stateId, expected] of Object.entries(DISTRICT_COUNTS_BY_STATE)) {
    const actual = SOUTH_INDIA_DISTRICTS.filter(d => d.state_id === stateId).length;
    assert.equal(actual, expected, `${stateId}: expected ${expected}, got ${actual}`);
  }
  assert.equal(new Set(SOUTH_INDIA_DISTRICTS.map(d => d.id)).size, 148, 'Duplicate district IDs');
  assert.equal(new Set(SOUTH_INDIA_DISTRICTS.map(d => d.lgd_code)).size, 148, 'Duplicate district lgd_codes');
  assert.equal(new Set(SOUTH_INDIA_DISTRICTS.map(d => `${d.state_id}::${d.name_en}`)).size, 148, 'Duplicate state/district names');
  for (const name of ['Markapuram', 'Polavaram', 'Vijayanagara', 'Mayiladuthurai', 'Hanumakonda', 'Madurai', 'Ramanathapuram', 'Puducherry', 'Karaikal', 'Mahe', 'Yanam']) {
    assert.ok(SOUTH_INDIA_DISTRICTS.some(d => d.name_en === name), `Missing district ${name}`);
  }
  pass('All 6 South Indian states/UTs and 148 unique official districts verified');

  // 2. Migrations 002 & 003 safety and completeness
  const mig2 = fs.readFileSync(path.join(MIGRATIONS_DIR, '002_locations_and_flowers.sql'), 'utf8');
  const mig3 = fs.readFileSync(path.join(MIGRATIONS_DIR, '003_flower_intelligence_health_recovery.sql'), 'utf8');
  const combined = `${mig2}\n${mig3}`;
  assert.ok(!/\b(DROP\s+TABLE|TRUNCATE\s+TABLE|DELETE\s+FROM)\b/i.test(combined), 'Destructive SQL found in migrations');
  const expectedTables = [
    'agricultural_sources', 'states', 'districts', 'taluks_mandals', 'villages',
    'flower_crops', 'flower_varieties', 'crop_location_suitability', 'crop_cultivation_guides',
    'crop_nutrient_recommendations', 'plant_disease_catalog', 'disease_symptoms', 'disease_treatments',
    'farmer_flower_farms', 'plant_identification_history', 'plant_health_reports',
    'fertilizer_calculations', 'recovery_plans', 'recovery_progress'
  ];
  for (const tbl of expectedTables) {
    assert.ok(combined.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`), `Missing table ${tbl}`);
  }
  const stmts2 = splitSqlStatements(mig2);
  const stmts3 = splitSqlStatements(mig3);
  assert.equal(stmts2.length, 13);
  assert.equal(stmts3.length, 6);
  pass('Migrations 002 & 003 define all 19 normalized tables with zero destructive SQL');

  // 3. Flower catalog completeness & referential integrity
  const srcIds = new Set(AGRICULTURAL_SOURCES.map(s => s.id));
  const stateIds = new Set(SOUTH_INDIA_STATES.map(s => s.id));
  const distIds = new Set(SOUTH_INDIA_DISTRICTS.map(d => d.id));
  const cropIds = new Set(FLOWER_CROPS.map(c => c.id));
  const varIds = new Set(FLOWER_VARIETIES.map(v => v.id));
  const disIds = new Set(PLANT_DISEASE_CATALOG.map(d => d.id));

  for (const slug of [
    'jasmine-gundumalli', 'jasmine-mullai', 'jasmine-jathimalli', 'jasmine-kakada',
    'rose', 'marigold-african', 'marigold-french', 'chrysanthemum', 'tuberose-sampangi',
    'crossandra-kanakambaram', 'carnation', 'gerbera', 'gladiolus', 'china-aster',
    'gomphrena-vadamalli', 'celosia', 'lotus', 'water-lily', 'sunflower',
    'orchid-dendrobium', 'lilium', 'ixora'
  ]) {
    assert.ok(FLOWER_CROPS.some(c => c.slug === slug), `Missing flower crop ${slug}`);
  }
  assert.ok(FLOWER_VARIETIES.some(v => v.variety_name === 'Madurai Malli' && v.is_gi_tagged === 1));
  for (const c of FLOWER_CROPS) if (c.source_id) assert.ok(srcIds.has(c.source_id));
  for (const v of FLOWER_VARIETIES) {
    assert.ok(cropIds.has(v.flower_crop_id));
    if (v.source_id) assert.ok(srcIds.has(v.source_id));
  }
  for (const s of CROP_LOCATION_SUITABILITY) {
    assert.ok(cropIds.has(s.flower_crop_id));
    assert.ok(stateIds.has(s.state_id));
    if (s.district_id) assert.ok(distIds.has(s.district_id));
    if (s.variety_id) assert.ok(varIds.has(s.variety_id));
  }
  for (const g of CROP_CULTIVATION_GUIDES) assert.ok(cropIds.has(g.flower_crop_id));
  for (const n of CROP_NUTRIENT_RECOMMENDATIONS) assert.ok(cropIds.has(n.flower_crop_id));
  for (const sym of DISEASE_SYMPTOMS) assert.ok(disIds.has(sym.disease_id));
  for (const trt of DISEASE_TREATMENTS) {
    assert.ok(disIds.has(trt.disease_id));
    assert.equal(trt.registered_active_ingredient, null, 'Do not hardcode unverified pesticide active ingredients/dosages');
  }
  pass(`Flower catalog (${FLOWER_CROPS.length} crops, ${FLOWER_VARIETIES.length} varieties) passes referential & safety checks`);

  // 4. LGD CSV parser & dry-run importer validation
  const sampleCsv = [
    'state_lgd_code,district_lgd_code,subdistrict_lgd_code,village_lgd_code,village_name,locality_type,pin_code',
    '33,572,5801,640101,"Melur, East",village,625106',
    '33,572,5801,640101,DuplicateVillage,village,625106',
    '27,501,5001,999001,MaharashtraVillage,village,400001',
    '29,555,5501,,MissingCodeVillage,village,560001',
    '32,590,5901,620102,KottayamTown,town,68600'
  ].join('\n');
  const parsed = parseCsvText(sampleCsv);
  assert.equal(parsed.length, 5);
  assert.equal(parsed[0].village_name, 'Melur, East');
  const val = validateLgdRows(parsed, 'villages');
  assert.equal(val.validRows, 2);
  assert.equal(val.duplicateCodes, 1);
  assert.equal(val.skippedOutsideSouthIndia, 1);
  assert.equal(val.errorCount, 1);
  assert.equal(val.normalized[1].pinCode, null, '5-digit PIN must be rejected to null');
  const dryRes = await importLgdCsvRows(parsed, 'villages', { dryRun: true });
  assert.equal(dryRes.dryRun, true);
  assert.equal(dryRes.applied, 0);
  pass('LGD CSV parser, South India filter, dedup, PIN check & dry-run importer verified');

  // 5. Location & Flower API controllers
  const stRes = await callCtrl(locCtrl.getStates);
  assert.equal(stRes.statusCode, 200);
  assert.equal(stRes.body.count, 6);

  const dRes = await callCtrl(locCtrl.getDistricts, { query: { stateId: 'state_ap' } });
  assert.equal(dRes.statusCode, 200);
  assert.equal(dRes.body.count, 28);

  const badPin = await callCtrl(locCtrl.searchLocations, { query: { pin: '123' } });
  assert.equal(badPin.statusCode, 400);

  const flwList = await callCtrl(flwCtrl.listFlowers, { query: { category: 'jasmine' } });
  assert.equal(flwList.statusCode, 200);
  assert.equal(flwList.body.count, 4);

  const flwDetail = await callCtrl(flwCtrl.getFlowerBySlug, { params: { slug: 'jasmine-gundumalli' } });
  assert.equal(flwDetail.statusCode, 200);
  assert.ok(flwDetail.body.data.varieties.some(v => v.variety_name === 'Madurai Malli'));

  const flw404 = await callCtrl(flwCtrl.getFlowerBySlug, { params: { slug: 'nonexistent-flower' } });
  assert.equal(flw404.statusCode, 404);

  const srcRes = await callCtrl(flwCtrl.listAgriculturalSources);
  assert.equal(srcRes.statusCode, 200);
  assert.ok(srcRes.body.count >= 6);
  pass('Location, Flower & Admin Sources API controllers verified');

  console.log(`\nALL ${passed}/5 PHASE 2 TEST GROUPS PASSED!`);
} finally {
  process.chdir(os.tmpdir());
  try { fs.rmSync(TEST_CWD, { recursive: true, force: true }); } catch {}
}
