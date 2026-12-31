/**
 * plantIdService.js
 * Pluggable AI Flower & Plant Identification Service (Phase 4).
 *
 * Uses existing ProviderFactory (Gemini 3.5 Flash-Lite vision — free tier) with optional
 * fast Python Pillow/NumPy image-quality pre-check (3s timeout; gracefully skipped if sleeping).
 * Enforces strict scientific honesty:
 * - Validates MIME types (JPEG/PNG/WebP), count (1-4), and decoded size caps.
 * - Never claims variety-level identification unless visually distinguishable & >= 65% confidence.
 * - Marks low-confidence (< 70%) species results with needsMorePhotos=true and follow-up guidance.
 * - Cross-matches identified plants to verified Phase 2/3 flower_crops for Cultivation Guide links.
 */

import axios from 'axios';
import ProviderFactory from '../ai/ProviderFactory.js';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_PARTS = new Set(['flower', 'leaf', 'whole_plant', 'stem', 'root', 'bud', 'other']);
const ALLOWED_LANGUAGES = new Set(['en', 'ta', 'te', 'kn', 'ml', 'hi', 'tanglish']);
const MAX_PHOTOS = 4;
const MAX_DECODED_BYTES_PER_PHOTO = 4 * 1024 * 1024; // 4 MB decoded ceiling

export function validateAndNormalizePhotos(rawPhotos = []) {
  if (!Array.isArray(rawPhotos) || rawPhotos.length === 0) {
    return { valid: false, error: 'Please upload or capture at least 1 plant or flower photograph.' };
  }
  if (rawPhotos.length > MAX_PHOTOS) {
    return { valid: false, error: `Please upload at most ${MAX_PHOTOS} photographs per identification.` };
  }

  const normalized = [];
  for (let i = 0; i < rawPhotos.length; i++) {
    const item = rawPhotos[i];
    const dataUrl = typeof item === 'string' ? item : (item?.dataUrl || item?.image || '');
    const rawPart = typeof item === 'object' && item?.part ? String(item.part).toLowerCase().trim() : 'other';
    const part = ALLOWED_PARTS.has(rawPart) ? rawPart : 'other';

    if (!dataUrl || typeof dataUrl !== 'string') {
      return { valid: false, error: `Photo ${i + 1} is empty or invalid.` };
    }

    const match = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i);
    if (!match) {
      return { valid: false, error: `Photo ${i + 1} must be a valid base64 data URL (JPEG, PNG, or WebP).` };
    }

    const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    if (!ALLOWED_MIMES.has(mimeType)) {
      return { valid: false, error: `Photo ${i + 1} has unsupported format (${mimeType}). Use JPEG, PNG, or WebP.` };
    }

    const cleanBase64 = match[2].replace(/\s+/g, '');
    const approxBytes = Math.floor((cleanBase64.length * 3) / 4);
    if (approxBytes < 100) {
      return { valid: false, error: `Photo ${i + 1} appears too small or corrupted.` };
    }
    if (approxBytes > MAX_DECODED_BYTES_PER_PHOTO) {
      return { valid: false, error: `Photo ${i + 1} exceeds the 4 MB size limit after compression.` };
    }

    // Verify actual decoded file magic bytes (never trust data-URL MIME header alone)
    const headerBuf = Buffer.from(cleanBase64.slice(0, 24), 'base64');
    const isJpegMagic = headerBuf.length >= 3 && headerBuf[0] === 0xff && headerBuf[1] === 0xd8 && headerBuf[2] === 0xff;
    const isPngMagic = headerBuf.length >= 8 &&
      headerBuf[0] === 0x89 && headerBuf[1] === 0x50 && headerBuf[2] === 0x4e && headerBuf[3] === 0x47 &&
      headerBuf[4] === 0x0d && headerBuf[5] === 0x0a && headerBuf[6] === 0x1a && headerBuf[7] === 0x0a;
    const isWebpMagic = headerBuf.length >= 12 &&
      headerBuf.slice(0, 4).toString('ascii') === 'RIFF' &&
      headerBuf.slice(8, 12).toString('ascii') === 'WEBP';

    if (
      (mimeType === 'image/jpeg' && !isJpegMagic) ||
      (mimeType === 'image/png' && !isPngMagic) ||
      (mimeType === 'image/webp' && !isWebpMagic)
    ) {
      return { valid: false, error: `Photo ${i + 1} content does not match its declared ${mimeType} format.` };
    }

    normalized.push({
      part,
      mimeType,
      data: cleanBase64,
      dataUrl: `data:${mimeType};base64,${cleanBase64}`
    });
  }

  return { valid: true, photos: normalized };
}

export async function runPythonQualityCheck(dataUrl, { timeoutMs = 3000 } = {}) {
  const aiServiceUrl = (process.env.AI_SERVICE_URL || '').trim().replace(/\/+$/, '');
  if (!aiServiceUrl) return { checked: false, warnings: [] };
  try {
    const res = await axios.post(
      `${aiServiceUrl}/api/image-quality`,
      { image: dataUrl },
      { timeout: timeoutMs }
    );
    if (res.data && res.data.success) {
      return {
        checked: true,
        quality: res.data.quality || 'Good',
        warnings: Array.isArray(res.data.warnings) ? res.data.warnings : []
      };
    }
    return { checked: false, warnings: [] };
  } catch {
    // Graceful skip if Python AI free-tier container is sleeping or unreachable
    return { checked: false, warnings: [] };
  }
}

export function matchFlowerCropCatalog(rawResult, flowerCrops = [], flowerVarieties = []) {
  const sci = String(rawResult?.scientificName || '').toLowerCase().trim();
  const flowerName = String(rawResult?.flowerName || '').toLowerCase().trim();
  const plantName = String(rawResult?.plantName || '').toLowerCase().trim();

  let matchedCrop = null;
  if (sci && sci !== 'unknown') {
    matchedCrop = flowerCrops.find(c => {
      const cSci = String(c.scientific_name || '').toLowerCase().replace(/\s*spp\.?$/i, '').trim();
      return cSci && (sci.includes(cSci) || cSci.includes(sci));
    }) || null;
  }
  if (!matchedCrop && (flowerName || plantName)) {
    const haystack = `${flowerName} ${plantName}`;
    matchedCrop = flowerCrops.find(c => {
      const en = String(c.common_name_en || '').toLowerCase().split('(')[0].trim();
      const tang = String(c.name_tanglish || '').toLowerCase();
      return (en && en.length >= 3 && haystack.includes(en)) || (tang && tang.split('/').some(t => t.trim().length >= 4 && haystack.includes(t.trim())));
    }) || null;
  }

  let matchedVariety = null;
  if (matchedCrop && rawResult?.varietyGuess) {
    const vg = String(rawResult.varietyGuess).toLowerCase();
    matchedVariety = flowerVarieties.find(
      v => v.flower_crop_id === matchedCrop.id && v.variety_name.toLowerCase().includes(vg.split('(')[0].trim())
    ) || null;
  }

  return { matchedCrop, matchedVariety };
}

/**
 * Enforce strict scientific confidence rules server-side (never blindly trust raw LLM claims).
 */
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

export function calibrateIdentificationResult(raw, { qualityWarnings = [], language = 'en', catalogCrops = [], catalogVarieties = [] } = {}) {
  const speciesConfidence = normalizeConfidencePercent(raw?.speciesConfidence);
  const rawVarietyConfidence = normalizeConfidencePercent(raw?.varietyConfidence);
  const isPlant = raw?.isPlant !== false && String(raw?.imageQuality || '') !== 'NotAPlant';

  // Strict variety guardrail: only report variety if visually distinguishable AND >= 65%
  const varietyAllowed = Boolean(isPlant && raw?.varietyDistinguishable === true && raw?.varietyGuess && rawVarietyConfidence >= 65);
  const varietyGuess = varietyAllowed ? String(raw.varietyGuess).trim() : null;
  const varietyConfidence = varietyAllowed ? rawVarietyConfidence : null;

  // Low-confidence / poor-quality triggers additional photo prompt
  const needsMorePhotos = Boolean(
    !isPlant ||
    raw?.needsMorePhotos === true ||
    speciesConfidence < 70 ||
    qualityWarnings.length > 0
  );

  const defaultRequested = [
    'Clear daylight close-up of an open flower',
    'Clear photo of upper and lower leaf surfaces',
    'Photo of the whole plant showing growth habit'
  ];

  const requestedPhotos = needsMorePhotos
    ? (Array.isArray(raw?.requestedPhotos) && raw.requestedPhotos.length > 0 ? raw.requestedPhotos.slice(0, 4) : defaultRequested)
    : [];

  const { matchedCrop, matchedVariety } = isPlant
    ? matchFlowerCropCatalog({ ...raw, varietyGuess }, catalogCrops, catalogVarieties)
    : { matchedCrop: null, matchedVariety: null };

  const alternatives = Array.isArray(raw?.alternatives)
    ? raw.alternatives
        .filter(a => a && a.name)
        .slice(0, 3)
        .map(a => ({
          name: String(a.name).trim(),
          scientificName: a.scientificName ? String(a.scientificName).trim() : null,
          reason: a.reason ? String(a.reason).trim() : null
        }))
    : [];

  return {
    isPlant,
    imageQuality: raw?.imageQuality || (qualityWarnings.length > 0 ? 'Poor' : 'Good'),
    qualityWarnings,
    flowerName: isPlant ? (String(raw?.flowerName || raw?.plantName || 'Unknown').trim()) : 'Not a plant / unclear',
    plantName: isPlant ? (String(raw?.plantName || raw?.flowerName || 'Unknown').trim()) : 'Unknown',
    scientificName: isPlant ? (String(raw?.scientificName || 'Unknown').trim()) : 'Unknown',
    plantFamily: isPlant && raw?.plantFamily ? String(raw.plantFamily).trim() : null,
    plantCategory: isPlant ? (String(raw?.plantCategory || 'unknown').toLowerCase().trim()) : 'unknown',
    regionalNames: matchedCrop ? {
      ta: matchedCrop.name_ta || null,
      kn: matchedCrop.name_kn || null,
      te: matchedCrop.name_te || null,
      ml: matchedCrop.name_ml || null,
      hi: matchedCrop.name_hi || null,
      tanglish: matchedCrop.name_tanglish || null
    } : null,
    speciesConfidence,
    varietyDistinguishable: varietyAllowed,
    varietyGuess,
    varietyConfidence,
    varietyNote: varietyAllowed
      ? 'Possible variety based on visible features — verify against nursery source/planting material.'
      : 'Variety cannot be confirmed reliably from these photographs alone; showing species-level identification only.',
    alternatives,
    observedParts: Array.isArray(raw?.observedParts) ? raw.observedParts.slice(0, 6) : [],
    explanation: String(raw?.explanation || '').trim() || 'AI visual assessment completed. Please consult a local horticulture expert for confirmation.',
    needsMorePhotos,
    requestedPhotos,
    followUpPrompt: needsMorePhotos
      ? (String(raw?.followUpPrompt || '').trim() || 'Confidence is low. Please share a clearer daylight close-up of the flower and leaf for a better identification.')
      : null,
    matchedCrop: matchedCrop ? {
      id: matchedCrop.id,
      slug: matchedCrop.slug,
      commonNameEn: matchedCrop.common_name_en,
      scientificName: matchedCrop.scientific_name
    } : null,
    matchedVariety: matchedVariety ? {
      id: matchedVariety.id,
      name: matchedVariety.variety_name
    } : null,
    language,
    disclaimer: 'AI identification is probabilistic and not a certified botanical or laboratory determination. Verify before making large cultivation investments.'
  };
}

export async function identifyPlant({
  photos = [],
  language = 'en',
  notes = '',
  catalogCrops = [],
  catalogVarieties = [],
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

  // Optional fast Python Pillow/NumPy quality pre-check on primary photo (fails open)
  const qualityWarnings = [];
  const qCheck = await qualityCheckFn(validation.photos[0].dataUrl);
  if (qCheck?.warnings?.length) {
    qualityWarnings.push(...qCheck.warnings);
  }

  const provider = providerOverride || ProviderFactory.getProvider();
  if (!provider || !provider.isAvailable() || typeof provider.identifyPlantImages !== 'function') {
    const err = new Error('Plant identification AI service is temporarily unavailable. Please try again later.');
    err.status = 503;
    throw err;
  }

  const rawResult = await provider.identifyPlantImages(validation.photos, {
    language: safeLang,
    notes
  });

  const calibrated = calibrateIdentificationResult(rawResult, {
    qualityWarnings,
    language: safeLang,
    catalogCrops,
    catalogVarieties
  });

  return {
    ...calibrated,
    photosStored: validation.photos.map(p => ({ part: p.part, dataUrl: p.dataUrl })),
    providerUsed: rawResult?.diagnostics?.provider || provider.name || 'Gemini',
    modelUsed: rawResult?.diagnostics?.model || (provider.getModel ? provider.getModel() : 'gemini-3.5-flash-lite')
  };
}
