/**
 * plantIntelController.js
 * Protected Farmer APIs for AI Flower & Plant Identification and History (Phase 4).
 * Strictly enforces req.user.id scoping (prevents IDOR across farmer accounts).
 */

import crypto from 'crypto';
import { getDb, getDbStatus } from '../config/db.js';
import {
  AGRICULTURAL_SOURCES,
  FLOWER_CROPS,
  FLOWER_VARIETIES,
  CROP_NUTRIENT_RECOMMENDATIONS,
  PLANT_DISEASE_CATALOG,
  DISEASE_TREATMENTS
} from '../data/flowerCatalog.js';
import { identifyPlant } from '../services/plantIntel/plantIdService.js';
import { diagnosePlantHealth } from '../services/plantIntel/diseaseDiagnosisService.js';
import { calculateFertilizerPlan } from '../services/plantIntel/fertilizerCalculatorService.js';

const isMysqlConnected = () => {
  const s = getDbStatus();
  return s.connected && s.mode === 'mysql' && Boolean(getDb());
};

// Isolated in-memory fallbacks strictly for non-MySQL local/test mode
const localIdentStore = [];
const localCorrectionsStore = [];
const localHealthStore = [];
const localCalcStore = [];

/**
 * Strict integer validator for SQL LIMIT clauses (1..max).
 * Rejects decimals, trailing non-digit characters, negatives, zero, and malformed values.
 */
export const sanitizeLimit = (raw, fallback = 25, max = 100) => {
  if (raw === undefined || raw === null || raw === '') return fallback;
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw) || raw < 1) return fallback;
    return Math.min(raw, max);
  }
  const s = String(raw).trim();
  if (!/^\d+$/.test(s)) return fallback;
  const n = Number(s);
  if (!Number.isSafeInteger(n) || n < 1) return fallback;
  return Math.min(n, max);
};

const safeParse = (v) => {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
};

async function verifyOwnedFarm(farmId, userId) {
  if (!farmId) return true;
  if (!isMysqlConnected()) return true; // local farms live in recoveryAndFarmsController
  const [rows] = await getDb().execute(
    'SELECT id FROM farmer_flower_farms WHERE id = ? AND user_id = ? LIMIT 1',
    [String(farmId), String(userId)]
  );
  return rows.length > 0;
}

async function verifyOwnedIdentification(identId, userId) {
  if (!identId) return true;
  if (isMysqlConnected()) {
    const [rows] = await getDb().execute(
      'SELECT id FROM plant_identification_history WHERE id = ? AND user_id = ? LIMIT 1',
      [String(identId), String(userId)]
    );
    return rows.length > 0;
  }
  return localIdentStore.some(r => r.id === String(identId) && r.user_id === String(userId));
}

export const hasLocalHealthReportOwnedBy = (healthReportId, userId) =>
  localHealthStore.some(r => r.id === String(healthReportId) && r.user_id === String(userId));

export const postIdentifyPlant = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const { photos, image, language = 'en', notes = '', farmId = null } = req.body || {};
    if (farmId && !(await verifyOwnedFarm(farmId, userId))) {
      return res.status(404).json({ success: false, message: 'Referenced farm plot was not found.' });
    }
    const photoList = Array.isArray(photos) && photos.length > 0
      ? photos
      : (image ? [{ part: 'flower', dataUrl: image }] : []);

    let catalogCrops = FLOWER_CROPS;
    let catalogVarieties = FLOWER_VARIETIES;
    if (isMysqlConnected()) {
      const pool = getDb();
      const [cRows] = await pool.execute('SELECT id, slug, common_name_en, scientific_name, name_tanglish FROM flower_crops');
      const [vRows] = await pool.execute('SELECT id, flower_crop_id, variety_name FROM flower_varieties');
      catalogCrops = cRows;
      catalogVarieties = vRows;
    }

    const identified = await identifyPlant({
      photos: photoList,
      language,
      notes,
      catalogCrops,
      catalogVarieties
    });

    const id = 'pid_' + crypto.randomBytes(10).toString('hex');
    const createdAt = new Date().toISOString();

    const record = {
      id,
      user_id: String(userId),
      farm_id: farmId ? String(farmId) : null,
      photos_json: identified.photosStored,
      provider_used: identified.providerUsed,
      model_used: identified.modelUsed,
      species_name: identified.flowerName,
      scientific_name: identified.scientificName,
      matched_crop_id: identified.matchedCrop?.id || null,
      variety_guess: identified.varietyGuess,
      species_confidence: identified.speciesConfidence,
      variety_confidence: identified.varietyConfidence,
      alternatives_json: identified.alternatives,
      needs_more_photos: identified.needsMorePhotos ? 1 : 0,
      follow_up_prompt: identified.followUpPrompt,
      language: identified.language,
      created_at: createdAt
    };

    if (isMysqlConnected()) {
      await getDb().execute(
        `INSERT INTO plant_identification_history (
          id, user_id, farm_id, photos_json, provider_used, model_used,
          species_name, scientific_name, matched_crop_id, variety_guess,
          species_confidence, variety_confidence, alternatives_json,
          needs_more_photos, follow_up_prompt, language
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id, record.user_id, record.farm_id, JSON.stringify(record.photos_json),
          record.provider_used, record.model_used, record.species_name, record.scientific_name,
          record.matched_crop_id, record.variety_guess, record.species_confidence, record.variety_confidence,
          JSON.stringify(record.alternatives_json), record.needs_more_photos, record.follow_up_prompt,
          record.language
        ]
      );
    } else {
      localIdentStore.unshift(record);
    }

    const { photosStored, ...publicData } = identified;
    return res.status(200).json({
      success: true,
      id,
      createdAt,
      data: {
        ...publicData,
        photoCount: photosStored.length
      }
    });
  } catch (error) {
    const status = error.status || (error.code === 'AI_RATE_LIMITED' ? 429 : error.code === 'AI_QUOTA_EXCEEDED' ? 429 : 500);
    console.error('postIdentifyPlant error:', error.message);
    return res.status(status).json({
      success: false,
      message: error.status ? error.message : 'Unable to identify the plant right now. Please try again shortly.'
    });
  }
};

/**
 * Dependency-injectable history controller factory (zero mutable test globals in production).
 * Tests pass { getPool, isConnected }; production handlers bind real MySQL pool.
 */
export function createPlantIntelHistoryHandlers({
  getPool = getDb,
  isConnected = isMysqlConnected
} = {}) {
  const listIdentificationsHandler = async (req, res) => {
    try {
      const userId = String(req.user?.id || '');
      if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });

      const limit = sanitizeLimit(req.query?.limit, 25, 100);

      if (isConnected()) {
        // Inline strictly validated integer LIMIT (mysql2/promise execute rejects bound LIMIT params on MySQL 8)
        const [rows] = await getPool().execute(
          `SELECT h.id, h.species_name, h.scientific_name, h.matched_crop_id, h.variety_guess,
                  h.species_confidence, h.variety_confidence, h.alternatives_json,
                  h.needs_more_photos, h.follow_up_prompt, h.provider_used, h.model_used,
                  h.language, h.photos_json, h.created_at, fc.slug AS matched_crop_slug
           FROM plant_identification_history h
           LEFT JOIN flower_crops fc ON fc.id = h.matched_crop_id
           WHERE h.user_id = ?
           ORDER BY h.created_at DESC
           LIMIT ${limit}`,
          [userId]
        );
        const formatted = rows.map(r => {
          const photos = safeParse(r.photos_json) || [];
          return {
            id: r.id,
            speciesName: r.species_name,
            scientificName: r.scientific_name,
            matchedCropSlug: r.matched_crop_slug || null,
            varietyGuess: r.variety_guess,
            speciesConfidence: r.species_confidence !== null ? Number(r.species_confidence) : null,
            varietyConfidence: r.variety_confidence !== null ? Number(r.variety_confidence) : null,
            alternatives: safeParse(r.alternatives_json) || [],
            needsMorePhotos: Boolean(r.needs_more_photos),
            followUpPrompt: r.follow_up_prompt,
            providerUsed: r.provider_used,
            modelUsed: r.model_used,
            language: r.language,
            thumbnail: photos[0]?.dataUrl || null,
            photoCount: photos.length,
            createdAt: r.created_at
          };
        });
        return res.status(200).json({ success: true, count: formatted.length, data: formatted });
      }

      const mine = localIdentStore
        .filter(r => r.user_id === userId)
        .slice(0, limit)
        .map(r => ({
          id: r.id,
          speciesName: r.species_name,
          scientificName: r.scientific_name,
          matchedCropSlug: FLOWER_CROPS.find(c => c.id === r.matched_crop_id)?.slug || null,
          varietyGuess: r.variety_guess,
          speciesConfidence: r.species_confidence,
          varietyConfidence: r.variety_confidence,
          alternatives: r.alternatives_json || [],
          needsMorePhotos: Boolean(r.needs_more_photos),
          followUpPrompt: r.follow_up_prompt,
          providerUsed: r.provider_used,
          modelUsed: r.model_used,
          language: r.language,
          thumbnail: r.photos_json?.[0]?.dataUrl || null,
          photoCount: (r.photos_json || []).length,
          createdAt: r.created_at
        }));
      return res.status(200).json({ success: true, count: mine.length, data: mine });
    } catch (error) {
      console.error('listIdentifications error:', error.message);
      return res.status(500).json({ success: false, message: 'Unable to load identification history.' });
    }
  };

  const listHealthReportsHandler = async (req, res) => {
    try {
      const userId = String(req.user?.id || '');
      if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });

      const limit = sanitizeLimit(req.query?.limit, 25, 100);
      if (isConnected()) {
        // Inline strictly validated integer LIMIT (mysql2/promise execute rejects bound LIMIT params on MySQL 8)
        const [rows] = await getPool().execute(
          `SELECT r.id, r.diagnosis_status, r.matched_disease_id, r.severity,
                  r.observed_symptoms_json, r.immediate_actions_json, r.preventive_actions_json,
                  r.treatment_options_json, r.monitoring_schedule_json, r.photos_json,
                  r.language, r.created_at, d.name_en AS matched_disease_name
           FROM plant_health_reports r
           LEFT JOIN plant_disease_catalog d ON d.id = r.matched_disease_id
           WHERE r.user_id = ?
           ORDER BY r.created_at DESC
           LIMIT ${limit}`,
          [userId]
        );
        const data = rows.map(r => {
          const photos = safeParse(r.photos_json) || [];
          return {
            id: r.id,
            diagnosisStatus: r.diagnosis_status,
            matchedDiseaseName: r.matched_disease_name || null,
            severity: r.severity,
            observedSymptoms: safeParse(r.observed_symptoms_json) || [],
            immediateActions: safeParse(r.immediate_actions_json) || [],
            preventiveActions: safeParse(r.preventive_actions_json) || [],
            treatmentOptions: safeParse(r.treatment_options_json) || [],
            monitoringNotes: safeParse(r.monitoring_schedule_json) || [],
            thumbnail: photos[0]?.dataUrl || null,
            photoCount: photos.length,
            language: r.language,
            createdAt: r.created_at
          };
        });
        return res.status(200).json({ success: true, count: data.length, data });
      }
      const mine = localHealthStore.filter(r => r.user_id === userId).slice(0, limit).map(r => ({
        id: r.id,
        diagnosisStatus: r.diagnosis_status,
        possibleProblem: r.possible_problem,
        severity: r.severity,
        observedSymptoms: r.observed_symptoms_json || [],
        immediateActions: r.immediate_actions_json || [],
        preventiveActions: r.preventive_actions_json || [],
        treatmentOptions: r.treatment_options_json || [],
        monitoringNotes: r.monitoring_schedule_json || [],
        thumbnail: r.photos_json?.[0]?.dataUrl || null,
        photoCount: (r.photos_json || []).length,
        language: r.language,
        createdAt: r.created_at
      }));
      return res.status(200).json({ success: true, count: mine.length, data: mine });
    } catch (error) {
      console.error('listHealthReports error:', error.message);
      return res.status(500).json({ success: false, message: 'Unable to load health reports.' });
    }
  };

  const listFertilizerHistoryHandler = async (req, res) => {
    try {
      const userId = String(req.user?.id || '');
      if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });

      const limit = sanitizeLimit(req.query?.limit, 25, 100);
      if (isConnected()) {
        // Inline strictly validated integer LIMIT (mysql2/promise execute rejects bound LIMIT params on MySQL 8)
        const [rows] = await getPool().execute(
          `SELECT * FROM fertilizer_calculations WHERE user_id = ? ORDER BY created_at DESC LIMIT ${limit}`,
          [userId]
        );
        const data = rows.map(r => ({ ...r, result_json: safeParse(r.result_json) }));
        return res.status(200).json({ success: true, count: data.length, data });
      }
      const mine = localCalcStore.filter(r => r.user_id === userId).slice(0, limit);
      return res.status(200).json({ success: true, count: mine.length, data: mine });
    } catch (error) {
      console.error('listFertilizerHistory error:', error.message);
      return res.status(500).json({ success: false, message: 'Unable to load fertilizer calculation history.' });
    }
  };

  return {
    listIdentifications: listIdentificationsHandler,
    listHealthReports: listHealthReportsHandler,
    listFertilizerHistory: listFertilizerHistoryHandler
  };
}

const defaultHistoryHandlers = createPlantIntelHistoryHandlers();
export const listIdentifications = defaultHistoryHandlers.listIdentifications;
export const listHealthReports = defaultHistoryHandlers.listHealthReports;
export const listFertilizerHistory = defaultHistoryHandlers.listFertilizerHistory;

export const getIdentificationById = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });

    if (isMysqlConnected()) {
      const [rows] = await getDb().execute(
        `SELECT h.*, fc.slug AS matched_crop_slug
         FROM plant_identification_history h
         LEFT JOIN flower_crops fc ON fc.id = h.matched_crop_id
         WHERE h.id = ? AND h.user_id = ?
         LIMIT 1`,
        [id, userId]
      );
      if (rows.length === 0) {
        return res.status(404).json({ success: false, message: 'Identification report not found.' });
      }
      const r = rows[0];
      const [corrRows] = await getDb().execute(
        `SELECT id, corrected_flower_name, corrected_variety, notes, created_at
         FROM plant_identification_corrections
         WHERE identification_id = ? AND user_id = ?
         ORDER BY created_at DESC`,
        [id, userId]
      );
      return res.status(200).json({
        success: true,
        data: {
          id: r.id,
          speciesName: r.species_name,
          scientificName: r.scientific_name,
          matchedCropSlug: r.matched_crop_slug || null,
          varietyGuess: r.variety_guess,
          speciesConfidence: r.species_confidence !== null ? Number(r.species_confidence) : null,
          varietyConfidence: r.variety_confidence !== null ? Number(r.variety_confidence) : null,
          alternatives: safeParse(r.alternatives_json) || [],
          needsMorePhotos: Boolean(r.needs_more_photos),
          followUpPrompt: r.follow_up_prompt,
          photos: safeParse(r.photos_json) || [],
          corrections: corrRows,
          providerUsed: r.provider_used,
          modelUsed: r.model_used,
          language: r.language,
          createdAt: r.created_at
        }
      });
    }

    const r = localIdentStore.find(row => row.id === id && row.user_id === userId);
    if (!r) return res.status(404).json({ success: false, message: 'Identification report not found.' });
    const corrections = localCorrectionsStore.filter(c => c.identification_id === id && c.user_id === userId);
    return res.status(200).json({
      success: true,
      data: {
        id: r.id,
        speciesName: r.species_name,
        scientificName: r.scientific_name,
        matchedCropSlug: FLOWER_CROPS.find(c => c.id === r.matched_crop_id)?.slug || null,
        varietyGuess: r.variety_guess,
        speciesConfidence: r.species_confidence,
        varietyConfidence: r.variety_confidence,
        alternatives: r.alternatives_json || [],
        needsMorePhotos: Boolean(r.needs_more_photos),
        followUpPrompt: r.follow_up_prompt,
        photos: r.photos_json || [],
        corrections,
        providerUsed: r.provider_used,
        modelUsed: r.model_used,
        language: r.language,
        createdAt: r.created_at
      }
    });
  } catch (error) {
    console.error('getIdentificationById error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load identification report.' });
  }
};

export const deleteIdentification = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    if (!userId) return res.status(401).json({ success: false, message: 'Authentication required.' });

    if (isMysqlConnected()) {
      const [result] = await getDb().execute(
        'DELETE FROM plant_identification_history WHERE id = ? AND user_id = ?',
        [id, userId]
      );
      if ((result?.affectedRows || 0) === 0) {
        return res.status(404).json({ success: false, message: 'Identification report not found.' });
      }
      return res.status(200).json({ success: true, message: 'Identification report deleted.' });
    }

    const idx = localIdentStore.findIndex(row => row.id === id && row.user_id === userId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Identification report not found.' });
    localIdentStore.splice(idx, 1);
    return res.status(200).json({ success: true, message: 'Identification report deleted.' });
  } catch (error) {
    console.error('deleteIdentification error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete identification report.' });
  }
};

// ===================== PHASE 4: FARMER IDENTIFICATION CORRECTIONS =====================

export const correctIdentification = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    const { correctedFlowerName, correctedVariety = null, notes = null } = req.body || {};
    if (!correctedFlowerName || typeof correctedFlowerName !== 'string' || !correctedFlowerName.trim()) {
      return res.status(400).json({ success: false, message: 'Corrected flower/plant name is required.' });
    }

    const corrId = 'idc_' + crypto.randomBytes(8).toString('hex');
    const row = {
      id: corrId,
      identification_id: id,
      user_id: userId,
      corrected_flower_name: correctedFlowerName.trim().slice(0, 180),
      corrected_variety: correctedVariety ? String(correctedVariety).trim().slice(0, 150) : null,
      notes: notes ? String(notes).trim().slice(0, 1000) : null,
      created_at: new Date().toISOString()
    };

    if (isMysqlConnected()) {
      const pool = getDb();
      const [exists] = await pool.execute('SELECT id FROM plant_identification_history WHERE id = ? AND user_id = ? LIMIT 1', [id, userId]);
      if (exists.length === 0) return res.status(404).json({ success: false, message: 'Identification report not found.' });
      await pool.execute(
        `INSERT INTO plant_identification_corrections (id, identification_id, user_id, corrected_flower_name, corrected_variety, notes)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [row.id, row.identification_id, row.user_id, row.corrected_flower_name, row.corrected_variety, row.notes]
      );
    } else {
      const exists = localIdentStore.find(r => r.id === id && r.user_id === userId);
      if (!exists) return res.status(404).json({ success: false, message: 'Identification report not found.' });
      localCorrectionsStore.unshift(row);
    }

    return res.status(201).json({ success: true, data: row });
  } catch (error) {
    console.error('correctIdentification error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to save identification correction.' });
  }
};

// ===================== PHASE 5: DISEASE, PEST & DEFICIENCY DETECTION =====================

export const postDiagnosePlant = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const {
      photos, image, plantName = '', matchedCropId = null, identificationId = null,
      farmId = null, answers = {}, language = 'en'
    } = req.body || {};
    if (farmId && !(await verifyOwnedFarm(farmId, userId))) {
      return res.status(404).json({ success: false, message: 'Referenced farm plot was not found.' });
    }
    if (identificationId && !(await verifyOwnedIdentification(identificationId, userId))) {
      return res.status(404).json({ success: false, message: 'Referenced identification record was not found.' });
    }
    const photoList = Array.isArray(photos) && photos.length > 0
      ? photos
      : (image ? [{ part: 'leaf', dataUrl: image }] : []);

    let catalogDiseases = PLANT_DISEASE_CATALOG;
    let catalogTreatments = DISEASE_TREATMENTS;
    if (isMysqlConnected()) {
      const pool = getDb();
      const [dRows] = await pool.execute('SELECT * FROM plant_disease_catalog');
      const [tRows] = await pool.execute('SELECT * FROM disease_treatments');
      catalogDiseases = dRows;
      catalogTreatments = tRows;
    }

    const result = await diagnosePlantHealth({
      photos: photoList,
      plantName,
      matchedCropId,
      answers,
      language,
      catalogDiseases,
      catalogTreatments
    });

    const id = 'phr_' + crypto.randomBytes(10).toString('hex');
    const createdAt = new Date().toISOString();
    const record = {
      id,
      user_id: userId,
      farm_id: farmId || null,
      identification_id: identificationId || null,
      photos_json: result.photosStored,
      diagnosis_status: result.diagnosisStatus,
      matched_disease_id: result.matchedDisease?.id || null,
      observed_symptoms_json: result.observedSymptoms,
      likely_causes_json: result.likelyCauses,
      severity: result.severity,
      immediate_actions_json: result.immediateActions,
      preventive_actions_json: result.preventiveActions,
      treatment_options_json: result.treatmentOptions,
      follow_up_questions_json: result.followUpQuestions,
      farmer_answers_json: result.farmerAnswersProvided,
      monitoring_schedule_json: result.monitoringNotes,
      expert_query_id: null,
      language: result.language,
      possible_problem: result.possibleProblem,
      issue_type: result.issueType,
      confidence: result.confidence,
      created_at: createdAt
    };

    if (isMysqlConnected()) {
      await getDb().execute(
        `INSERT INTO plant_health_reports (
          id, user_id, farm_id, identification_id, photos_json, diagnosis_status, matched_disease_id,
          observed_symptoms_json, likely_causes_json, severity, immediate_actions_json,
          preventive_actions_json, treatment_options_json, follow_up_questions_json,
          farmer_answers_json, monitoring_schedule_json, language
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id, record.user_id, record.farm_id, record.identification_id,
          JSON.stringify(record.photos_json), record.diagnosis_status, record.matched_disease_id,
          JSON.stringify(record.observed_symptoms_json), JSON.stringify(record.likely_causes_json),
          record.severity, JSON.stringify(record.immediate_actions_json),
          JSON.stringify(record.preventive_actions_json), JSON.stringify(record.treatment_options_json),
          JSON.stringify(record.follow_up_questions_json), JSON.stringify(record.farmer_answers_json),
          JSON.stringify(record.monitoring_schedule_json), record.language
        ]
      );
    } else {
      localHealthStore.unshift(record);
    }

    const { photosStored, ...publicData } = result;
    return res.status(200).json({ success: true, id, createdAt, data: { ...publicData, photoCount: photosStored.length } });
  } catch (error) {
    const status = error.status || (error.code === 'AI_RATE_LIMITED' ? 429 : error.code === 'AI_QUOTA_EXCEEDED' ? 429 : 500);
    console.error('postDiagnosePlant error:', error.message);
    return res.status(status).json({
      success: false,
      message: error.status ? error.message : 'Unable to assess plant health right now. Please try again shortly.'
    });
  }
};

export const deleteHealthReport = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    if (isMysqlConnected()) {
      const [result] = await getDb().execute('DELETE FROM plant_health_reports WHERE id = ? AND user_id = ?', [id, userId]);
      if ((result?.affectedRows || 0) === 0) return res.status(404).json({ success: false, message: 'Health report not found.' });
      return res.status(200).json({ success: true, message: 'Health report deleted.' });
    }
    const idx = localHealthStore.findIndex(r => r.id === id && r.user_id === userId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Health report not found.' });
    localHealthStore.splice(idx, 1);
    return res.status(200).json({ success: true, message: 'Health report deleted.' });
  } catch (error) {
    console.error('deleteHealthReport error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete health report.' });
  }
};

// ===================== PHASE 6: FERTILIZER CALCULATOR =====================

export const postCalculateFertilizer = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const {
      flowerCropId, varietyId = null, farmId = null, areaValue, areaUnit = 'acres',
      spacingRowCm = null, spacingPlantCm = null, cropAgeStage = '',
      irrigationType = 'basin', soilType = '', soilPh = null,
      soilTestProvided = false, soilTestNotes = '', save = true
    } = req.body || {};

    if (!flowerCropId) return res.status(400).json({ success: false, message: 'Please select a flower crop.' });
    if (farmId && !(await verifyOwnedFarm(farmId, userId))) {
      return res.status(404).json({ success: false, message: 'Referenced farm plot was not found.' });
    }

    let crop = null;
    let variety = null;
    let nutrient = null;
    let source = null;

    if (isMysqlConnected()) {
      const pool = getDb();
      const [cRows] = await pool.execute('SELECT * FROM flower_crops WHERE id = ? LIMIT 1', [flowerCropId]);
      crop = cRows[0] || null;
      if (varietyId) {
        const [vRows] = await pool.execute('SELECT * FROM flower_varieties WHERE id = ? AND flower_crop_id = ? LIMIT 1', [varietyId, flowerCropId]);
        variety = vRows[0] || null;
      }
      if (crop) {
        const [nRows] = await pool.execute('SELECT * FROM crop_nutrient_recommendations WHERE flower_crop_id = ?', [crop.id]);
        nutrient = (variety && nRows.find(n => n.variety_id === variety.id)) || nRows.find(n => !n.variety_id) || nRows[0] || null;
        const srcId = nutrient?.source_id || variety?.source_id || crop.source_id;
        if (srcId) {
          const [sRows] = await pool.execute('SELECT * FROM agricultural_sources WHERE id = ? LIMIT 1', [srcId]);
          source = sRows[0] || null;
        }
      }
    } else {
      crop = FLOWER_CROPS.find(c => c.id === flowerCropId) || null;
      variety = varietyId ? (FLOWER_VARIETIES.find(v => v.id === varietyId && v.flower_crop_id === flowerCropId) || null) : null;
      if (crop) {
        nutrient = (variety && CROP_NUTRIENT_RECOMMENDATIONS.find(n => n.variety_id === variety.id))
          || CROP_NUTRIENT_RECOMMENDATIONS.find(n => n.flower_crop_id === crop.id && !n.variety_id)
          || CROP_NUTRIENT_RECOMMENDATIONS.find(n => n.flower_crop_id === crop.id)
          || null;
        const srcId = nutrient?.source_id || variety?.source_id || crop.source_id;
        source = srcId ? (AGRICULTURAL_SOURCES.find(s => s.id === srcId) || null) : null;
      }
    }

    if (!crop) return res.status(404).json({ success: false, message: 'Selected flower crop was not found.' });

    let result;
    try {
      result = calculateFertilizerPlan({
        areaValue, areaUnit, crop, variety, nutrientRecommendation: nutrient, source,
        spacingRowCm, spacingPlantCm, cropAgeStage, irrigationType, soilType, soilPh,
        soilTestProvided: Boolean(soilTestProvided), soilTestNotes
      });
    } catch (calcErr) {
      return res.status(400).json({ success: false, message: calcErr.message });
    }

    let savedId = null;
    if (save) {
      savedId = 'fcl_' + crypto.randomBytes(8).toString('hex');
      const rec = {
        id: savedId,
        user_id: userId,
        farm_id: farmId || null,
        flower_crop_id: crop.id,
        variety_id: variety?.id || null,
        input_area_value: result.area.inputValue,
        input_area_unit: result.area.inputUnit,
        normalized_acres: result.area.acres,
        normalized_hectares: result.area.hectares,
        spacing_row_cm: result.spacing?.rowCm || null,
        spacing_plant_cm: result.spacing?.plantCm || null,
        crop_age_stage: result.cropAgeStage,
        irrigation_type: result.irrigationType,
        soil_test_provided: result.soilTestProvided ? 1 : 0,
        result_json: result,
        created_at: new Date().toISOString()
      };
      if (isMysqlConnected()) {
        await getDb().execute(
          `INSERT INTO fertilizer_calculations (
            id, user_id, farm_id, flower_crop_id, variety_id, input_area_value, input_area_unit,
            normalized_acres, normalized_hectares, spacing_row_cm, spacing_plant_cm,
            crop_age_stage, irrigation_type, soil_test_provided, result_json
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            rec.id, rec.user_id, rec.farm_id, rec.flower_crop_id, rec.variety_id,
            rec.input_area_value, rec.input_area_unit, rec.normalized_acres, rec.normalized_hectares,
            rec.spacing_row_cm, rec.spacing_plant_cm, rec.crop_age_stage, rec.irrigation_type,
            rec.soil_test_provided, JSON.stringify(rec.result_json)
          ]
        );
      } else {
        localCalcStore.unshift(rec);
      }
    }

    return res.status(200).json({ success: true, id: savedId, data: result });
  } catch (error) {
    console.error('postCalculateFertilizer error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to compute fertilizer plan.' });
  }
};

export const deleteFertilizerHistory = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    if (isMysqlConnected()) {
      const [result] = await getDb().execute('DELETE FROM fertilizer_calculations WHERE id = ? AND user_id = ?', [id, userId]);
      if ((result?.affectedRows || 0) === 0) return res.status(404).json({ success: false, message: 'Calculation record not found.' });
      return res.status(200).json({ success: true, message: 'Calculation deleted.' });
    }
    const idx = localCalcStore.findIndex(r => r.id === id && r.user_id === userId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Calculation record not found.' });
    localCalcStore.splice(idx, 1);
    return res.status(200).json({ success: true, message: 'Calculation deleted.' });
  } catch (error) {
    console.error('deleteFertilizerHistory error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete calculation.' });
  }
};
