/**
 * flowerController.js
 * Verified South Indian Flower Cultivation read APIs + Admin sources endpoint.
 */

import { getDb, getDbStatus } from '../config/db.js';
import {
  AGRICULTURAL_SOURCES,
  FLOWER_CROPS,
  FLOWER_VARIETIES,
  CROP_LOCATION_SUITABILITY,
  CROP_CULTIVATION_GUIDES,
  CROP_NUTRIENT_RECOMMENDATIONS,
  PLANT_DISEASE_CATALOG,
  DISEASE_SYMPTOMS,
  DISEASE_TREATMENTS
} from '../data/flowerCatalog.js';
import {
  buildFlowerRecommendations,
  buildVarietyComparison
} from '../services/flowerRecommendationService.js';

const loadDataset = async () => {
  if (isMysqlConnected()) {
    const pool = getDb();
    const [crops] = await pool.execute('SELECT * FROM flower_crops');
    const [varieties] = await pool.execute('SELECT * FROM flower_varieties');
    const [suitability] = await pool.execute('SELECT * FROM crop_location_suitability');
    const [nutrients] = await pool.execute('SELECT * FROM crop_nutrient_recommendations');
    const [sources] = await pool.execute('SELECT * FROM agricultural_sources');
    return { crops, varieties, suitability, nutrients, sources };
  }
  return {
    crops: FLOWER_CROPS,
    varieties: FLOWER_VARIETIES,
    suitability: CROP_LOCATION_SUITABILITY,
    nutrients: CROP_NUTRIENT_RECOMMENDATIONS,
    sources: AGRICULTURAL_SOURCES
  };
};

const isMysqlConnected = () => {
  const s = getDbStatus();
  return s.connected && s.mode === 'mysql' && Boolean(getDb());
};

const safeParse = (val) => {
  if (val === null || val === undefined) return null;
  if (typeof val !== 'string') return val;
  try { return JSON.parse(val); } catch { return val; }
};

export const listFlowers = async (req, res) => {
  try {
    const category = (req.query.category || '').trim().toLowerCase();
    const q = (req.query.q || '').trim().toLowerCase();
    const stateId = (req.query.stateId || '').trim();
    const districtId = (req.query.districtId || '').trim();

    if (isMysqlConnected()) {
      const pool = getDb();
      const where = [];
      const params = [];
      if (category) {
        where.push('fc.category = ?');
        params.push(category);
      }
      if (q) {
        where.push(
          '(LOWER(fc.common_name_en) LIKE ? OR LOWER(fc.scientific_name) LIKE ? OR LOWER(COALESCE(fc.name_tanglish, \'\')) LIKE ? OR LOWER(COALESCE(fc.name_ta, \'\')) LIKE ? OR LOWER(COALESCE(fc.name_kn, \'\')) LIKE ? OR LOWER(COALESCE(fc.name_te, \'\')) LIKE ? OR LOWER(COALESCE(fc.name_ml, \'\')) LIKE ? OR LOWER(COALESCE(fc.name_hi, \'\')) LIKE ?)'
        );
        const like = `%${q}%`;
        params.push(like, like, like, like, like, like, like, like);
      }
      let joinSql = '';
      if (stateId || districtId) {
        joinSql = 'INNER JOIN crop_location_suitability cls ON cls.flower_crop_id = fc.id';
        if (stateId) {
          where.push('cls.state_id = ?');
          params.push(stateId);
        }
        if (districtId) {
          where.push('(cls.district_id = ? OR cls.district_id IS NULL)');
          params.push(districtId);
        }
      }
      const sql = `SELECT DISTINCT fc.* FROM flower_crops fc ${joinSql} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY fc.category ASC, fc.common_name_en ASC`;
      const [rows] = await pool.execute(sql, params);
      const [allVarieties] = await pool.execute('SELECT id, flower_crop_id, variety_name, is_gi_tagged, confidence_level FROM flower_varieties ORDER BY variety_name ASC');
      const varsByCrop = new Map();
      for (const v of allVarieties) {
        if (!varsByCrop.has(v.flower_crop_id)) varsByCrop.set(v.flower_crop_id, []);
        varsByCrop.get(v.flower_crop_id).push(v);
      }
      const formatted = rows.map(r => ({
        ...r,
        other_regional_names_json: safeParse(r.other_regional_names_json),
        soil_types_json: safeParse(r.soil_types_json),
        propagation_methods_json: safeParse(r.propagation_methods_json),
        varieties: varsByCrop.get(r.id) || []
      }));
      return res.status(200).json({ success: true, count: formatted.length, data: formatted });
    }

    let items = FLOWER_CROPS.slice();
    if (category) items = items.filter(c => c.category === category);
    if (q) {
      items = items.filter(c =>
        [c.common_name_en, c.scientific_name, c.name_ta, c.name_kn, c.name_te, c.name_ml, c.name_hi, c.name_tanglish]
          .filter(Boolean)
          .some(v => String(v).toLowerCase().includes(q))
      );
    }
    if (stateId || districtId) {
      const allowedCropIds = new Set(
        CROP_LOCATION_SUITABILITY
          .filter(s => (!stateId || s.state_id === stateId) && (!districtId || !s.district_id || s.district_id === districtId))
          .map(s => s.flower_crop_id)
      );
      items = items.filter(c => allowedCropIds.has(c.id));
    }
    const enriched = items.map(c => ({
      ...c,
      varieties: FLOWER_VARIETIES
        .filter(v => v.flower_crop_id === c.id)
        .map(v => ({ id: v.id, flower_crop_id: v.flower_crop_id, variety_name: v.variety_name, is_gi_tagged: v.is_gi_tagged, confidence_level: v.confidence_level }))
    }));
    return res.status(200).json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    console.error('listFlowers error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load flower catalog.' });
  }
};

export const getFlowerBySlug = async (req, res) => {
  try {
    const slug = (req.params.slug || '').trim().toLowerCase();
    if (!slug) return res.status(400).json({ success: false, message: 'Flower slug is required.' });

    if (isMysqlConnected()) {
      const pool = getDb();
      const [cropRows] = await pool.execute('SELECT * FROM flower_crops WHERE slug = ? LIMIT 1', [slug]);
      if (cropRows.length === 0) {
        return res.status(404).json({ success: false, message: 'Flower crop not found.' });
      }
      const crop = cropRows[0];
      const [varieties] = await pool.execute('SELECT * FROM flower_varieties WHERE flower_crop_id = ? ORDER BY variety_name ASC', [crop.id]);
      const [suitability] = await pool.execute('SELECT * FROM crop_location_suitability WHERE flower_crop_id = ?', [crop.id]);
      const [guides] = await pool.execute('SELECT * FROM crop_cultivation_guides WHERE flower_crop_id = ? ORDER BY stage_order ASC', [crop.id]);
      const [nutrients] = await pool.execute('SELECT * FROM crop_nutrient_recommendations WHERE flower_crop_id = ?', [crop.id]);
      const [diseases] = await pool.execute('SELECT * FROM plant_disease_catalog WHERE flower_crop_id = ? OR flower_crop_id IS NULL', [crop.id]);
      const sourceIds = [...new Set([crop.source_id, ...varieties.map(v => v.source_id), ...nutrients.map(n => n.source_id)].filter(Boolean))];
      let sources = [];
      if (sourceIds.length > 0) {
        const placeholders = sourceIds.map(() => '?').join(', ');
        const [srcRows] = await pool.execute(`SELECT * FROM agricultural_sources WHERE id IN (${placeholders})`, sourceIds);
        sources = srcRows;
      }

      return res.status(200).json({
        success: true,
        data: {
          crop,
          varieties,
          suitability,
          guides,
          nutrients,
          diseases,
          sources
        }
      });
    }

    const crop = FLOWER_CROPS.find(c => c.slug === slug);
    if (!crop) return res.status(404).json({ success: false, message: 'Flower crop not found.' });
    const varieties = FLOWER_VARIETIES.filter(v => v.flower_crop_id === crop.id);
    const suitability = CROP_LOCATION_SUITABILITY.filter(s => s.flower_crop_id === crop.id);
    const guides = CROP_CULTIVATION_GUIDES.filter(g => g.flower_crop_id === crop.id);
    const nutrients = CROP_NUTRIENT_RECOMMENDATIONS.filter(n => n.flower_crop_id === crop.id);
    const diseases = PLANT_DISEASE_CATALOG
      .filter(d => d.flower_crop_id === crop.id || d.flower_crop_id === null)
      .map(d => ({
        ...d,
        symptoms: DISEASE_SYMPTOMS.filter(s => s.disease_id === d.id),
        treatments: DISEASE_TREATMENTS.filter(t => t.disease_id === d.id)
      }));
    const sourceIds = new Set([crop.source_id, ...varieties.map(v => v.source_id), ...nutrients.map(n => n.source_id)].filter(Boolean));
    const sources = AGRICULTURAL_SOURCES.filter(s => sourceIds.has(s.id));

    return res.status(200).json({
      success: true,
      data: { crop, varieties, suitability, guides, nutrients, diseases, sources }
    });
  } catch (error) {
    console.error('getFlowerBySlug error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load flower details.' });
  }
};

export const listAgriculturalSources = async (req, res) => {
  try {
    if (isMysqlConnected()) {
      const [rows] = await getDb().execute('SELECT * FROM agricultural_sources ORDER BY org_code ASC, title ASC');
      return res.status(200).json({ success: true, count: rows.length, data: rows });
    }
    return res.status(200).json({ success: true, count: AGRICULTURAL_SOURCES.length, data: AGRICULTURAL_SOURCES });
  } catch (error) {
    console.error('listAgriculturalSources error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to load agricultural sources.' });
  }
};

export const recommendFlowers = async (req, res) => {
  try {
    const dataset = await loadDataset();
    const result = buildFlowerRecommendations(req.body || {}, dataset);
    return res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('recommendFlowers error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to compute flower recommendations.' });
  }
};

export const compareFlowerVarieties = async (req, res) => {
  try {
    const { varietyIds } = req.body || {};
    if (!Array.isArray(varietyIds) || varietyIds.length < 2 || varietyIds.length > 4 || !varietyIds.every(id => typeof id === 'string' && id.trim().length > 0)) {
      return res.status(400).json({
        success: false,
        message: 'Please select between 2 and 4 valid flower variety IDs to compare.'
      });
    }
    const dataset = await loadDataset();
    const result = buildVarietyComparison(varietyIds, dataset);
    if (result.items.length < 2) {
      return res.status(404).json({
        success: false,
        message: 'At least 2 matching flower varieties are required for comparison.',
        notFound: result.notFound
      });
    }
    return res.status(200).json({ success: true, count: result.items.length, ...result });
  } catch (error) {
    console.error('compareFlowerVarieties error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to compare flower varieties.' });
  }
};
