/**
 * flowerPhases4to8.test.mjs
 * Automated test suite for AgriSaarthi Flower & Plant Intelligence (Phases 4–8).
 * Runs isolated in-memory (never touches Aiven production MySQL or live paid APIs).
 */

import assert from 'node:assert/strict';
import { GeminiProvider } from '../services/ai/GeminiProvider.js';
import {
  validateAndNormalizePhotos,
  calibrateIdentificationResult,
  matchFlowerCropCatalog
} from '../services/plantIntel/plantIdService.js';
import {
  calibrateDiagnosisResult,
  matchDiseaseCatalog
} from '../services/plantIntel/diseaseDiagnosisService.js';
import {
  convertArea,
  calculateFertilizerPlan
} from '../services/plantIntel/fertilizerCalculatorService.js';
import {
  postIdentifyPlant,
  listIdentifications,
  getIdentificationById,
  correctIdentification,
  deleteIdentification,
  listHealthReports,
  postCalculateFertilizer,
  listFertilizerHistory,
  deleteFertilizerHistory
} from '../controllers/plantIntelController.js';
import {
  createFlowerFarm,
  listFlowerFarms,
  deleteFlowerFarm,
  createRecoveryPlan,
  getRecoveryPlanById,
  toggleRecoveryTask,
  addRecoveryProgress,
  deleteRecoveryPlan
} from '../controllers/recoveryAndFarmsController.js';
import {
  AGRICULTURAL_SOURCES,
  FLOWER_CROPS,
  FLOWER_VARIETIES,
  CROP_NUTRIENT_RECOMMENDATIONS,
  PLANT_DISEASE_CATALOG,
  DISEASE_TREATMENTS
} from '../data/flowerCatalog.js';

const TINY_JPEG_DATA_URL = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==';

const makeRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
  return res;
};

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

console.log('\n=== AgriSaarthi Phases 4–8 Automated Tests ===\n');

// 1. Photo validation
await run('1. Photo validation rejects empty, bad MIME, >4 photos, oversized', () => {
  assert.equal(validateAndNormalizePhotos([]).valid, false);
  assert.equal(validateAndNormalizePhotos([{ part: 'flower', dataUrl: 'data:image/svg+xml;base64,AAAA' }]).valid, false);
  assert.equal(validateAndNormalizePhotos([{ part: 'flower', dataUrl: 'not-a-data-url' }]).valid, false);
  assert.equal(validateAndNormalizePhotos([
    { part: 'flower', dataUrl: TINY_JPEG_DATA_URL },
    { part: 'leaf', dataUrl: TINY_JPEG_DATA_URL },
    { part: 'stem', dataUrl: TINY_JPEG_DATA_URL },
    { part: 'root', dataUrl: TINY_JPEG_DATA_URL },
    { part: 'other', dataUrl: TINY_JPEG_DATA_URL }
  ]).valid, false);
  const big = 'data:image/jpeg;base64,' + 'A'.repeat(6 * 1024 * 1024);
  assert.equal(validateAndNormalizePhotos([{ part: 'flower', dataUrl: big }]).valid, false);

  const ok = validateAndNormalizePhotos([{ part: 'flower', dataUrl: TINY_JPEG_DATA_URL }, { part: 'bad_part', dataUrl: TINY_JPEG_DATA_URL }]);
  assert.equal(ok.valid, true);
  assert.equal(ok.photos.length, 2);
  assert.equal(ok.photos[1].part, 'other');
});

// 2. GeminiProvider multimodal payload
await run('2. GeminiProvider.buildContents supports inlineImages[] cleanly', () => {
  const gp = new GeminiProvider({ apiKey: 'test-placeholder-key', model: 'gemini-3.5-flash-lite' });
  const contents = gp.buildContents({
    userText: 'Identify this flower',
    conversationHistory: [],
    inlineImages: [
      { mimeType: 'image/jpeg', data: 'AAAA', part: 'flower' },
      { mimeType: 'image/png', data: 'BBBB', part: 'leaf' }
    ]
  });
  assert.equal(contents.length, 1);
  assert.equal(contents[0].role, 'user');
  const parts = contents[0].parts;
  assert.equal(parts.filter(p => p.inline_data).length, 2);
  assert.equal(parts.find(p => p.inline_data).inline_data.mime_type, 'image/jpeg');
  assert.ok(parts.some(p => p.text && p.text.includes('Identify this flower')));
});

// 3. Identification calibration & variety guardrails
await run('3. Identification calibration suppresses uncertain variety and flags low confidence', () => {
  const jasmine = FLOWER_CROPS.find(c => c.slug.includes('jasmine')) || FLOWER_CROPS[0];
  const matched = matchFlowerCropCatalog(
    { scientificName: jasmine.scientific_name, flowerName: jasmine.common_name_en },
    FLOWER_CROPS,
    FLOWER_VARIETIES
  );
  assert.ok(matched.matchedCrop, 'Expected catalog match');

  const suppressed = calibrateIdentificationResult(
    {
      flowerName: jasmine.common_name_en,
      scientificName: jasmine.scientific_name,
      speciesConfidence: 82,
      varietyGuess: 'Madurai Malli',
      varietyDistinguishable: true,
      varietyConfidence: 45,
      alternatives: [{ name: 'Mullai', scientificName: 'Jasminum auriculatum', reason: 'Similar buds' }]
    },
    { qualityWarnings: [], catalogCrops: FLOWER_CROPS, catalogVarieties: FLOWER_VARIETIES }
  );
  assert.equal(suppressed.varietyGuess, null, 'Variety below 65% must be suppressed');
  assert.equal(suppressed.needsMorePhotos, false);

  const nonDist = calibrateIdentificationResult(
    {
      flowerName: jasmine.common_name_en,
      scientificName: jasmine.scientific_name,
      speciesConfidence: 88,
      varietyGuess: 'Madurai Malli',
      varietyDistinguishable: false,
      varietyConfidence: 95
    },
    { qualityWarnings: [], catalogCrops: FLOWER_CROPS, catalogVarieties: FLOWER_VARIETIES }
  );
  assert.equal(nonDist.varietyGuess, null, 'Non-distinguishable variety must be suppressed');

  const lowConf = calibrateIdentificationResult(
    { flowerName: 'Unknown', speciesConfidence: 42 },
    { qualityWarnings: [], catalogCrops: FLOWER_CROPS, catalogVarieties: FLOWER_VARIETIES }
  );
  assert.equal(lowConf.needsMorePhotos, true);
  assert.ok(lowConf.followUpPrompt && lowConf.followUpPrompt.length > 10);

  const blurry = calibrateIdentificationResult(
    { flowerName: jasmine.common_name_en, scientificName: jasmine.scientific_name, speciesConfidence: 85 },
    { qualityWarnings: ['Image appears blurry.'], catalogCrops: FLOWER_CROPS, catalogVarieties: FLOWER_VARIETIES }
  );
  assert.equal(blurry.needsMorePhotos, true);
});

// 4. Disease diagnosis calibration & safety guardrails
await run('4. Disease diagnosis never confirms, flags quarantine alert, prepends verified IPM', () => {
  const whiteRust = PLANT_DISEASE_CATALOG.find(d => (d.name_en || '').toLowerCase().includes('white rust')) || PLANT_DISEASE_CATALOG[0];
  const matched = matchDiseaseCatalog(
    { possibleProblem: whiteRust.name_en },
    PLANT_DISEASE_CATALOG,
    DISEASE_TREATMENTS
  );
  assert.ok(matched.matchedDisease, 'Expected disease catalog match');

  const cal = calibrateDiagnosisResult(
    {
      possibleProblem: whiteRust.name_en,
      issueType: whiteRust.issue_type,
      severity: 'High',
      confidence: 74,
      observedSymptoms: ['White pustules on leaf underside'],
      treatmentOptions: [{ type: 'chemical', summary: 'Follow label fungicide guidance' }]
    },
    {
      catalogDiseases: PLANT_DISEASE_CATALOG,
      catalogTreatments: DISEASE_TREATMENTS,
      farmerAnswers: {},
      qualityWarnings: []
    }
  );

  assert.equal(cal.isConfirmedDiagnosis, false, 'Diagnosis must NEVER be confirmed');
  assert.ok(cal.followUpQuestions.length >= 5, 'Must provide default follow-up questions');
  assert.ok(Array.isArray(cal.treatmentOptions) && cal.treatmentOptions.length >= 1);
  if (matched.matchedDisease.is_quarantine_alert) {
    assert.equal(cal.diagnosisStatus, 'expert_referred');
    assert.equal(cal.isQuarantineAlert, true);
  }
});

// 5. Fertilizer deterministic unit conversions
await run('5. Fertilizer convertArea converts sqft, cents, acres, hectares accurately', () => {
  const ac = convertArea(1, 'acres');
  assert.ok(Math.abs(ac.cents - 100) < 0.1);
  assert.ok(Math.abs(ac.sqft - 43560) < 1);
  assert.ok(Math.abs(ac.hectares - 0.404686) < 0.001);

  const ha = convertArea(1, 'hectares');
  assert.ok(Math.abs(ha.acres - 2.47105) < 0.01);

  const ct = convertArea(50, 'cents');
  assert.ok(Math.abs(ct.acres - 0.5) < 0.001);

  assert.throws(() => convertArea(0, 'acres'));
  assert.throws(() => convertArea(-2, 'hectares'));
  assert.throws(() => convertArea(1, 'bigha'));
});

// 6. Fertilizer calculation scaling, provisional flag & zero invented costs
await run('6. Fertilizer scaling handles per_plant vs per_hectare, provisional flag, null cost', () => {
  const sampleCrop = FLOWER_CROPS[0];
  const sampleVar = FLOWER_VARIETIES.find(v => v.flower_crop_id === sampleCrop.id) || null;
  const src = AGRICULTURAL_SOURCES[0];

  const perPlantPlan = calculateFertilizerPlan({
    areaValue: 1, areaUnit: 'acres', crop: sampleCrop, variety: sampleVar,
    nutrientRecommendation: {
      basis_unit: 'per_plant', n_kg: 0.06, p2o5_kg: 0.12, k2o_kg: 0.12,
      organic_manure_qty: 10, organic_manure_unit: 'kg/plant', crop_age_stage: 'Full bearing'
    },
    source: src, spacingRowCm: 100, spacingPlantCm: 100, soilTestProvided: false
  });
  assert.equal(perPlantPlan.isProvisional, true);
  assert.equal(perPlantPlan.estimatedInputCost, null);
  assert.ok(perPlantPlan.approxPlantPopulation > 4000 && perPlantPlan.approxPlantPopulation < 4100);
  const expectedN = +(perPlantPlan.approxPlantPopulation * 0.06).toFixed(2);
  assert.ok(Math.abs(perPlantPlan.nutrientBreakdown.totalElementalKg.nKg - expectedN) < 0.5);
  assert.ok(Math.abs(perPlantPlan.commercialEquivalents.ureaKg - expectedN / 0.46) < 1);

  const perHaPlan = calculateFertilizerPlan({
    areaValue: 1, areaUnit: 'hectares', crop: sampleCrop, variety: sampleVar,
    nutrientRecommendation: {
      basis_unit: 'per_hectare', n_kg: 100, p2o5_kg: 50, k2o_kg: 50, crop_age_stage: 'Basal + Top'
    },
    source: src, soilTestProvided: true
  });
  assert.equal(perHaPlan.isProvisional, false);
  assert.ok(Math.abs(perHaPlan.nutrientBreakdown.totalElementalKg.nKg - 100) < 0.1);
  assert.ok(Math.abs(perHaPlan.commercialEquivalents.ureaKg - 100 / 0.46) < 0.5);
  assert.ok(Math.abs(perHaPlan.commercialEquivalents.sspKg - 50 / 0.16) < 0.5);
  assert.ok(Math.abs(perHaPlan.commercialEquivalents.mopKg - 50 / 0.60) < 0.5);
});

// 7. Controller IDOR isolation for Calculator History
await run('7. Fertilizer history API enforces user scoping (IDOR protection)', async () => {
  const cropId = CROP_NUTRIENT_RECOMMENDATIONS[0]?.flower_crop_id || FLOWER_CROPS[0].id;
  const rCreate = makeRes();
  await postCalculateFertilizer({
    user: { id: 'farmer_A' },
    body: { flowerCropId: cropId, areaValue: 0.5, areaUnit: 'acres', save: true }
  }, rCreate);
  assert.equal(rCreate.statusCode, 200);
  assert.equal(rCreate.body.success, true);
  const calcId = rCreate.body.id;

  const rListB = makeRes();
  await listFertilizerHistory({ user: { id: 'farmer_B' }, query: {} }, rListB);
  assert.equal(rListB.body.data.some(x => x.id === calcId), false);

  const rDelB = makeRes();
  await deleteFertilizerHistory({ user: { id: 'farmer_B' }, params: { id: calcId } }, rDelB);
  assert.equal(rDelB.statusCode, 404);

  const rDelA = makeRes();
  await deleteFertilizerHistory({ user: { id: 'farmer_A' }, params: { id: calcId } }, rDelA);
  assert.equal(rDelA.statusCode, 200);
});

// 8. Flower Farms CRUD + IDOR
await run('8. Flower Farms CRUD enforces validation and user isolation', async () => {
  const badRes = makeRes();
  await createFlowerFarm({ user: { id: 'farmer_A' }, body: { farmName: '', areaValue: 1, areaUnit: 'acres' } }, badRes);
  assert.equal(badRes.statusCode, 400);

  const okRes = makeRes();
  await createFlowerFarm({
    user: { id: 'farmer_A' },
    body: { farmName: 'West Malli Plot', areaValue: 75, areaUnit: 'cents', soilPh: 6.5 }
  }, okRes);
  assert.equal(okRes.statusCode, 201);
  const farmId = okRes.body.data.id;

  const listB = makeRes();
  await listFlowerFarms({ user: { id: 'farmer_B' } }, listB);
  assert.equal(listB.body.count, 0);

  const delB = makeRes();
  await deleteFlowerFarm({ user: { id: 'farmer_B' }, params: { id: farmId } }, delB);
  assert.equal(delB.statusCode, 404);

  const delA = makeRes();
  await deleteFlowerFarm({ user: { id: 'farmer_A' }, params: { id: farmId } }, delA);
  assert.equal(delA.statusCode, 200);
});

// 9. Recovery Plan, Task Toggle, Progress Log (worse => alert), IDOR
await run('9. Recovery plan creates tasks, toggles, escalates on worse trend, enforces IDOR', async () => {
  const cRes = makeRes();
  await createRecoveryPlan({
    user: { id: 'farmer_A' },
    body: {
      diseaseName: 'Leaf Spot Test',
      issueType: 'fungal',
      immediateActions: ['Remove spotted leaves'],
      createReminders: false
    }
  }, cRes);
  assert.equal(cRes.statusCode, 201);
  const planId = cRes.body.data.id;
  const firstTask = cRes.body.data.tasks[0];
  assert.ok(firstTask, 'Expected adaptive tasks created');

  // IDOR check
  const getB = makeRes();
  await getRecoveryPlanById({ user: { id: 'farmer_B' }, params: { id: planId } }, getB);
  assert.equal(getB.statusCode, 404);

  // Toggle task
  const tRes = makeRes();
  await toggleRecoveryTask({ user: { id: 'farmer_A' }, params: { id: planId, taskId: firstTask.id }, body: { isCompleted: true } }, tRes);
  assert.equal(tRes.statusCode, 200);
  assert.equal(tRes.body.isCompleted, true);

  // Log worsening progress with photo
  const pRes = makeRes();
  await addRecoveryProgress({
    user: { id: 'farmer_A' },
    params: { id: planId },
    body: { checkDay: 4, entryType: 'observation', symptomTrend: 'worse', notes: 'More spots appeared', photo: TINY_JPEG_DATA_URL }
  }, pRes);
  assert.equal(pRes.statusCode, 201);

  const getA = makeRes();
  await getRecoveryPlanById({ user: { id: 'farmer_A' }, params: { id: planId } }, getA);
  assert.equal(getA.body.data.status, 'needs_attention');
  assert.equal(getA.body.data.expert_alert_flag, 1);
  assert.equal(getA.body.data.tasks.find(t => t.id === firstTask.id).is_completed, 1);

  const delA = makeRes();
  await deleteRecoveryPlan({ user: { id: 'farmer_A' }, params: { id: planId } }, delA);
  assert.equal(delA.statusCode, 200);
});

// 10. PR #18 compareFlowerVarieties non-string guard
await run('10. compareFlowerVarieties rejects non-string elements cleanly', async () => {
  const { compareFlowerVarieties } = await import('../controllers/flowerController.js');
  const res = makeRes();
  await compareFlowerVarieties({ body: { varietyIds: [123, { a: 1 }] } }, res);
  assert.equal(res.statusCode, 400);
});

// 11. Migration 004 exists & is purely additive (no DROP/TRUNCATE/DELETE)
await run('11. Migration 004 is purely additive and safe', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { splitSqlStatements } = await import('../config/migrations.js');
  const sql = fs.readFileSync(path.resolve(process.cwd(), '../database/migrations/004_flower_intel_corrections_and_tasks.sql'), 'utf8');
  const stmts = splitSqlStatements(sql);
  assert.equal(stmts.length, 2, 'Expected exactly 2 CREATE TABLE IF NOT EXISTS statements');
  assert.match(sql, /CREATE TABLE IF NOT EXISTS plant_identification_corrections/i);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS recovery_tasks/i);
  assert.equal(/\b(DROP\s+TABLE|TRUNCATE|DELETE\s+FROM)\b/i.test(sql), false, 'Migration must not be destructive');
});

// 12. Cross-user FK spoofing rejected on createRecoveryPlan
await run('12. createRecoveryPlan rejects another user farmId with 404', async () => {
  const fA = makeRes();
  await createFlowerFarm({ user: { id: 'farmer_fk_A' }, body: { farmName: 'Private Plot A', areaValue: 1, areaUnit: 'acres' } }, fA);
  assert.equal(fA.statusCode, 201);
  const farmAId = fA.body.data.id;

  const spoof = makeRes();
  await createRecoveryPlan({
    user: { id: 'farmer_fk_B' },
    body: { farmId: farmAId, diseaseName: 'Spoof Attempt', issueType: 'fungal' }
  }, spoof);
  assert.equal(spoof.statusCode, 404);

  await deleteFlowerFarm({ user: { id: 'farmer_fk_A' }, params: { id: farmAId } }, makeRes());
});

// 13. GeminiProvider.diagnosePlantImages maps all 7 frontend follow-up keys into prompt
await run('13. GeminiProvider.diagnosePlantImages preserves all 7 frontend follow-up answers', async () => {
  const gp = new GeminiProvider();
  let capturedUserText = '';
  gp.generateJSON = async (contents) => {
    capturedUserText = contents?.[0]?.parts?.[0]?.text || '';
    return { possibleProblem: 'Leaf Spot', issueType: 'fungal', confidence: 65, severity: 'Moderate' };
  };
  await gp.diagnosePlantImages([{ mimeType: 'image/jpeg', data: 'AAAA', part: 'leaf' }], {
    plantName: 'Jasmine',
    language: 'en',
    answers: {
      startedWhen: '5 days ago',
      affectedPart: 'Lower leaves',
      recentWeather: 'Heavy rain',
      irrigationFreq: 'Daily drip',
      recentSprays: 'Neem oil',
      spreadPattern: 'Corner patch',
      plantAge: '6 months'
    }
  });
  for (const val of ['5 days ago', 'Lower leaves', 'Heavy rain', 'Daily drip', 'Neem oil', 'Corner patch', '6 months']) {
    assert.ok(capturedUserText.includes(val), `Missing follow-up answer in Gemini prompt: ${val}`);
  }
});

// 14. RBAC defense-in-depth on plantIntelRoutes
await run('14. plantIntelRoutes restricts access to farmer/expert/admin (blocks buyer)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const src = fs.readFileSync(path.resolve(process.cwd(), 'routes/plantIntelRoutes.js'), 'utf8');
  assert.match(src, /router\.use\(protect,\s*authorize\('farmer',\s*'expert',\s*'admin'\)\)/);
});

// 15. Image magic-bytes check blocks spoofed MIME headers
await run('15. validateAndNormalizePhotos rejects spoofed magic bytes (HTML/JS disguised as JPEG/PNG/WebP)', () => {
  const fakeJpeg = 'data:image/jpeg;base64,' + Buffer.from('<html><script>alert(1)</script>'.repeat(10)).toString('base64');
  assert.equal(validateAndNormalizePhotos([{ part: 'flower', dataUrl: fakeJpeg }]).valid, false);
  const fakePng = 'data:image/png;base64,' + Buffer.from('NOT_A_PNG_FILE_CONTENT_PADDING_'.repeat(10)).toString('base64');
  assert.equal(validateAndNormalizePhotos([{ part: 'leaf', dataUrl: fakePng }]).valid, false);
  const fakeWebp = 'data:image/webp;base64,' + Buffer.from('RIFFxxxxNOTW'.repeat(20)).toString('base64');
  assert.equal(validateAndNormalizePhotos([{ part: 'stem', dataUrl: fakeWebp }]).valid, false);
});

// 16. Fertilizer math edge cases: per_acre scaling and soilPh range rejection
await run('16. Fertilizer calculator handles per_acre scaling and rejects invalid soilPh', () => {
  const sampleCrop = FLOWER_CROPS[0];
  const src = AGRICULTURAL_SOURCES[0];
  const perAcre = calculateFertilizerPlan({
    areaValue: 100, areaUnit: 'cents', crop: sampleCrop,
    nutrientRecommendation: { basis_unit: 'per_acre', n_kg: 40, p2o5_kg: 20, k2o_kg: 30, crop_age_stage: 'Annual' },
    source: src, soilPh: 6.5, soilTestProvided: true
  });
  assert.equal(perAcre.area.acres, 1);
  assert.equal(perAcre.nutrientBreakdown.totalElementalKg.nKg, 40);
  assert.ok(Math.abs(perAcre.commercialEquivalents.ureaKg - 40 / 0.46) < 0.05);
  assert.ok(Math.abs(perAcre.commercialEquivalents.sspKg - 20 / 0.16) < 0.05);
  assert.ok(Math.abs(perAcre.commercialEquivalents.mopKg - 30 / 0.60) < 0.05);

  assert.throws(() => calculateFertilizerPlan({ areaValue: 1, areaUnit: 'acres', crop: sampleCrop, soilPh: 1.5 }));
  assert.throws(() => calculateFertilizerPlan({ areaValue: 1, areaUnit: 'acres', crop: sampleCrop, soilPh: 12.0 }));
});

// 17. End-to-end identifyPlant & diagnosePlantHealth service integration with mocked Gemini provider
await run('17. identifyPlant and diagnosePlantHealth integrate cleanly with mocked provider and skip failing Python check', async () => {
  const { identifyPlant } = await import('../services/plantIntel/plantIdService.js');
  const { diagnosePlantHealth } = await import('../services/plantIntel/diseaseDiagnosisService.js');
  const jasmine = FLOWER_CROPS.find(c => c.slug.includes('jasmine')) || FLOWER_CROPS[0];

  const mockProvider = {
    name: 'Gemini',
    isAvailable: () => true,
    getModel: () => 'gemini-3.5-flash-lite',
    identifyPlantImages: async () => ({
      flowerName: jasmine.common_name_en,
      scientificName: jasmine.scientific_name,
      speciesConfidence: 62,
      varietyDistinguishable: true,
      varietyGuess: 'Madurai Malli',
      varietyConfidence: 88,
      explanation: 'Mocked low-confidence test response.',
      diagnostics: { provider: 'Gemini', model: 'gemini-3.5-flash-lite' }
    }),
    diagnosePlantImages: async () => ({
      possibleProblem: 'Leaf Spot',
      issueType: 'fungal',
      confidence: 68,
      severity: 'Moderate',
      observedSymptoms: ['Brown circular spots'],
      treatmentOptions: [{ type: 'cultural', summary: 'Remove fallen infected leaves' }],
      diagnostics: { provider: 'Gemini', model: 'gemini-3.5-flash-lite' }
    })
  };

  const idRes = await identifyPlant({
    photos: [{ part: 'flower', dataUrl: TINY_JPEG_DATA_URL }],
    language: 'en',
    catalogCrops: FLOWER_CROPS,
    catalogVarieties: FLOWER_VARIETIES,
    providerOverride: mockProvider,
    qualityCheckFn: async () => ({ checked: false, warnings: [] })
  });
  assert.equal(idRes.needsMorePhotos, true, 'Species confidence 62% must request more photos');
  assert.ok(idRes.matchedCrop?.slug, 'Should cross-match catalog crop');
  assert.equal(idRes.modelUsed, 'gemini-3.5-flash-lite');

  const dgRes = await diagnosePlantHealth({
    photos: [{ part: 'leaf', dataUrl: TINY_JPEG_DATA_URL }],
    plantName: jasmine.common_name_en,
    answers: { startedWhen: '3 days ago' },
    language: 'en',
    catalogDiseases: PLANT_DISEASE_CATALOG,
    catalogTreatments: DISEASE_TREATMENTS,
    providerOverride: mockProvider,
    qualityCheckFn: async () => ({ checked: false, warnings: [] })
  });
  assert.equal(dgRes.isConfirmedDiagnosis, false);
  assert.equal(dgRes.farmerAnswersProvided.startedWhen, '3 days ago');
  assert.equal(dgRes.modelUsed, 'gemini-3.5-flash-lite');
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
