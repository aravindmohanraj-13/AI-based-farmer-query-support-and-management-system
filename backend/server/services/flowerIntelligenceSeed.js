/**
 * flowerIntelligenceSeed.js
 * Idempotent MySQL seeder for verified South Indian locations (6 states/UTs + 148 districts)
 * and initial flower cultivation / disease / nutrient knowledge catalog.
 * Uses INSERT ... ON DUPLICATE KEY UPDATE / INSERT IGNORE so restarts never duplicate rows
 * or overwrite farmer data or already-imported official LGD numeric codes.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { readCsvFileText, parseCsvText, importLgdCsvRows } from '../scripts/importLgdLocations.js';
import { SOUTH_INDIA_STATES, SOUTH_INDIA_DISTRICTS } from '../data/southIndiaLocations.js';

const __fiFilename = fileURLToPath(import.meta.url);
const __fiDirname = path.dirname(__fiFilename);
const LGD_DATA_DIR = path.resolve(__fiDirname, '../../database/lgd');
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

const toJson = (v) => (v === null || v === undefined ? null : JSON.stringify(v));

export async function seedFlowerIntelligence(pool) {
  if (!pool) return { skipped: true };

  // 1. Agricultural Sources
  for (const s of AGRICULTURAL_SOURCES) {
    await pool.execute(
      `INSERT INTO agricultural_sources (id, org_code, title, url, publication_year, accessed_date, source_type, reliability_tier, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE title = VALUES(title), url = VALUES(url), reliability_tier = VALUES(reliability_tier), notes = VALUES(notes)`,
      [s.id, s.org_code, s.title, s.url, s.publication_year, s.accessed_date, s.source_type, s.reliability_tier, s.notes]
    );
  }

  // 2. States / UT (6)
  for (const st of SOUTH_INDIA_STATES) {
    await pool.execute(
      `INSERT INTO states (id, lgd_code, country_code, name_en, iso_code, entity_type, source_id, active_flag)
       VALUES (?, ?, 'IN', ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE name_en = VALUES(name_en), iso_code = VALUES(iso_code), entity_type = VALUES(entity_type)`,
      [st.id, st.lgd_code, st.name_en, st.iso_code, st.entity_type, st.source_id]
    );
  }

  // 3. Districts (148 official) — never overwrite real numeric LGD codes if already imported
  for (const d of SOUTH_INDIA_DISTRICTS) {
    await pool.execute(
      `INSERT INTO districts (id, state_id, lgd_code, name_en, headquarters, agro_climatic_zone, source_id, active_flag)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1)
       ON DUPLICATE KEY UPDATE
         headquarters = COALESCE(headquarters, VALUES(headquarters)),
         agro_climatic_zone = COALESCE(agro_climatic_zone, VALUES(agro_climatic_zone))`,
      [d.id, d.state_id, d.lgd_code, d.name_en, d.headquarters, d.agro_climatic_zone, d.source_id]
    );
  }

  // 4. Flower Crops
  for (const c of FLOWER_CROPS) {
    await pool.execute(
      `INSERT INTO flower_crops (
        id, slug, category, common_name_en, scientific_name, name_ta, name_kn, name_te, name_ml, name_hi, name_tanglish,
        other_regional_names_json, commercial_flag, sunlight_req, temp_min_c, temp_max_c, soil_types_json,
        soil_ph_min, soil_ph_max, water_req_level, propagation_methods_json, source_id, confidence_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        common_name_en = VALUES(common_name_en),
        scientific_name = VALUES(scientific_name),
        name_ta = VALUES(name_ta), name_kn = VALUES(name_kn), name_te = VALUES(name_te),
        name_ml = VALUES(name_ml), name_hi = VALUES(name_hi), name_tanglish = VALUES(name_tanglish),
        confidence_level = VALUES(confidence_level)`,
      [
        c.id, c.slug, c.category, c.common_name_en, c.scientific_name, c.name_ta, c.name_kn, c.name_te, c.name_ml,
        c.name_hi, c.name_tanglish, toJson(c.other_regional_names_json), c.commercial_flag, c.sunlight_req,
        c.temp_min_c, c.temp_max_c, toJson(c.soil_types_json), c.soil_ph_min, c.soil_ph_max,
        c.water_req_level, toJson(c.propagation_methods_json), c.source_id, c.confidence_level
      ]
    );
  }

  // 5. Flower Varieties
  for (const v of FLOWER_VARIETIES) {
    await pool.execute(
      `INSERT INTO flower_varieties (
        id, flower_crop_id, variety_name, is_gi_tagged, gi_region, spacing_row_cm, spacing_plant_cm,
        planting_material_info, flowering_period, harvesting_notes, market_suitability, source_id, confidence_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        spacing_row_cm = COALESCE(VALUES(spacing_row_cm), spacing_row_cm),
        spacing_plant_cm = COALESCE(VALUES(spacing_plant_cm), spacing_plant_cm),
        confidence_level = VALUES(confidence_level)`,
      [
        v.id, v.flower_crop_id, v.variety_name, v.is_gi_tagged || 0, v.gi_region || null,
        v.spacing_row_cm ?? null, v.spacing_plant_cm ?? null, v.planting_material_info || null,
        v.flowering_period || null, v.harvesting_notes || null, v.market_suitability || null,
        v.source_id || null, v.confidence_level || 'provisional'
      ]
    );
  }

  // 6. Location Suitability, Cultivation Guides, Nutrient Recommendations, Diseases
  for (const s of CROP_LOCATION_SUITABILITY) {
    await pool.execute(
      `INSERT IGNORE INTO crop_location_suitability (
        id, flower_crop_id, variety_id, state_id, district_id, suitability_tier,
        suitable_seasons_json, climate_notes, market_hubs_json, risks_limitations, source_id, confidence_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        s.id, s.flower_crop_id, s.variety_id, s.state_id, s.district_id, s.suitability_tier,
        toJson(s.suitable_seasons_json), s.climate_notes, toJson(s.market_hubs_json),
        s.risks_limitations, s.source_id, s.confidence_level
      ]
    );
  }

  for (const g of CROP_CULTIVATION_GUIDES) {
    await pool.execute(
      `INSERT IGNORE INTO crop_cultivation_guides (
        id, flower_crop_id, variety_id, stage_order, stage_name, days_from_planting,
        practices_json, irrigation_notes, source_id, confidence_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        g.id, g.flower_crop_id, g.variety_id, g.stage_order, g.stage_name, g.days_from_planting,
        toJson(g.practices_json), g.irrigation_notes, g.source_id, g.confidence_level
      ]
    );
  }

  for (const n of CROP_NUTRIENT_RECOMMENDATIONS) {
    await pool.execute(
      `INSERT IGNORE INTO crop_nutrient_recommendations (
        id, flower_crop_id, variety_id, crop_age_stage, basis_unit, n_kg, p2o5_kg, k2o_kg,
        secondary_micronutrients_json, organic_manure_qty, organic_manure_unit, biofertilizers_json,
        commercial_product_examples_json, soil_amendment_notes, irrigation_method,
        soil_test_required_note, split_schedule_json, source_id, confidence_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        n.id, n.flower_crop_id, n.variety_id, n.crop_age_stage, n.basis_unit, n.n_kg, n.p2o5_kg, n.k2o_kg,
        toJson(n.secondary_micronutrients_json), n.organic_manure_qty, n.organic_manure_unit,
        toJson(n.biofertilizers_json), toJson(n.commercial_product_examples_json), n.soil_amendment_notes,
        n.irrigation_method, n.soil_test_required_note, toJson(n.split_schedule_json),
        n.source_id, n.confidence_level
      ]
    );
  }

  for (const d of PLANT_DISEASE_CATALOG) {
    await pool.execute(
      `INSERT IGNORE INTO plant_disease_catalog (
        id, flower_crop_id, issue_type, name_en, scientific_name, local_names_json,
        likely_causes, severity_scale, is_quarantine_alert, source_id, confidence_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        d.id, d.flower_crop_id, d.issue_type, d.name_en, d.scientific_name, toJson(d.local_names_json),
        d.likely_causes, d.severity_scale, d.is_quarantine_alert || 0, d.source_id, d.confidence_level
      ]
    );
  }

  for (const sym of DISEASE_SYMPTOMS) {
    await pool.execute(
      `INSERT IGNORE INTO disease_symptoms (id, disease_id, plant_part, symptom_text_en, symptom_keywords_json)
       VALUES (?, ?, ?, ?, ?)`,
      [sym.id, sym.disease_id, sym.plant_part, sym.symptom_text_en, toJson(sym.symptom_keywords_json)]
    );
  }

  for (const trt of DISEASE_TREATMENTS) {
    await pool.execute(
      `INSERT IGNORE INTO disease_treatments (
        id, disease_id, treatment_type, action_summary, registered_active_ingredient,
        label_interval_note, waiting_period_note, safety_precautions, source_id, confidence_level
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        trt.id, trt.disease_id, trt.treatment_type, trt.action_summary, trt.registered_active_ingredient,
        trt.label_interval_note, trt.waiting_period_note, trt.safety_precautions, trt.source_id, trt.confidence_level
      ]
    );
  }

  // 7. Auto-seed authentic bundled official LGD Taluks/Mandals (1,896) idempotently when empty/incomplete
  try {
    const talukCsvPath = path.join(LGD_DATA_DIR, 'south_india_taluks_lgd.csv');
    const [tCountRows] = await pool.execute('SELECT COUNT(*) AS cnt FROM taluks_mandals WHERE active_flag = 1');
    const currentTaluks = Number(tCountRows[0]?.cnt || 0);
    if (currentTaluks < 1800 && fs.existsSync(talukCsvPath)) {
      const talukRows = parseCsvText(readCsvFileText(talukCsvPath), { type: 'taluks' });
      const tRes = await importLgdCsvRows(talukRows, 'taluks', { dryRun: false, pool });
      console.log(`🗺️ [LGD Seed] Taluks/Mandals synced: inserted=${tRes.inserted}, updated=${tRes.updated}, unresolved=${tRes.unresolvedParents}`);
    }

    // Seed official LGD villages (80,166) asynchronously once so server /health is never delayed
    const vilGzPath = path.join(LGD_DATA_DIR, 'south_india_villages_lgd.csv.gz');
    const [vCountRows] = await pool.execute('SELECT COUNT(*) AS cnt FROM villages WHERE active_flag = 1');
    const currentVillages = Number(vCountRows[0]?.cnt || 0);
    if (currentVillages < 75000 && fs.existsSync(vilGzPath) && process.env.AUTO_SEED_LGD_VILLAGES !== 'false') {
      setImmediate(async () => {
        try {
          console.log('🗺️ [LGD Seed] Background import started for official South India villages (80,166)...');
          const vilRows = parseCsvText(readCsvFileText(vilGzPath), { type: 'villages' });
          const vRes = await importLgdCsvRows(vilRows, 'villages', { dryRun: false, pool });
          console.log(`✅ [LGD Seed] Villages synced: inserted=${vRes.inserted}, updated=${vRes.updated}, unresolved=${vRes.unresolvedParents}`);
        } catch (vErr) {
          console.warn('⚠️ [LGD Seed] Background village import note:', vErr.message);
        }
      });
    }
  } catch (lgdErr) {
    console.warn('⚠️ [LGD Seed] Taluk/village seed note:', lgdErr.message);
  }

  console.log(
    `🌸 [FlowerIntelligence] Seeded/verified ${SOUTH_INDIA_STATES.length} states/UTs, ` +
    `${SOUTH_INDIA_DISTRICTS.length} districts, ${FLOWER_CROPS.length} flower crops, ` +
    `${FLOWER_VARIETIES.length} varieties.`
  );

  return {
    skipped: false,
    states: SOUTH_INDIA_STATES.length,
    districts: SOUTH_INDIA_DISTRICTS.length,
    flowerCrops: FLOWER_CROPS.length,
    varieties: FLOWER_VARIETIES.length
  };
}
