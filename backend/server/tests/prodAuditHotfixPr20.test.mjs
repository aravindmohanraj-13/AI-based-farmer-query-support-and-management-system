/**
 * prodAuditHotfixPr20.test.mjs
 * Comprehensive behavioral & security regression tests for PR #20:
 *  1. Strict integer sanitizeLimit validation (rejects decimals, trailing text, negatives, SQLi).
 *  2. Mocked MySQL behavioral tests for ALL 3 history controllers verifying SQL LIMIT integer,
 *     single bound [userId] parameter, edge-case limits, and user_id isolation.
 *  3. Real behavioral tests for frontend TTS controller (success, 503 fallback + circuit-breaker,
 *     transient errors, unsupported browser, duplicate playback prevention).
 *  4. Expanded confidence normalization (decimal, percentage, 0, 1, negative, >100, strings)
 *     preserving diagnosis confirmation safeguard & variety threshold.
 *  5. Fertilizer FYM total unit stripping & MultiPhotoUploader input attributes.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeLimit,
  setPlantIntelMysqlOverrideForTest,
  listIdentifications,
  listHealthReports,
  listFertilizerHistory
} from '../controllers/plantIntelController.js';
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
import { createTtsController } from '../../../frontend/src/utils/ttsPlayback.js';

const makeRes = () => ({
  statusCode: 200,
  body: null,
  status(c) { this.statusCode = c; return this; },
  json(b) { this.body = b; return this; }
});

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

console.log('\n=== PR #20 Strengthened Behavioral Regression Tests ===\n');

// 1. Strict sanitizeLimit edge cases
await run('1. sanitizeLimit strictly validates integers 1..100 and rejects malformed/decimal/negative inputs', () => {
  assert.equal(sanitizeLimit(undefined), 25);
  assert.equal(sanitizeLimit(null), 25);
  assert.equal(sanitizeLimit(''), 25);
  assert.equal(sanitizeLimit('   '), 25);
  assert.equal(sanitizeLimit(0), 25);
  assert.equal(sanitizeLimit('0'), 25);
  assert.equal(sanitizeLimit(-5), 25);
  assert.equal(sanitizeLimit('-1'), 25);
  assert.equal(sanitizeLimit(12.9), 25, 'Decimal number must fall back, not truncate');
  assert.equal(sanitizeLimit('12.5'), 25, 'Decimal string must fall back');
  assert.equal(sanitizeLimit('10abc'), 25, 'Trailing chars must be rejected');
  assert.equal(sanitizeLimit('10; DROP TABLE users'), 25, 'SQLi attempt must fall back');
  assert.equal(sanitizeLimit('1e2'), 25, 'Scientific notation must fall back');
  assert.equal(sanitizeLimit(999), 100, 'Oversized number must cap at 100');
  assert.equal(sanitizeLimit('5000'), 100, 'Oversized string must cap at 100');
  assert.equal(sanitizeLimit(1), 1);
  assert.equal(sanitizeLimit('10'), 10);
  assert.equal(sanitizeLimit('100'), 100);
});

// 2. Behavioral mocked MySQL tests for ALL 3 history controllers
await run('2. All 3 history controllers emit validated integer LIMIT, bind only [userId], and preserve isolation', async () => {
  const calls = [];
  const sampleIdentRow = {
    id: 'pid_1', species_name: 'Jasmine', scientific_name: 'Jasminum sambac',
    matched_crop_slug: 'jasmine-gundumalli', variety_guess: null,
    species_confidence: 90, variety_confidence: null, alternatives_json: '[]',
    needs_more_photos: 0, follow_up_prompt: null, provider_used: 'Gemini',
    model_used: 'gemini-3.5-flash-lite', language: 'en', photos_json: '[]',
    created_at: '2026-12-31T10:00:00Z'
  };
  const sampleHealthRow = {
    id: 'phr_1', diagnosis_status: 'possible', matched_disease_name: 'Leaf Spot',
    severity: 'Moderate', observed_symptoms_json: '[]', immediate_actions_json: '[]',
    preventive_actions_json: '[]', treatment_options_json: '[]',
    monitoring_schedule_json: '[]', photos_json: '[]', language: 'en',
    created_at: '2026-12-31T10:00:00Z'
  };
  const sampleCalcRow = {
    id: 'fcl_1', user_id: 'farmer_A', result_json: '{"crop":{"commonNameEn":"Tuberose"}}',
    created_at: '2026-12-31T10:00:00Z'
  };

  setPlantIntelMysqlOverrideForTest({
    execute: async (sql, params) => {
      calls.push({ sql, params });
      if (sql.includes('plant_identification_history')) return [[sampleIdentRow]];
      if (sql.includes('plant_health_reports')) return [[sampleHealthRow]];
      if (sql.includes('fertilizer_calculations')) return [[sampleCalcRow]];
      return [[]];
    }
  });

  try {
    const cases = [
      { rawLimit: undefined, expected: 25 },
      { rawLimit: '-10', expected: 25 },
      { rawLimit: '9999', expected: 100 },
      { rawLimit: '15.7', expected: 25 },
      { rawLimit: '42; DROP TABLE x', expected: 25 },
      { rawLimit: '12', expected: 12 }
    ];

    for (const [fn, label, userId] of [
      [listIdentifications, 'listIdentifications', 'farmer_A'],
      [listHealthReports, 'listHealthReports', 'farmer_B'],
      [listFertilizerHistory, 'listFertilizerHistory', 'farmer_C']
    ]) {
      for (const tc of cases) {
        calls.length = 0;
        const res = makeRes();
        await fn({ user: { id: userId }, query: { limit: tc.rawLimit } }, res);
        assert.equal(res.statusCode, 200, `${label} failed for limit=${tc.rawLimit}`);
        assert.equal(res.body.success, true);
        assert.equal(calls.length, 1, `${label} expected 1 SQL call`);
        const { sql, params } = calls[0];
        assert.equal(/LIMIT\s+\?/i.test(sql), false, `${label} must NOT bind LIMIT ?`);
        assert.match(sql, new RegExp(`LIMIT\\s+${tc.expected}\\b`), `${label} expected LIMIT ${tc.expected} in SQL: ${sql}`);
        assert.match(sql, /user_id\s*=\s*\?/i, `${label} must scope by user_id = ?`);
        assert.deepEqual(params, [userId], `${label} must bind ONLY [userId], got ${JSON.stringify(params)}`);
        if (typeof tc.rawLimit === 'string' && tc.rawLimit.includes('DROP')) {
          assert.equal(sql.includes('DROP'), false, `${label} must never interpolate raw input`);
        }
      }
    }
  } finally {
    setPlantIntelMysqlOverrideForTest(null);
  }
});

// 3. Real behavioral TTS controller tests
await run('3. TTS controller handles backend success, 503 circuit-breaker, transient error, unsupported browser & duplicate prevention', async () => {
  // 3a. Successful backend TTS -> plays audio, never calls browser speechSynthesis
  let audioPlayed = 0;
  let browserSpoken = 0;
  let browserCancelled = 0;
  const fakeSynth = {
    cancel: () => { browserCancelled++; },
    speak: (utt) => { browserSpoken++; utt._captured = true; }
  };
  const okCtrl = createTtsController({
    fetchTts: async () => ({ success: true, audioBase64: 'AAA=', mimeType: 'audio/mp3', status: 200 }),
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: (text) => ({ text, lang: '', rate: 1, voice: null }),
    createAudio: (src) => ({ src, pause() {}, play: async () => { audioPlayed++; } })
  });
  const okRes = await okCtrl.speak({ text: 'Water jasmine early morning.', targetLang: 'en', key: 'm1' });
  assert.equal(okRes.used, 'backend');
  assert.equal(audioPlayed, 1);
  assert.equal(browserSpoken, 0);

  // 3b. Toggle stop on same key prevents duplicate playback
  const stopRes = await okCtrl.speak({ text: 'Water jasmine early morning.', targetLang: 'en', key: 'm1' });
  assert.equal(stopRes.used, 'stopped');
  assert.equal(okCtrl.getState().playingKey, null);

  // 3c. HTTP 503 -> falls back to browser SpeechSynthesis, caches flag, skips backend on next click
  let backendCalls = 0;
  const notices = [];
  browserSpoken = 0;
  browserCancelled = 0;
  const fail503Ctrl = createTtsController({
    fetchTts: async () => { backendCalls++; return { success: false, status: 503 }; },
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: (text) => ({ text, lang: '', rate: 1, voice: null }),
    onNotice: (m) => notices.push(m)
  });
  const r1 = await fail503Ctrl.speak({ text: 'First click', targetLang: 'en', key: 'k1' });
  assert.equal(r1.used, 'browser');
  assert.equal(backendCalls, 1);
  assert.equal(browserSpoken, 1);
  assert.equal(fail503Ctrl.getState().backendUnavailable, true);
  assert.ok(notices.some(n => n.toLowerCase().includes('browser speech')));

  // Second click with different key cancels prior speech and does NOT call backend again
  const r2 = await fail503Ctrl.speak({ text: 'Second click', targetLang: 'ta', bcp47: 'ta-IN', key: 'k2' });
  assert.equal(r2.used, 'browser');
  assert.equal(backendCalls, 1, 'Subsequent click after 503 must NOT hit backend again');
  assert.equal(browserSpoken, 2);
  assert.ok(browserCancelled >= 2, 'Prior utterance must be cancelled to prevent duplicate playback');

  // 3d. Transient network failure does NOT permanently disable backend TTS
  let transientCalls = 0;
  const transientCtrl = createTtsController({
    fetchTts: async () => {
      transientCalls++;
      if (transientCalls === 1) throw new Error('temporary network hiccup');
      return { success: true, audioBase64: 'BBB=', mimeType: 'audio/mp3', status: 200 };
    },
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: (text) => ({ text, lang: '', rate: 1, voice: null }),
    createAudio: (src) => ({ src, pause() {}, play: async () => {} })
  });
  const t1 = await transientCtrl.speak({ text: 'Try 1', key: 't1' });
  assert.equal(t1.used, 'browser');
  assert.equal(transientCtrl.getState().backendUnavailable, false);
  const t2 = await transientCtrl.speak({ text: 'Try 2', key: 't2' });
  assert.equal(t2.used, 'backend');
  assert.equal(transientCalls, 2);

  // 3e. Unsupported browser (missing speechSynthesis) fails gracefully without throwing
  const unsuppNotices = [];
  const unsuppCtrl = createTtsController({
    fetchTts: async () => ({ success: false, status: 503 }),
    getSpeechSynthesis: () => null,
    onNotice: (m) => unsuppNotices.push(m)
  });
  const u1 = await unsuppCtrl.speak({ text: 'Hello', key: 'u1' });
  assert.equal(u1.used, 'unsupported');
  assert.equal(unsuppCtrl.getState().playingKey, null);
  assert.ok(unsuppNotices.some(n => n.toLowerCase().includes('not supported')));
});

// 4. Expanded confidence normalization & safeguards
await run('4. Confidence normalization handles decimals, percentages, 0, 1, negatives, >100, strings & safeguards', () => {
  for (const fn of [normDiagConf, normIdConf]) {
    assert.equal(fn(0), 0);
    assert.equal(fn('0'), 0);
    assert.equal(fn(0.001), 0);
    assert.equal(fn(0.5), 50);
    assert.equal(fn(0.85), 85);
    assert.equal(fn(0.9), 90);
    assert.equal(fn('0.88'), 88);
    assert.equal(fn(1), 100);
    assert.equal(fn(1.5), 2);
    assert.equal(fn(64), 64);
    assert.equal(fn(65), 65);
    assert.equal(fn('72'), 72);
    assert.equal(fn(100), 100);
    assert.equal(fn(120), 100);
    assert.equal(fn(-5), 0);
    assert.equal(fn(NaN), 0);
    assert.equal(fn(null), 0);
    assert.equal(fn(undefined), 0);
  }

  const diag = calibrateDiagnosisResult({
    possibleProblem: 'Possible Black Spot',
    issueType: 'fungal',
    severity: 'Moderate',
    confidence: 0.9
  });
  assert.equal(diag.confidence, 90);
  assert.equal(diag.isConfirmedDiagnosis, false, 'Diagnosis must never be marked confirmed');

  // Variety suppression preserved with normalized decimal values
  const belowThreshold = calibrateIdentificationResult({
    flowerName: 'Jasmine', scientificName: 'Jasminum sambac',
    speciesConfidence: 0.9, varietyDistinguishable: true,
    varietyGuess: 'Madurai Malli', varietyConfidence: 0.64
  }, { catalogCrops: FLOWER_CROPS, catalogVarieties: [] });
  assert.equal(belowThreshold.speciesConfidence, 90);
  assert.equal(belowThreshold.varietyGuess, null);

  const nonDist = calibrateIdentificationResult({
    flowerName: 'Jasmine', scientificName: 'Jasminum sambac',
    speciesConfidence: 0.9, varietyDistinguishable: false,
    varietyGuess: 'Madurai Malli', varietyConfidence: 0.95
  }, { catalogCrops: FLOWER_CROPS, catalogVarieties: [] });
  assert.equal(nonDist.varietyGuess, null);

  const atThreshold = calibrateIdentificationResult({
    flowerName: 'Jasmine', scientificName: 'Jasminum sambac',
    speciesConfidence: 0.9, varietyDistinguishable: true,
    varietyGuess: 'Madurai Malli', varietyConfidence: 0.65
  }, { catalogCrops: FLOWER_CROPS, catalogVarieties: [] });
  assert.equal(atThreshold.varietyGuess, 'Madurai Malli');
  assert.equal(atThreshold.varietyConfidence, 65);
});

// 5. Fertilizer calculator strips /ha, /acre, /plant from scaled organic manure unit label
await run('5. Fertilizer calculator strips per-unit suffix from scaled FYM total label', () => {
  const tuberose = FLOWER_CROPS.find(c => c.slug.includes('tuberose')) || FLOWER_CROPS[0];
  const plan = calculateFertilizerPlan({
    areaValue: 1, areaUnit: 'acres', crop: tuberose,
    nutrientRecommendation: {
      basis_unit: 'per_hectare', n_kg: 200, p2o5_kg: 200, k2o_kg: 200,
      organic_manure_qty: 25, organic_manure_unit: 'tonnes/ha FYM'
    },
    source: AGRICULTURAL_SOURCES[0], soilTestProvided: false
  });
  assert.ok(Math.abs(plan.organicManure.totalQty - 10.13) < 0.05);
  assert.equal(plan.organicManure.unit, 'tonnes FYM');
  assert.equal(/\/(ha|acre|plant)/i.test(plan.organicManure.unit), false);
});

// 6. MultiPhotoUploader attributes
await run('6. MultiPhotoUploader enforces accept="image/jpeg,image/png,image/webp" and capture="environment"', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), '../../frontend/src/components/flower/MultiPhotoUploader.jsx'), 'utf8');
  const acceptMatches = src.match(/accept="image\/jpeg,image\/png,image\/webp"/g) || [];
  assert.equal(acceptMatches.length, 2, 'Both camera and gallery inputs must restrict accept MIME types');
  assert.match(src, /capture="environment"/);
  assert.match(src, /data-testid="plant-camera-input"/);
  assert.match(src, /data-testid="plant-gallery-input"/);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
