/**
 * recoveryAndFarmsController.js
 * Phase 7: Farmer Flower Farms CRUD + Adaptive Plant Recovery Plans,
 * Task Checklists, Progress Logs & Follow-Up Photo Timeline.
 * Strictly scoped by req.user.id on every query/mutation (IDOR-proof).
 */

import crypto from 'crypto';
import { getDb, getDbStatus } from '../config/db.js';
import { getReminderDb } from '../models/Reminder.js';
import { validateAndNormalizePhotos } from '../services/plantIntel/plantIdService.js';
import { convertArea } from '../services/plantIntel/fertilizerCalculatorService.js';
import { hasLocalHealthReportOwnedBy } from './plantIntelController.js';

const isMysqlConnected = () => {
  const s = getDbStatus();
  return s.connected && s.mode === 'mysql' && Boolean(getDb());
};

const VALID_PLAN_STATUSES = new Set([
  'monitoring',
  'treatment_in_progress',
  'improving',
  'needs_attention',
  'recovered',
  'expert_consultation_required'
]);

const VALID_TRENDS = new Set(['better', 'same', 'worse']);
const VALID_ENTRY_TYPES = new Set(['treatment', 'observation', 'fertilizer', 'photo', 'question']);

const safeParse = (v) => {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'string') return v;
  try { return JSON.parse(v); } catch { return v; }
};

// Local in-memory stores for isolated non-MySQL testing
const localFarms = [];
const localPlans = [];
const localTasks = [];
const localProgress = [];

const buildAdaptiveBuckets = ({ diseaseName, issueType, immediateActions = [], preventiveActions = [], monitoringNotes = [] }) => {
  const isPest = issueType === 'pest';
  const isNutrient = issueType === 'nutrient_deficiency';
  const day1 = immediateActions.length > 0
    ? immediateActions.slice(0, 3)
    : [
        `Inspect affected plants carefully for ${diseaseName || 'reported symptoms'} and take a clear baseline photograph.`,
        isPest
          ? 'Isolate heavily infested shoots/buds by hand-picking and disposing away from the field.'
          : (isNutrient ? 'Check soil moisture and drainage; schedule a soil pH and nutrient test before adding fertilizers.' : 'Remove visibly damaged/fallen leaves away from the plot and avoid overhead watering.')
      ];
  const day2_3 = [
    'Re-inspect affected and neighboring plants for new lesions, insects, or wilting.',
    ...(isNutrient ? ['Verify irrigation uniformity and root-zone drainage.'] : ['Keep tools sanitized between plots and monitor morning humidity/leaf wetness.'])
  ];
  const day4_7 = [
    'Upload a follow-up photograph from the same angle to compare progression.',
    'Check whether symptoms are spreading to younger leaves/buds; do NOT repeat chemical sprays without checking the product label interval.',
    ...monitoringNotes.slice(0, 2)
  ];
  const day8_15 = [
    'Evaluate overall plant vigor and compare Day 1 vs. latest photographs.',
    ...(preventiveActions.length > 0 ? preventiveActions.slice(0, 2) : ['If symptoms persist or worsen, consult your local KVK / Horticulture Officer via AgriSaarthi Expert Chat.'])
  ];
  return { day1, day2_3, day4_7, day8_15 };
};

// ===================== MY FLOWER FARMS =====================

export const listFlowerFarms = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    if (isMysqlConnected()) {
      const [rows] = await getDb().execute(
        `SELECT f.*, fc.common_name_en AS crop_name, fc.slug AS crop_slug,
                fv.variety_name, s.name_en AS state_name, d.name_en AS district_name
         FROM farmer_flower_farms f
         LEFT JOIN flower_crops fc ON fc.id = f.flower_crop_id
         LEFT JOIN flower_varieties fv ON fv.id = f.variety_id
         LEFT JOIN states s ON s.id = f.state_id
         LEFT JOIN districts d ON d.id = f.district_id
         WHERE f.user_id = ?
         ORDER BY f.updated_at DESC`,
        [userId]
      );
      return res.status(200).json({ success: true, count: rows.length, data: rows });
    }
    const mine = localFarms.filter(f => f.user_id === userId);
    return res.status(200).json({ success: true, count: mine.length, data: mine });
  } catch (error) {
    console.error('listFlowerFarms error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load flower farms.' });
  }
};

export const createFlowerFarm = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const {
      farmName, stateId = null, districtId = null, talukId = null, villageId = null,
      flowerCropId = null, varietyId = null, areaValue, areaUnit = 'acres',
      soilType = null, soilPh = null, irrigationType = null, plantingDate = null, notes = null
    } = req.body || {};

    if (!farmName || typeof farmName !== 'string' || !farmName.trim()) {
      return res.status(400).json({ success: false, message: 'Farm name is required.' });
    }

    let area;
    try {
      area = convertArea(areaValue, areaUnit);
    } catch (e) {
      return res.status(400).json({ success: false, message: e.message });
    }

    const parsedPh = soilPh !== null && soilPh !== undefined && soilPh !== '' ? Number(soilPh) : null;
    if (parsedPh !== null && (!Number.isFinite(parsedPh) || parsedPh < 3 || parsedPh > 10)) {
      return res.status(400).json({ success: false, message: 'Soil pH must be between 3.0 and 10.0.' });
    }

    const id = 'ffm_' + crypto.randomBytes(8).toString('hex');
    const row = {
      id,
      user_id: userId,
      farm_name: farmName.trim().slice(0, 160),
      state_id: stateId || null,
      district_id: districtId || null,
      taluk_id: talukId || null,
      village_id: villageId || null,
      flower_crop_id: flowerCropId || null,
      variety_id: varietyId || null,
      area_value: area.inputValue,
      area_unit: area.inputUnit,
      area_acres_normalized: area.acres,
      soil_type: soilType || null,
      soil_ph: parsedPh,
      irrigation_type: irrigationType || null,
      planting_date: plantingDate || null,
      notes: notes ? String(notes).slice(0, 1000) : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    if (isMysqlConnected()) {
      await getDb().execute(
        `INSERT INTO farmer_flower_farms (
          id, user_id, farm_name, state_id, district_id, taluk_id, village_id,
          flower_crop_id, variety_id, area_value, area_unit, area_acres_normalized,
          soil_type, soil_ph, irrigation_type, planting_date, notes
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id, row.user_id, row.farm_name, row.state_id, row.district_id, row.taluk_id, row.village_id,
          row.flower_crop_id, row.variety_id, row.area_value, row.area_unit, row.area_acres_normalized,
          row.soil_type, row.soil_ph, row.irrigation_type, row.planting_date, row.notes
        ]
      );
    } else {
      localFarms.unshift(row);
    }

    return res.status(201).json({ success: true, data: row });
  } catch (error) {
    console.error('createFlowerFarm error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to save flower farm.' });
  }
};

export const deleteFlowerFarm = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    if (isMysqlConnected()) {
      const [result] = await getDb().execute('DELETE FROM farmer_flower_farms WHERE id = ? AND user_id = ?', [id, userId]);
      if ((result?.affectedRows || 0) === 0) return res.status(404).json({ success: false, message: 'Farm not found.' });
      return res.status(200).json({ success: true, message: 'Farm deleted.' });
    }
    const idx = localFarms.findIndex(f => f.id === id && f.user_id === userId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Farm not found.' });
    localFarms.splice(idx, 1);
    return res.status(200).json({ success: true, message: 'Farm deleted.' });
  } catch (error) {
    console.error('deleteFlowerFarm error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete farm.' });
  }
};

// ===================== RECOVERY PLANS & PROGRESS =====================

export const createRecoveryPlan = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const {
      farmId = null,
      healthReportId = null,
      flowerCropId = null,
      diseaseName,
      issueType = 'fungal',
      immediateActions = [],
      preventiveActions = [],
      monitoringNotes = [],
      createReminders = false
    } = req.body || {};

    if (!diseaseName || typeof diseaseName !== 'string' || !diseaseName.trim()) {
      return res.status(400).json({ success: false, message: 'Disease or issue name is required to start a recovery plan.' });
    }

    if (farmId) {
      const ownsFarm = isMysqlConnected()
        ? (await getDb().execute('SELECT id FROM farmer_flower_farms WHERE id = ? AND user_id = ? LIMIT 1', [String(farmId), userId]))[0].length > 0
        : localFarms.some(f => f.id === String(farmId) && f.user_id === userId);
      if (!ownsFarm) {
        return res.status(404).json({ success: false, message: 'Referenced farm plot was not found.' });
      }
    }
    if (healthReportId) {
      const ownsReport = isMysqlConnected()
        ? (await getDb().execute('SELECT id FROM plant_health_reports WHERE id = ? AND user_id = ? LIMIT 1', [String(healthReportId), userId]))[0].length > 0
        : hasLocalHealthReportOwnedBy(healthReportId, userId);
      if (!ownsReport) {
        return res.status(404).json({ success: false, message: 'Referenced plant health report was not found.' });
      }
    }

    const planId = 'rcp_' + crypto.randomBytes(8).toString('hex');
    const buckets = buildAdaptiveBuckets({
      diseaseName: diseaseName.trim(),
      issueType,
      immediateActions,
      preventiveActions,
      monitoringNotes
    });

    const safetyReminders = [
      'Check registered product label intervals before any repeat application.',
      'Wear gloves and mask during any spray activity; avoid spraying when pollinators are active.',
      'Do not mark recovered solely on an AI prediction — verify new healthy growth visually.'
    ];

    const planRow = {
      id: planId,
      user_id: userId,
      farm_id: farmId || null,
      health_report_id: healthReportId || null,
      flower_crop_id: flowerCropId || null,
      disease_name: diseaseName.trim().slice(0, 180),
      status: 'monitoring',
      day1_actions_json: buckets.day1,
      day2_3_actions_json: buckets.day2_3,
      day4_7_actions_json: buckets.day4_7,
      day8_15_actions_json: buckets.day8_15,
      safety_interval_reminders_json: safetyReminders,
      expert_alert_flag: issueType === 'viral' ? 1 : 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    const taskRows = [];
    let order = 1;
    for (const [bucket, items] of [['day1', buckets.day1], ['day2_3', buckets.day2_3], ['day4_7', buckets.day4_7], ['day8_15', buckets.day8_15]]) {
      for (const title of items) {
        taskRows.push({
          id: 'rkt_' + crypto.randomBytes(8).toString('hex'),
          recovery_plan_id: planId,
          user_id: userId,
          day_bucket: bucket,
          sort_order: order++,
          title: String(title).slice(0, 250),
          description: null,
          is_completed: 0,
          completed_at: null
        });
      }
    }

    if (isMysqlConnected()) {
      const pool = getDb();
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        await conn.execute(
          `INSERT INTO recovery_plans (
            id, user_id, farm_id, health_report_id, flower_crop_id, disease_name, status,
            day1_actions_json, day2_3_actions_json, day4_7_actions_json, day8_15_actions_json,
            safety_interval_reminders_json, expert_alert_flag
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            planRow.id, planRow.user_id, planRow.farm_id, planRow.health_report_id, planRow.flower_crop_id,
            planRow.disease_name, planRow.status, JSON.stringify(planRow.day1_actions_json),
            JSON.stringify(planRow.day2_3_actions_json), JSON.stringify(planRow.day4_7_actions_json),
            JSON.stringify(planRow.day8_15_actions_json), JSON.stringify(planRow.safety_interval_reminders_json),
            planRow.expert_alert_flag
          ]
        );
        for (const t of taskRows) {
          await conn.execute(
            `INSERT INTO recovery_tasks (id, recovery_plan_id, user_id, day_bucket, sort_order, title, description, is_completed)
             VALUES (?, ?, ?, ?, ?, ?, ?, 0)`,
            [t.id, t.recovery_plan_id, t.user_id, t.day_bucket, t.sort_order, t.title, t.description]
          );
        }
        await conn.commit();
      } catch (err) {
        try { await conn.rollback(); } catch {}
        throw err;
      } finally {
        conn.release();
      }
    } else {
      localPlans.unshift(planRow);
      localTasks.push(...taskRows);
    }

    // Optionally add follow-up monitoring reminder using existing reminders system
    if (createReminders) {
      try {
        const ReminderDb = getReminderDb();
        const followDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        await ReminderDb.create({
          user_id: userId,
          crop: diseaseName.trim().slice(0, 60),
          task: `Recovery check (Day 3): inspect plant & upload follow-up photo`,
          date: followDate,
          triggered: 0
        });
      } catch (remErr) {
        console.warn('Recovery reminder optional note:', remErr.message);
      }
    }

    return res.status(201).json({ success: true, data: { ...planRow, tasks: taskRows } });
  } catch (error) {
    console.error('createRecoveryPlan error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to create recovery plan.' });
  }
};

export const listRecoveryPlans = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    if (isMysqlConnected()) {
      const pool = getDb();
      const [plans] = await pool.execute(
        'SELECT * FROM recovery_plans WHERE user_id = ? ORDER BY updated_at DESC',
        [userId]
      );
      const [tasks] = await pool.execute(
        'SELECT recovery_plan_id, is_completed FROM recovery_tasks WHERE user_id = ?',
        [userId]
      );
      const statsMap = new Map();
      for (const t of tasks) {
        const st = statsMap.get(t.recovery_plan_id) || { total: 0, done: 0 };
        st.total += 1;
        if (Number(t.is_completed) === 1) st.done += 1;
        statsMap.set(t.recovery_plan_id, st);
      }
      const data = plans.map(p => ({
        ...p,
        safety_interval_reminders_json: safeParse(p.safety_interval_reminders_json) || [],
        taskStats: statsMap.get(p.id) || { total: 0, done: 0 }
      }));
      return res.status(200).json({ success: true, count: data.length, data });
    }

    const mine = localPlans.filter(p => p.user_id === userId).map(p => {
      const tList = localTasks.filter(t => t.recovery_plan_id === p.id);
      return {
        ...p,
        taskStats: { total: tList.length, done: tList.filter(t => t.is_completed).length }
      };
    });
    return res.status(200).json({ success: true, count: mine.length, data: mine });
  } catch (error) {
    console.error('listRecoveryPlans error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load recovery plans.' });
  }
};

export const getRecoveryPlanById = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    if (isMysqlConnected()) {
      const pool = getDb();
      const [plans] = await pool.execute('SELECT * FROM recovery_plans WHERE id = ? AND user_id = ? LIMIT 1', [id, userId]);
      if (plans.length === 0) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
      const [tasks] = await pool.execute('SELECT * FROM recovery_tasks WHERE recovery_plan_id = ? AND user_id = ? ORDER BY sort_order ASC', [id, userId]);
      const [progress] = await pool.execute('SELECT * FROM recovery_progress WHERE recovery_plan_id = ? AND user_id = ? ORDER BY check_day ASC, created_at ASC', [id, userId]);
      return res.status(200).json({
        success: true,
        data: {
          ...plans[0],
          safety_interval_reminders_json: safeParse(plans[0].safety_interval_reminders_json) || [],
          tasks,
          progress: progress.map(pr => ({ ...pr, fertilizer_used_json: safeParse(pr.fertilizer_used_json) }))
        }
      });
    }

    const plan = localPlans.find(p => p.id === id && p.user_id === userId);
    if (!plan) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
    return res.status(200).json({
      success: true,
      data: {
        ...plan,
        tasks: localTasks.filter(t => t.recovery_plan_id === id && t.user_id === userId),
        progress: localProgress.filter(pr => pr.recovery_plan_id === id && pr.user_id === userId)
      }
    });
  } catch (error) {
    console.error('getRecoveryPlanById error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load recovery plan.' });
  }
};

export const updateRecoveryPlan = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    const { status, expertAlertFlag } = req.body || {};

    if (status && !VALID_PLAN_STATUSES.has(status)) {
      return res.status(400).json({ success: false, message: `Invalid status "${status}".` });
    }

    if (isMysqlConnected()) {
      const sets = [];
      const params = [];
      if (status) { sets.push('status = ?'); params.push(status); }
      if (expertAlertFlag !== undefined) { sets.push('expert_alert_flag = ?'); params.push(expertAlertFlag ? 1 : 0); }
      if (sets.length === 0) return res.status(400).json({ success: false, message: 'No fields to update.' });
      params.push(id, userId);
      const [result] = await getDb().execute(`UPDATE recovery_plans SET ${sets.join(', ')}, updated_at = NOW() WHERE id = ? AND user_id = ?`, params);
      if ((result?.affectedRows || 0) === 0) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
      return res.status(200).json({ success: true, message: 'Recovery plan updated.' });
    }

    const plan = localPlans.find(p => p.id === id && p.user_id === userId);
    if (!plan) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
    if (status) plan.status = status;
    if (expertAlertFlag !== undefined) plan.expert_alert_flag = expertAlertFlag ? 1 : 0;
    plan.updated_at = new Date().toISOString();
    return res.status(200).json({ success: true, data: plan });
  } catch (error) {
    console.error('updateRecoveryPlan error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update recovery plan.' });
  }
};

export const toggleRecoveryTask = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const planId = String(req.params.id || '');
    const taskId = String(req.params.taskId || '');
    const completed = Boolean(req.body?.isCompleted);

    if (isMysqlConnected()) {
      const [result] = await getDb().execute(
        'UPDATE recovery_tasks SET is_completed = ?, completed_at = ? WHERE id = ? AND recovery_plan_id = ? AND user_id = ?',
        [completed ? 1 : 0, completed ? new Date() : null, taskId, planId, userId]
      );
      if ((result?.affectedRows || 0) === 0) return res.status(404).json({ success: false, message: 'Task not found.' });
      return res.status(200).json({ success: true, isCompleted: completed });
    }

    const t = localTasks.find(row => row.id === taskId && row.recovery_plan_id === planId && row.user_id === userId);
    if (!t) return res.status(404).json({ success: false, message: 'Task not found.' });
    t.is_completed = completed ? 1 : 0;
    t.completed_at = completed ? new Date().toISOString() : null;
    return res.status(200).json({ success: true, isCompleted: completed });
  } catch (error) {
    console.error('toggleRecoveryTask error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to update task.' });
  }
};

export const addRecoveryProgress = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const planId = String(req.params.id || '');
    const {
      checkDay = 1,
      entryType = 'observation',
      notes = '',
      treatmentApplied = '',
      fertilizerUsed = null,
      photo = null,
      symptomTrend = null
    } = req.body || {};

    const dayNum = Math.min(Math.max(parseInt(checkDay, 10) || 1, 1), 365);
    const safeType = VALID_ENTRY_TYPES.has(entryType) ? entryType : 'observation';
    const safeTrend = symptomTrend && VALID_TRENDS.has(symptomTrend) ? symptomTrend : null;

    let photoDataUrl = null;
    if (photo) {
      const check = validateAndNormalizePhotos([{ part: 'other', dataUrl: photo }]);
      if (!check.valid) return res.status(400).json({ success: false, message: check.error });
      photoDataUrl = check.photos[0].dataUrl;
    }

    const progId = 'rpr_' + crypto.randomBytes(8).toString('hex');
    const row = {
      id: progId,
      recovery_plan_id: planId,
      user_id: userId,
      check_day: dayNum,
      entry_type: safeType,
      notes: notes ? String(notes).slice(0, 1500) : null,
      treatment_applied: treatmentApplied ? String(treatmentApplied).slice(0, 500) : null,
      fertilizer_used_json: fertilizerUsed || null,
      photo_data_url: photoDataUrl,
      symptom_trend: safeTrend,
      created_at: new Date().toISOString()
    };

    if (isMysqlConnected()) {
      const pool = getDb();
      const [plans] = await pool.execute('SELECT id FROM recovery_plans WHERE id = ? AND user_id = ? LIMIT 1', [planId, userId]);
      if (plans.length === 0) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
      await pool.execute(
        `INSERT INTO recovery_progress (
          id, recovery_plan_id, user_id, check_day, entry_type, notes,
          treatment_applied, fertilizer_used_json, photo_data_url, symptom_trend
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id, row.recovery_plan_id, row.user_id, row.check_day, row.entry_type, row.notes,
          row.treatment_applied, row.fertilizer_used_json ? JSON.stringify(row.fertilizer_used_json) : null,
          row.photo_data_url, row.symptom_trend
        ]
      );
      if (safeTrend === 'worse') {
        await pool.execute('UPDATE recovery_plans SET status = ?, expert_alert_flag = 1, updated_at = NOW() WHERE id = ? AND user_id = ?', ['needs_attention', planId, userId]);
      } else {
        await pool.execute('UPDATE recovery_plans SET updated_at = NOW() WHERE id = ? AND user_id = ?', [planId, userId]);
      }
    } else {
      const plan = localPlans.find(p => p.id === planId && p.user_id === userId);
      if (!plan) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
      localProgress.push(row);
      if (safeTrend === 'worse') {
        plan.status = 'needs_attention';
        plan.expert_alert_flag = 1;
      }
      plan.updated_at = new Date().toISOString();
    }

    return res.status(201).json({ success: true, data: row });
  } catch (error) {
    console.error('addRecoveryProgress error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to log recovery progress.' });
  }
};

export const deleteRecoveryPlan = async (req, res) => {
  try {
    const userId = String(req.user?.id || '');
    const id = String(req.params.id || '');
    if (isMysqlConnected()) {
      const [result] = await getDb().execute('DELETE FROM recovery_plans WHERE id = ? AND user_id = ?', [id, userId]);
      if ((result?.affectedRows || 0) === 0) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
      return res.status(200).json({ success: true, message: 'Recovery plan deleted.' });
    }
    const idx = localPlans.findIndex(p => p.id === id && p.user_id === userId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Recovery plan not found.' });
    localPlans.splice(idx, 1);
    return res.status(200).json({ success: true, message: 'Recovery plan deleted.' });
  } catch (error) {
    console.error('deleteRecoveryPlan error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to delete recovery plan.' });
  }
};
