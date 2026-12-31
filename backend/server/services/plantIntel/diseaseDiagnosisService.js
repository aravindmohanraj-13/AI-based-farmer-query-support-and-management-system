/**
 * diseaseDiagnosisService.js
 * Phase 5: Grounded AI Plant Disease, Pest & Nutrient Deficiency Assessment Service.
 *
 * Strict Safety & Scientific Integrity Rules:
 * - Never presents visual AI assessment as a lab-confirmed diagnosis.
 * - Prioritizes cultural, sanitation, physical, biological, and IPM guidance.
 * - Never invents pesticide/fungicide chemical dosages or unsafe tank mixtures.
 * - Cross-matches verified `plant_disease_catalog`, `disease_symptoms`, and `disease_treatments`.
 */

import ProviderFactory from '../ai/ProviderFactory.js';
import { validateAndNormalizePhotos, runPythonQualityCheck } from './plantIdService.js';

const ALLOWED_LANGUAGES = new Set(['en', 'ta', 'te', 'kn', 'ml', 'hi', 'tanglish']);
const ALLOWED_ISSUE_TYPES = new Set([
  'fungal', 'bacterial', 'viral', 'pest', 'nutrient_deficiency',
  'water_stress', 'heat_stress', 'healthy', 'inconclusive'
]);

const DEFAULT_FOLLOW_UP_QUESTIONS = [
  'How long has this problem existed?',
  'Is the entire plant affected or only specific leaves/buds?',
  'Is the problem spreading to nearby plants?',
  'Is irrigation regular and is drainage adequate?',
  'When was fertilizer last applied?',
  'What is the approximate age of the plant?',
  'Has any spray or treatment already been applied?'
];

export function matchDiseaseCatalog(rawResult, diseases = [], treatments = [], matchedCropId = null) {
  const prob = String(rawResult?.possibleProblem || '').toLowerCase().trim();
  const symText = (Array.isArray(rawResult?.observedSymptoms) ? rawResult.observedSymptoms.join(' ') : '').toLowerCase();
  if (!prob || prob === 'healthy' || prob === 'healthy-looking') {
    return { matchedDisease: null, verifiedTreatments: [] };
  }

  let best = null;
  for (const d of diseases) {
    if (matchedCropId && d.flower_crop_id && d.flower_crop_id !== matchedCropId) continue;
    const dName = String(d.name_en || '').toLowerCase();
    const dSci = String(d.scientific_name || '').toLowerCase();
    const hit =
      (dName && (prob.includes(dName.split('(')[0].trim()) || dName.includes(prob))) ||
      (dSci && dSci !== 'null' && symText.includes(dSci));
    if (hit) {
      best = d;
      break;
    }
  }

  if (!best) return { matchedDisease: null, verifiedTreatments: [] };
  const matchedTrts = treatments.filter(t => t.disease_id === best.id);
  return { matchedDisease: best, verifiedTreatments: matchedTrts };
}

export function normalizeConfidencePercent(v) {
  if (v === undefined || v === null || v === '') return 0;
  // Respect explicit percentage indicator (e.g., "0.5%" stays 1%, NOT 50%)
  if (typeof v === 'string') {
    const trimmed = v.trim();
    if (trimmed.endsWith('%')) {
      const pctNum = Number(trimmed.slice(0, -1).trim());
      if (!Number.isFinite(pctNum) || pctNum <= 0) return 0;
      return Math.max(0, Math.min(100, Math.round(pctNum)));
    }
  }
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 0;
  // Normalize Gemini decimal confidence values (0 < n <= 1) into 0–100 percentages
  const pct = n <= 1 ? n * 100 : n;
  return Math.max(0, Math.min(100, Math.round(pct)));
}

export function calibrateDiagnosisResult(raw, { qualityWarnings = [], language = 'en', catalogDiseases = [], catalogTreatments = [], matchedCropId = null, farmerAnswers = {} } = {}) {
  const confidence = normalizeConfidencePercent(raw?.confidence);
  const rawType = String(raw?.issueType || 'inconclusive').toLowerCase().trim();
  const issueType = ALLOWED_ISSUE_TYPES.has(rawType) ? rawType : 'inconclusive';
  const severity = ['Low', 'Moderate', 'High', 'Uncertain'].includes(raw?.severity) ? raw.severity : 'Uncertain';
  const isUnclear = String(raw?.imageQuality || '') === 'Poor' || String(raw?.imageQuality || '') === 'Blurry' || String(raw?.imageQuality || '') === 'NotAPlant' || qualityWarnings.length > 0;

  // NEVER mark a visual AI result as "confirmed"
  let diagnosisStatus = 'possible';
  if (isUnclear || confidence < 50 || issueType === 'inconclusive') {
    diagnosisStatus = 'inconclusive';
  } else if (confidence < 70 || severity === 'High') {
    diagnosisStatus = 'needs_info';
  }

  const { matchedDisease, verifiedTreatments } = matchDiseaseCatalog(raw, catalogDiseases, catalogTreatments, matchedCropId);
  const isQuarantine = Boolean(matchedDisease?.is_quarantine_alert);
  if (isQuarantine) {
    diagnosisStatus = 'expert_referred';
  }

  const toList = (v) => (Array.isArray(v) ? v.map(x => String(x || '').trim()).filter(Boolean).slice(0, 8) : []);
  const treatmentOptions = Array.isArray(raw?.treatmentOptions)
    ? raw.treatmentOptions
        .filter(t => t && (t.summary || t.action_summary))
        .slice(0, 6)
        .map(t => ({
          type: String(t.type || 'ipm').toLowerCase(),
          summary: String(t.summary || t.action_summary).trim(),
          verifiedSource: false
        }))
    : [];

  // Prepend verified catalog treatments (strictly no invented chemical dosages)
  const combinedTreatments = [
    ...verifiedTreatments.map(t => ({
      type: t.treatment_type || 'cultural',
      summary: t.action_summary,
      safetyPrecautions: t.safety_precautions || null,
      labelIntervalNote: t.label_interval_note || null,
      waitingPeriodNote: t.waiting_period_note || null,
      verifiedSource: true
    })),
    ...treatmentOptions
  ];

  const hasFarmerAnswers = Object.values(farmerAnswers || {}).some(v => v !== undefined && v !== null && String(v).trim() !== '');
  const followUpQuestions = hasFarmerAnswers
    ? toList(raw?.followUpQuestions).slice(0, 4)
    : (toList(raw?.followUpQuestions).length > 0 ? toList(raw?.followUpQuestions) : DEFAULT_FOLLOW_UP_QUESTIONS.slice(0, 5));

  return {
    diagnosisStatus,
    isConfirmedDiagnosis: false, // Always false for visual AI predictions
    confirmedLabel: 'AI-generated possible assessment — requires expert/lab confirmation',
    plantName: String(raw?.plantName || 'Unknown').trim(),
    possibleProblem: String(raw?.possibleProblem || 'Inconclusive visual symptoms').trim(),
    issueType,
    confidence,
    severity,
    isQuarantineAlert: isQuarantine,
    matchedDisease: matchedDisease ? {
      id: matchedDisease.id,
      nameEn: matchedDisease.name_en,
      scientificName: matchedDisease.scientific_name,
      issueType: matchedDisease.issue_type,
      isQuarantineAlert: isQuarantine
    } : null,
    imageQuality: raw?.imageQuality || (qualityWarnings.length > 0 ? 'Poor' : 'Good'),
    qualityWarnings,
    observedSymptoms: toList(raw?.observedSymptoms),
    likelyCauses: toList(raw?.likelyCauses),
    immediateActions: toList(raw?.immediateActions),
    preventiveActions: toList(raw?.preventiveActions),
    treatmentOptions: combinedTreatments,
    monitoringNotes: toList(raw?.monitoringNotes),
    followUpQuestions,
    farmerAnswersProvided: farmerAnswers || {},
    needsExpertConfirmation: Boolean(raw?.needsExpertConfirmation !== false || isQuarantine || severity === 'High' || confidence < 70),
    safetyNotice: 'Prioritize cultural, sanitation, and IPM steps. Never mix chemicals unsafely or apply unregistered pesticides. Follow CIBRC product label rates, PPE, and waiting periods.',
    language
  };
}

export async function diagnosePlantHealth({
  photos = [],
  plantName = '',
  matchedCropId = null,
  answers = {},
  language = 'en',
  catalogDiseases = [],
  catalogTreatments = [],
  providerOverride = null,
  qualityCheckFn = runPythonQualityCheck
} = {}) {
  const safeLang = ALLOWED_LANGUAGES.has(language) ? language : 'en';
  const validation = validateAndNormalizePhotos(photos);
  if (!validation.valid) {
    const err = new Error(validation.error);
    err.status = 400;
    throw err;
  }

  const qualityWarnings = [];
  const qCheck = await qualityCheckFn(validation.photos[0].dataUrl);
  if (qCheck?.warnings?.length) qualityWarnings.push(...qCheck.warnings);

  const provider = providerOverride || ProviderFactory.getProvider();
  if (!provider || !provider.isAvailable() || typeof provider.diagnosePlantImages !== 'function') {
    const err = new Error('Plant health analysis AI service is temporarily unavailable. Please try again later.');
    err.status = 503;
    throw err;
  }

  const rawResult = await provider.diagnosePlantImages(validation.photos, {
    plantName,
    answers,
    language: safeLang
  });

  const calibrated = calibrateDiagnosisResult(rawResult, {
    qualityWarnings,
    language: safeLang,
    catalogDiseases,
    catalogTreatments,
    matchedCropId,
    farmerAnswers: answers
  });

  return {
    ...calibrated,
    photosStored: validation.photos.map(p => ({ part: p.part, dataUrl: p.dataUrl })),
    providerUsed: rawResult?.diagnostics?.provider || provider.name || 'Gemini',
    modelUsed: rawResult?.diagnostics?.model || (provider.getModel ? provider.getModel() : 'gemini-3.5-flash-lite')
  };
}
