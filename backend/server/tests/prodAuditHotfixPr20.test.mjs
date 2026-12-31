/**
 * prodAuditHotfixPr20.test.mjs
 * Final comprehensive behavioral & security regression tests for PR #20:
 *  1. Strict integer sanitizeLimit validation (rejects decimals, trailing text, negatives, zero, SQLi).
 *  2. Zero-global-state DI mocked MySQL behavioral tests for ALL 3 history controllers:
 *     - validates integer LIMIT, zero bound LIMIT ?, single [userId] bound param, user_id isolation.
 *  3. Real behavioral tests for frontend TTS controller (success, 503 circuit-breaker,
 *     transient errors, missing speechSynthesis & missing SpeechSynthesisUtterance,
 *     duplicate playback prevention, toggle-stop, stale async cancel, dispose() unmount guard).
 *  4. Complete confidence normalization (0, 0.001, 0.01, 0.5, 0.65, 0.85, 0.9, 1, 1.5, 25, 50,
 *     65, 72, 85, 95, 100, 120, -5, NaN, null, undefined, numeric strings, explicit "%" strings
 *     including "0.5%" -> 1% NOT 50%) preserving diagnosis safeguard & variety threshold.
 *  5. Fertilizer FYM total unit stripping across multiple farm sizes & basis units.
 *  6. MultiPhotoUploader accept="image/jpeg,image/png,image/webp" & capture="environment".
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  sanitizeLimit,
  createPlantIntelHistoryHandlers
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

console.log('\n=== PR #20 Final Comprehensive Behavioral Tests ===\n');

// 1. Strict sanitizeLimit edge cases
await run('1. sanitizeLimit strictly validates integers 1..100 across all malformed inputs', () => {
  assert.equal(sanitizeLimit(undefined), 25);
  assert.equal(sanitizeLimit(null), 25);
  assert.equal(sanitizeLimit(''), 25);
  assert.equal(sanitizeLimit('   '), 25);
  assert.equal(sanitizeLimit(0), 25);
  assert.equal(sanitizeLimit('0'), 25);
  assert.equal(sanitizeLimit(-5), 25);
  assert.equal(sanitizeLimit('-1'), 25);
  assert.equal(sanitizeLimit(12.9), 25);
  assert.equal(sanitizeLimit('12.5'), 25);
  assert.equal(sanitizeLimit('abc'), 25);
  assert.equal(sanitizeLimit('10abc'), 25);
  assert.equal(sanitizeLimit('10; DROP TABLE users'), 25);
  assert.equal(sanitizeLimit('1e2'), 25);
  assert.equal(sanitizeLimit(999), 100);
  assert.equal(sanitizeLimit('5000'), 100);
  assert.equal(sanitizeLimit(1), 1);
  assert.equal(sanitizeLimit('1'), 1);
  assert.equal(sanitizeLimit('25'), 25);
  assert.equal(sanitizeLimit('100'), 100);
});

// 2. Zero-global DI mocked MySQL tests for ALL 3 history controllers
await run('2. DI history handlers emit integer LIMIT, bind only [userId], reject unauth, preserve isolation', async () => {
  const calls = [];
  const handlers = createPlantIntelHistoryHandlers({
    isConnected: () => true,
    getPool: () => ({
      execute: async (sql, params) => {
        calls.push({ sql, params });
        if (sql.includes('plant_identification_history')) {
          return [[{
            id: 'pid_1', species_name: 'Jasmine', scientific_name: 'Jasminum sambac',
            matched_crop_slug: 'jasmine-gundumalli', variety_guess: null,
            species_confidence: 90, variety_confidence: null, alternatives_json: '[]',
            needs_more_photos: 0, follow_up_prompt: null, provider_used: 'Gemini',
            model_used: 'gemini-3.5-flash-lite', language: 'en', photos_json: '[]',
            created_at: '2026-12-31T10:00:00Z'
          }].filter(() => params[0] === 'farmer_A')];
        }
        if (sql.includes('plant_health_reports')) {
          return [[{
            id: 'phr_1', diagnosis_status: 'possible', matched_disease_name: 'Leaf Spot',
            severity: 'Moderate', observed_symptoms_json: '[]', immediate_actions_json: '[]',
            preventive_actions_json: '[]', treatment_options_json: '[]',
            monitoring_schedule_json: '[]', photos_json: '[]', language: 'en',
            created_at: '2026-12-31T10:00:00Z'
          }].filter(() => params[0] === 'farmer_B')];
        }
        if (sql.includes('fertilizer_calculations')) {
          return [[{
            id: 'fcl_1', user_id: 'farmer_C', result_json: '{"crop":{"commonNameEn":"Tuberose"}}',
            created_at: '2026-12-31T10:00:00Z'
          }].filter(() => params[0] === 'farmer_C')];
        }
        return [[]];
      }
    })
  });

  // Unauthenticated check
  for (const [fn, label] of [
    [handlers.listIdentifications, 'listIdentifications'],
    [handlers.listHealthReports, 'listHealthReports'],
    [handlers.listFertilizerHistory, 'listFertilizerHistory']
  ]) {
    const uRes = makeRes();
    await fn({ user: null, query: {} }, uRes);
    assert.equal(uRes.statusCode, 401, `${label} must return 401 without user`);
  }

  const cases = [
    { rawLimit: undefined, expected: 25 },
    { rawLimit: null, expected: 25 },
    { rawLimit: '', expected: 25 },
    { rawLimit: '1', expected: 1 },
    { rawLimit: '25', expected: 25 },
    { rawLimit: '100', expected: 100 },
    { rawLimit: '-10', expected: 25 },
    { rawLimit: '0', expected: 25 },
    { rawLimit: '15.7', expected: 25 },
    { rawLimit: '9999', expected: 100 },
    { rawLimit: 'abc', expected: 25 },
    { rawLimit: '10abc', expected: 25 },
    { rawLimit: '1e2', expected: 25 },
    { rawLimit: '42; DROP TABLE x', expected: 25 }
  ];

  for (const [fn, label, ownerId, otherId] of [
    [handlers.listIdentifications, 'listIdentifications', 'farmer_A', 'farmer_OTHER'],
    [handlers.listHealthReports, 'listHealthReports', 'farmer_B', 'farmer_OTHER'],
    [handlers.listFertilizerHistory, 'listFertilizerHistory', 'farmer_C', 'farmer_OTHER']
  ]) {
    for (const tc of cases) {
      calls.length = 0;
      const res = makeRes();
      await fn({ user: { id: ownerId }, query: { limit: tc.rawLimit } }, res);
      assert.equal(res.statusCode, 200, `${label} failed for limit=${tc.rawLimit}`);
      assert.equal(res.body.count, 1);
      const { sql, params } = calls[0];
      assert.equal(/LIMIT\s+\?/i.test(sql), false, `${label} must NOT bind LIMIT ?`);
      assert.match(sql, new RegExp(`LIMIT\\s+${tc.expected}\\b`), `${label} expected LIMIT ${tc.expected}`);
      assert.match(sql, /user_id\s*=\s*\?/i);
      assert.deepEqual(params, [ownerId]);
      if (typeof tc.rawLimit === 'string' && tc.rawLimit.includes('DROP')) {
        assert.equal(sql.includes('DROP'), false);
      }
    }
    // Cross-user isolation check
    const otherRes = makeRes();
    await fn({ user: { id: otherId }, query: { limit: '25' } }, otherRes);
    assert.equal(otherRes.statusCode, 200);
    assert.equal(otherRes.body.count, 0, `${label} must isolate records by user_id`);
  }

  // Confirm no mutable test-override global remains exported
  const ctrlSrc = fs.readFileSync(path.resolve(process.cwd(), 'controllers/plantIntelController.js'), 'utf8');
  assert.equal(ctrlSrc.includes('setPlantIntelMysqlOverrideForTest'), false, 'Mutable test global should be removed');
});

// 3. Real behavioral TTS controller tests (A–F)
await run('3. TTS controller passes A–F (success, 503 breaker, transient error, unsupported, dedup, dispose lifecycle)', async () => {
  let audioPlayed = 0;
  let audioPaused = 0;
  let browserSpoken = 0;
  let browserCancelled = 0;
  const fakeSynth = {
    cancel: () => { browserCancelled++; },
    speak: (utt) => { browserSpoken++; utt._captured = true; }
  };

  // A. Backend success
  const okCtrl = createTtsController({
    fetchTts: async () => ({ success: true, audioBase64: 'AAA=', mimeType: 'audio/mp3', status: 200 }),
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: (text) => ({ text, lang: '', rate: 1, voice: null }),
    createAudio: (src) => ({ src, pause() { audioPaused++; }, play: async () => { audioPlayed++; } })
  });
  assert.equal((await okCtrl.speak({ text: 'Water jasmine.', key: 'm1' })).used, 'backend');
  assert.equal(audioPlayed, 1);
  assert.equal(browserSpoken, 0);
  // E. Toggle stop on same key
  assert.equal((await okCtrl.speak({ text: 'Water jasmine.', key: 'm1' })).used, 'stopped');
  assert.equal(audioPaused, 1);

  // B. HTTP 503 circuit-breaker
  let backendCalls = 0;
  const notices = [];
  browserSpoken = 0;
  browserCancelled = 0;
  const fail503 = createTtsController({
    fetchTts: async () => { backendCalls++; return { success: false, status: 503 }; },
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: (text) => ({ text, lang: '', rate: 1, voice: null }),
    onNotice: (m) => notices.push(m)
  });
  assert.equal((await fail503.speak({ text: 'First', key: 'k1' })).used, 'browser');
  assert.equal(fail503.getState().backendUnavailable, true);
  assert.ok(notices.some(n => n.toLowerCase().includes('browser speech')));
  assert.equal((await fail503.speak({ text: 'Second', targetLang: 'ta', bcp47: 'ta-IN', key: 'k2' })).used, 'browser');
  assert.equal(backendCalls, 1, 'HTTP 503 must skip backend on subsequent clicks');
  assert.equal(browserSpoken, 2);
  assert.ok(browserCancelled >= 2);

  // C. Transient error does NOT latch 503
  let trCalls = 0;
  const trCtrl = createTtsController({
    fetchTts: async () => {
      trCalls++;
      if (trCalls === 1) throw new Error('hiccup');
      return { success: true, audioBase64: 'BBB=', mimeType: 'audio/mp3', status: 200 };
    },
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: (text) => ({ text, lang: '', rate: 1, voice: null }),
    createAudio: (src) => ({ src, pause() {}, play: async () => {} })
  });
  assert.equal((await trCtrl.speak({ text: 'Try 1', key: 't1' })).used, 'browser');
  assert.equal(trCtrl.getState().backendUnavailable, false);
  assert.equal((await trCtrl.speak({ text: 'Try 2', key: 't2' })).used, 'backend');

  // D. Unsupported browser (missing speechSynthesis AND missing SpeechSynthesisUtterance)
  const uNotices = [];
  const noSynth = createTtsController({
    fetchTts: async () => ({ success: false, status: 503 }),
    getSpeechSynthesis: () => null,
    onNotice: (m) => uNotices.push(m)
  });
  assert.equal((await noSynth.speak({ text: 'Hi', key: 'u1' })).used, 'unsupported');
  assert.ok(uNotices.some(n => n.toLowerCase().includes('not supported')));

  const noUtt = createTtsController({
    fetchTts: async () => ({ success: false, status: 503 }),
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: () => null,
    onNotice: (m) => uNotices.push(m)
  });
  assert.equal((await noUtt.speak({ text: 'Hi', key: 'u2' })).used, 'unsupported');

  // F. Lifecycle dispose() cancels in-flight fetch and prevents stale state/notice callbacks
  let resolveFetch;
  let stateCallsAfterDispose = 0;
  let isDisposed = false;
  const lifeCtrl = createTtsController({
    fetchTts: () => new Promise(r => { resolveFetch = r; }),
    getSpeechSynthesis: () => fakeSynth,
    createUtterance: (text) => ({ text, lang: '', rate: 1, voice: null }),
    onStateChange: () => { if (isDisposed) stateCallsAfterDispose++; },
    onNotice: () => { if (isDisposed) stateCallsAfterDispose++; }
  });
  const pending = lifeCtrl.speak({ text: 'In flight', key: 'd1' });
  isDisposed = true;
  lifeCtrl.dispose();
  resolveFetch({ success: true, audioBase64: 'ZZZ=', mimeType: 'audio/mp3', status: 200 });
  const pendingOutcome = await pending;
  assert.equal(pendingOutcome.used, 'cancelled');
  assert.equal(stateCallsAfterDispose, 0, 'Must never emit stale callbacks after dispose()');
});

// 4. Complete confidence normalization including explicit "%" strings
await run('4. Confidence normalization handles decimals, percentages, explicit "%" (incl. "0.5%"), bounds & safeguards', () => {
  for (const fn of [normDiagConf, normIdConf]) {
    assert.equal(fn(0), 0);
    assert.equal(fn('0'), 0);
    assert.equal(fn(0.001), 0);
    assert.equal(fn(0.01), 1);
    assert.equal(fn(0.5), 50);
    assert.equal(fn(0.65), 65);
    assert.equal(fn(0.85), 85);
    assert.equal(fn(0.9), 90);
    assert.equal(fn('0.88'), 88);
    assert.equal(fn(1), 100);
    assert.equal(fn(1.5), 2);
    assert.equal(fn(25), 25);
    assert.equal(fn(50), 50);
    assert.equal(fn(65), 65);
    assert.equal(fn(72), 72);
    assert.equal(fn(85), 85);
    assert.equal(fn(95), 95);
    assert.equal(fn(100), 100);
    assert.equal(fn(120), 100);
    assert.equal(fn(-5), 0);
    assert.equal(fn(NaN), 0);
    assert.equal(fn(null), 0);
    assert.equal(fn(undefined), 0);
    // Explicit percentage indicators MUST NOT be multiplied by 100!
    assert.equal(fn('0.5%'), 1, '"0.5%" must stay ~1%, never 50%');
    assert.equal(fn('72%'), 72);
    assert.equal(fn('120%'), 100);
    assert.equal(fn('-5%'), 0);
  }

  const diag = calibrateDiagnosisResult({
    possibleProblem: 'Possible Black Spot', issueType: 'fungal', severity: 'Moderate', confidence: 0.9
  });
  assert.equal(diag.confidence, 90);
  assert.equal(diag.isConfirmedDiagnosis, false);

  const below = calibrateIdentificationResult({
    flowerName: 'Jasmine', scientificName: 'Jasminum sambac',
    speciesConfidence: 0.9, varietyDistinguishable: true,
    varietyGuess: 'Madurai Malli', varietyConfidence: 0.64
  }, { catalogCrops: FLOWER_CROPS, catalogVarieties: [] });
  assert.equal(below.speciesConfidence, 90);
  assert.equal(below.varietyGuess, null);

  const at = calibrateIdentificationResult({
    flowerName: 'Jasmine', scientificName: 'Jasminum sambac',
    speciesConfidence: 0.9, varietyDistinguishable: true,
    varietyGuess: 'Madurai Malli', varietyConfidence: 0.65
  }, { catalogCrops: FLOWER_CROPS, catalogVarieties: [] });
  assert.equal(at.varietyGuess, 'Madurai Malli');
  assert.equal(at.varietyConfidence, 65);
});

// 5. Fertilizer unit correction across multiple farm sizes & basis units
await run('5. Fertilizer calculator strips per-unit suffix across 0.25 ac, 1 ac, 1 ha, 100 cents & per_plant', () => {
  const tuberose = FLOWER_CROPS.find(c => c.slug.includes('tuberose')) || FLOWER_CROPS[0];
  const src = AGRICULTURAL_SOURCES[0];

  const qtr = calculateFertilizerPlan({
    areaValue: 0.25, areaUnit: 'acres', crop: tuberose,
    nutrientRecommendation: { basis_unit: 'per_hectare', n_kg: 200, p2o5_kg: 200, k2o_kg: 200, organic_manure_qty: 25, organic_manure_unit: 'tonnes/ha FYM' },
    source: src
  });
  assert.equal(qtr.organicManure.unit, 'tonnes FYM');
  assert.ok(Math.abs(qtr.organicManure.totalQty - 2.53) < 0.05);

  const oneAc = calculateFertilizerPlan({
    areaValue: 1, areaUnit: 'acres', crop: tuberose,
    nutrientRecommendation: { basis_unit: 'per_hectare', n_kg: 200, p2o5_kg: 200, k2o_kg: 200, organic_manure_qty: 25, organic_manure_unit: 'tonnes/ha FYM' },
    source: src
  });
  const hundredCents = calculateFertilizerPlan({
    areaValue: 100, areaUnit: 'cents', crop: tuberose,
    nutrientRecommendation: { basis_unit: 'per_hectare', n_kg: 200, p2o5_kg: 200, k2o_kg: 200, organic_manure_qty: 25, organic_manure_unit: 'tonnes/ha FYM' },
    source: src
  });
  assert.equal(oneAc.organicManure.totalQty, hundredCents.organicManure.totalQty);
  assert.equal(oneAc.organicManure.unit, 'tonnes FYM');

  const oneHa = calculateFertilizerPlan({
    areaValue: 1, areaUnit: 'hectares', crop: tuberose,
    nutrientRecommendation: { basis_unit: 'per_hectare', n_kg: 200, p2o5_kg: 200, k2o_kg: 200, organic_manure_qty: 25, organic_manure_unit: 'tonnes/ha FYM' },
    source: src
  });
  assert.equal(oneHa.organicManure.totalQty, 25);
  assert.equal(oneHa.organicManure.unit, 'tonnes FYM');

  const perPlant = calculateFertilizerPlan({
    areaValue: 1, areaUnit: 'acres', crop: tuberose, spacingRowCm: 100, spacingPlantCm: 100,
    nutrientRecommendation: { basis_unit: 'per_plant', n_kg: 0.05, p2o5_kg: 0.05, k2o_kg: 0.05, organic_manure_qty: 5, organic_manure_unit: 'kg/plant' },
    source: src
  });
  assert.equal(perPlant.organicManure.unit, 'kg');
  assert.equal(/\/(ha|acre|plant)/i.test(perPlant.organicManure.unit), false);
});

// 6. MultiPhotoUploader attributes
await run('6. MultiPhotoUploader enforces accept="image/jpeg,image/png,image/webp" and capture="environment"', () => {
  const src = fs.readFileSync(path.resolve(process.cwd(), '../../frontend/src/components/flower/MultiPhotoUploader.jsx'), 'utf8');
  const acceptMatches = src.match(/accept="image\/jpeg,image\/png,image\/webp"/g) || [];
  assert.equal(acceptMatches.length, 2);
  assert.match(src, /capture="environment"/);
  assert.match(src, /data-testid="plant-camera-input"/);
  assert.match(src, /data-testid="plant-gallery-input"/);
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
