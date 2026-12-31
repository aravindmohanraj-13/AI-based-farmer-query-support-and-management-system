/**
 * locationController.js
 * Normalized South Indian administrative hierarchy & search APIs.
 * Supports MySQL (production Aiven) and read-only catalog fallback when MySQL is unavailable.
 */

import { getDb, getDbStatus } from '../config/db.js';
import { SOUTH_INDIA_STATES, SOUTH_INDIA_DISTRICTS } from '../data/southIndiaLocations.js';
import { parseCsvText, importLgdCsvRows } from '../scripts/importLgdLocations.js';

const isMysqlConnected = () => {
  const s = getDbStatus();
  return s.connected && s.mode === 'mysql' && Boolean(getDb());
};

export const getStates = async (req, res) => {
  try {
    if (isMysqlConnected()) {
      const [rows] = await getDb().execute(
        'SELECT id, lgd_code, country_code, name_en, iso_code, entity_type, source_id FROM states WHERE active_flag = 1 ORDER BY name_en ASC'
      );
      return res.status(200).json({ success: true, count: rows.length, data: rows });
    }
    return res.status(200).json({ success: true, count: SOUTH_INDIA_STATES.length, data: SOUTH_INDIA_STATES });
  } catch (error) {
    console.error('getStates error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load states.' });
  }
};

export const getDistricts = async (req, res) => {
  try {
    const stateId = (req.query.stateId || '').trim();
    if (isMysqlConnected()) {
      const pool = getDb();
      const [rows] = stateId
        ? await pool.execute(
            'SELECT id, state_id, lgd_code, name_en, headquarters, agro_climatic_zone, source_id FROM districts WHERE active_flag = 1 AND state_id = ? ORDER BY name_en ASC',
            [stateId]
          )
        : await pool.execute(
            'SELECT id, state_id, lgd_code, name_en, headquarters, agro_climatic_zone, source_id FROM districts WHERE active_flag = 1 ORDER BY state_id ASC, name_en ASC'
          );
      return res.status(200).json({ success: true, count: rows.length, data: rows });
    }
    const filtered = stateId
      ? SOUTH_INDIA_DISTRICTS.filter(d => d.state_id === stateId)
      : SOUTH_INDIA_DISTRICTS;
    return res.status(200).json({ success: true, count: filtered.length, data: filtered });
  } catch (error) {
    console.error('getDistricts error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load districts.' });
  }
};

export const getTaluks = async (req, res) => {
  try {
    const districtId = (req.query.districtId || '').trim();
    if (!districtId) {
      return res.status(400).json({ success: false, message: 'districtId query parameter is required.' });
    }
    if (!isMysqlConnected()) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
        note: 'Taluks/Mandals require official LGD CSV import into MySQL.'
      });
    }
    const [rows] = await getDb().execute(
      'SELECT id, district_id, state_id, lgd_code, unit_type, name_en FROM taluks_mandals WHERE active_flag = 1 AND district_id = ? ORDER BY name_en ASC',
      [districtId]
    );
    return res.status(200).json({
      success: true,
      count: rows.length,
      data: rows,
      ...(rows.length === 0 ? { note: 'No official taluks/mandals are loaded for this district yet (for newly bifurcated AP districts, upload the latest LGD CSV via admin import). Location selection is optional.' } : {})
    });
  } catch (error) {
    console.error('getTaluks error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load taluks/mandals.' });
  }
};

const sanitizeLimit = (raw, fallback = 100, max = 500) => {
  const parsed = parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 1) return fallback;
  return Math.min(Math.floor(parsed), max);
};

export const getVillages = async (req, res) => {
  try {
    const talukId = (req.query.talukId || '').trim();
    const q = (req.query.q || '').trim();
    const limit = sanitizeLimit(req.query.limit, 100, 500);
    if (!talukId) {
      return res.status(400).json({ success: false, message: 'talukId query parameter is required.' });
    }
    if (!isMysqlConnected()) {
      return res.status(200).json({
        success: true,
        count: 0,
        data: [],
        note: 'Villages/Towns require official LGD CSV import into MySQL.'
      });
    }
    const pool = getDb();
    // Inline validated integer LIMIT (mysql2/promise prepared statements reject bound limit params on MySQL 8)
    const [rows] = q
      ? await pool.execute(
          `SELECT id, taluk_id, district_id, state_id, lgd_code, locality_type, name_en, pin_code FROM villages WHERE active_flag = 1 AND taluk_id = ? AND name_en LIKE ? ORDER BY name_en ASC LIMIT ${limit}`,
          [talukId, `%${q}%`]
        )
      : await pool.execute(
          `SELECT id, taluk_id, district_id, state_id, lgd_code, locality_type, name_en, pin_code FROM villages WHERE active_flag = 1 AND taluk_id = ? ORDER BY name_en ASC LIMIT ${limit}`,
          [talukId]
        );
    return res.status(200).json({ success: true, count: rows.length, data: rows });
  } catch (error) {
    console.error('getVillages error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load villages.' });
  }
};

export const searchLocations = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const pin = (req.query.pin || '').trim();
    if (!q && !pin) {
      return res.status(400).json({ success: false, message: 'Provide q (name) or pin (6-digit PIN code).' });
    }
    if (pin && !/^\d{6}$/.test(pin)) {
      return res.status(400).json({ success: false, message: 'PIN code must be exactly 6 digits.' });
    }

    if (!isMysqlConnected()) {
      const lower = q.toLowerCase();
      const states = q
        ? SOUTH_INDIA_STATES.filter(s => s.name_en.toLowerCase().includes(lower)).slice(0, 10)
        : [];
      const districts = q
        ? SOUTH_INDIA_DISTRICTS.filter(d => d.name_en.toLowerCase().includes(lower)).slice(0, 25)
        : [];
      return res.status(200).json({
        success: true,
        data: { states, districts, taluks: [], villages: [] },
        note: 'Taluk/Village/PIN search requires official LGD CSV import into MySQL.'
      });
    }

    const pool = getDb();
    let states = [];
    let districts = [];
    let taluks = [];
    let villages = [];

    if (pin) {
      const [vRows] = await pool.execute(
        `SELECT v.id, v.name_en, v.locality_type, v.pin_code, v.taluk_id, t.name_en AS taluk_name,
                v.district_id, d.name_en AS district_name, v.state_id, s.name_en AS state_name
         FROM villages v
         JOIN taluks_mandals t ON t.id = v.taluk_id
         JOIN districts d ON d.id = v.district_id
         JOIN states s ON s.id = v.state_id
         WHERE v.active_flag = 1 AND v.pin_code = ?
         LIMIT 50`,
        [pin]
      );
      villages = vRows;
    } else {
      const like = `%${q}%`;
      const [sRows] = await pool.execute(
        `SELECT id, lgd_code, name_en, entity_type FROM states WHERE active_flag = 1 AND name_en LIKE ? LIMIT 15`,
        [like]
      );
      const [dRows] = await pool.execute(
        `SELECT d.id, d.name_en, d.state_id, s.name_en AS state_name, d.headquarters
         FROM districts d JOIN states s ON s.id = d.state_id
         WHERE d.active_flag = 1 AND d.name_en LIKE ? LIMIT 25`,
        [like]
      );
      const [tRows] = await pool.execute(
        `SELECT t.id, t.name_en, t.unit_type, t.district_id, d.name_en AS district_name, t.state_id, s.name_en AS state_name
         FROM taluks_mandals t
         JOIN districts d ON d.id = t.district_id
         JOIN states s ON s.id = t.state_id
         WHERE t.active_flag = 1 AND t.name_en LIKE ? LIMIT 25`,
        [like]
      );
      const [vRows] = await pool.execute(
        `SELECT v.id, v.name_en, v.locality_type, v.pin_code, v.taluk_id, t.name_en AS taluk_name,
                v.district_id, d.name_en AS district_name, v.state_id, s.name_en AS state_name
         FROM villages v
         JOIN taluks_mandals t ON t.id = v.taluk_id
         JOIN districts d ON d.id = v.district_id
         JOIN states s ON s.id = v.state_id
         WHERE v.active_flag = 1 AND v.name_en LIKE ? LIMIT 40`,
        [like]
      );
      states = sRows;
      districts = dRows;
      taluks = tRows;
      villages = vRows;
    }

    return res.status(200).json({ success: true, data: { states, districts, taluks, villages } });
  } catch (error) {
    console.error('searchLocations error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to search locations.' });
  }
};

/**
 * Admin endpoint: dry-run validate or commit an official LGD CSV upload.
 * Body: { type: 'districts'|'taluks'|'villages', csvText: '...', dryRun: true|false }
 */
export const adminImportLgdLocations = async (req, res) => {
  try {
    const { type = 'villages', csvText = '', dryRun = true, allowAllStates = false } = req.body || {};
    if (!csvText || typeof csvText !== 'string') {
      return res.status(400).json({ success: false, message: 'csvText is required.' });
    }
    const rows = parseCsvText(csvText, { type });
    if (rows.length === 0) {
      return res.status(400).json({ success: false, message: 'CSV contains no data rows.' });
    }
    const pool = isMysqlConnected() ? getDb() : null;
    if (!dryRun && !pool) {
      return res.status(503).json({ success: false, message: 'MySQL database must be connected to commit LGD imports.' });
    }
    const result = await importLgdCsvRows(rows, type, {
      dryRun: Boolean(dryRun),
      pool,
      allowAllStates: Boolean(allowAllStates)
    });
    return res.status(200).json({ success: true, report: result });
  } catch (error) {
    console.error('adminImportLgdLocations error:', error.message);
    return res.status(400).json({ success: false, message: error.message || 'LGD import failed.' });
  }
};
