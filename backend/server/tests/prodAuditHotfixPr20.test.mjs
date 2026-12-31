/**
 * prodAuditHotfixPr20.test.mjs
 * Regression tests for all 5 live production audit fixes in PR #20.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeConfidencePercent as normDiagConf,
  calibrateDiagnosisResult
} from '../services/plantIntel/diseaseDiagnosisService.js';
import {
  normalizeConfidencePercent as normIdConf,
  calibrateIdentificationResult
} from '../services/plantIntel/plantIdService.js';
import { calculateFertilizerPlan } from '../services/plantIntel/fertilizerCalculatorService.js';
import { FLOWER_CROPS, AGRICULTURAL_SOURCES } from '../data/flowerCatalog.js';

let passed = 0;
let failed = 0;
const run = (name, fn) => {
  try {
    fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL: ${name}\n    ${err.stack || err.message}`);
    failed++;
  }
};

console.log('\n=== PR #20 Production Audit Hotfix Regression Tests ===\n');

// 1. No bound `LIMIT ?` in plantIntelController.js (Aiven MySQL 8 prepared-statement fix)
run('1. plantIntelController.js uses validated integer LIMIT interpolation (no bound LIMIT ?)', () => {
  const raw = fs.readFileSync(path.resolve(process.cwd(), 'controllers/plantIntelController.js'), 'utf8');
  const src = raw.replace(/\/\/.*$/gm, '');
  assert.equal(/LIMIT\s+\?/i.test(src), false, 'Found forbidden bound LIMIT ? placeholder');
  const matches = src.match(/LIMIT\s+\$\{limit\}/g) || [];
  assert.equal(matches.length, 3, `Expected 3 sanitized LIMIT \${limit} clauses, found ${matches.length}`);
  assert.match(src, /const sanitizeLimit\s*=/);
});

// 2. Confidence normalization: decimal (0..1) -> percentage (0..100) consistently
run('2. Disease diagnosis and plant identification normalize decimal confidence (0..1 -> 0..100%)', () => {
  assert.equal(normDiagConf(0), 0);
  assert.equal(normDiagConf(0.85), 85);
  assert.equal(normDiagConf(0.9), 90);
  assert.equal(normDiagConf(1), 100);
  assert.equal(normDiagConf(74), 74);
  assert.equal(normDiagConf(120), 100);
  assert.equal(normDiagConf(-5), 0);

  assert.equal(normIdConf(0.62), 62);
  assert.equal(normIdConf(0.91), 91);
  assert.equal(normIdConf(88), 88);

  const diag = calibrateDiagnosisResult({
    possibleProblem: 'Possible Black Spot',
    issueType: 'fungal',
    severity: 'Moderate',
    confidence: 0.9
  });
  assert.equal(diag.confidence, 90);
  assert.equal(diag.isConfirmedDiagnosis, false);

  const id = calibrateIdentificationResult({
    flowerName: 'Jasmine',
    scientificName: 'Jasminum sambac',
    speciesConfidence: 0.9,
    varietyDistinguishable: true,
    varietyGuess: 'Madurai Malli',
    varietyConfidence: 0.55
  }, { catalogCrops: FLOWER_CROPS, catalogVarieties: [] });
  assert.equal(id.speciesConfidence, 90);
  assert.equal(id.varietyGuess, null, 'Normalized 55% variety confidence must still be suppressed (<65%)');
});

// 3. Fertilizer calculator strips /ha, /acre, /plant from scaled organic manure unit label
run('3. Fertilizer calculator strips per-unit suffix from scaled FYM total label', () => {
  const tuberose = FLOWER_CROPS.find(c => c.slug.includes('tuberose')) || FLOWER_CROPS[0];
  const plan = calculateFertilizerPlan({
    areaValue: 1,
    areaUnit: 'acres',
    crop: tuberose,
    nutrientRecommendation: {
      basis_unit: 'per_hectare',
      n_kg: 200, p2o5_kg: 200, k2o_kg: 200,
      organic_manure_qty: 25,
      organic_manure_unit: 'tonnes/ha FYM'
    },
    source: AGRICULTURAL_SOURCES[0],
    soilTestProvided: false
  });
  assert.ok(Math.abs(plan.organicManure.totalQty - 10.13) < 0.05);
  assert.equal(plan.organicManure.unit, 'tonnes FYM');
  assert.equal(/\/(ha|acre|plant)/i.test(plan.organicManure.unit), false);
});

// 4. AskQuery.jsx & api.js gracefully handle backend TTS HTTP 503 with browser SpeechSynthesis fallback
run('4. AskQuery.jsx caches HTTP 503 from TTS and falls back to browser SpeechSynthesis', () => {
  const askSrc = fs.readFileSync(path.resolve(process.cwd(), '../../frontend/src/pages/AskQuery.jsx'), 'utf8');
  assert.match(askSrc, /ttsBackendUnavailableRef/);
  assert.match(askSrc, /ttsRes\.status === 503/);
  assert.match(askSrc, /speakWithBrowserTTS\(clean,\s*targetLang,\s*key\)/);

  const apiSrc = fs.readFileSync(path.resolve(process.cwd(), '../../frontend/src/services/api.js'), 'utf8');
  assert.match(apiSrc, /textToSpeech:[\s\S]{0,450}try\s*\{\s*data = await res\.json\(\)/);
});

// 5. MultiPhotoUploader preserves strict JPEG/PNG/WebP accept & rear camera capture="environment"
run('5. MultiPhotoUploader enforces accept="image/jpeg,image/png,image/webp" and capture="environment"', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), '../../frontend/src/components/flower/MultiPhotoUploader.jsx'), 'utf8');
  const acceptMatches = src.match(/accept="image\/jpeg,image\/png,image\/webp"/g) || [];
  assert.equal(acceptMatches.length, 2, 'Both camera and gallery inputs must restrict accept MIME types');
  assert.match(src, /capture="environment"/);
  assert.match(src, /data-testid="plant-camera-input"/);
  assert.match(src, /data-testid="plant-gallery-input"/);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
