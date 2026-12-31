-- =====================================================================
-- AgriSaarthi Migration 002: South Indian Locations & Flower Catalog
-- Non-destructive, idempotent (CREATE TABLE IF NOT EXISTS).
-- Target: Aiven MySQL 8.0 (utf8mb4)
-- =====================================================================

CREATE TABLE IF NOT EXISTS agricultural_sources (
  id VARCHAR(64) PRIMARY KEY,
  org_code VARCHAR(32) NOT NULL,
  title VARCHAR(255) NOT NULL,
  url VARCHAR(500) DEFAULT NULL,
  publication_year INT DEFAULT NULL,
  accessed_date DATE DEFAULT NULL,
  source_type VARCHAR(64) DEFAULT 'university_portal',
  reliability_tier VARCHAR(32) DEFAULT 'official',
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sources_org (org_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS states (
  id VARCHAR(32) PRIMARY KEY,
  lgd_code VARCHAR(16) NOT NULL UNIQUE,
  country_code CHAR(2) NOT NULL DEFAULT 'IN',
  name_en VARCHAR(120) NOT NULL UNIQUE,
  iso_code VARCHAR(16) NOT NULL,
  entity_type VARCHAR(24) NOT NULL DEFAULT 'state',
  source_id VARCHAR(64) DEFAULT NULL,
  active_flag TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_states_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS districts (
  id VARCHAR(64) PRIMARY KEY,
  state_id VARCHAR(32) NOT NULL,
  lgd_code VARCHAR(32) NOT NULL UNIQUE,
  name_en VARCHAR(150) NOT NULL,
  headquarters VARCHAR(150) DEFAULT NULL,
  agro_climatic_zone VARCHAR(180) DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  active_flag TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_district_state_name (state_id, name_en),
  INDEX idx_districts_state_name (state_id, name_en),
  CONSTRAINT fk_districts_state FOREIGN KEY (state_id) REFERENCES states(id) ON DELETE RESTRICT,
  CONSTRAINT fk_districts_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS taluks_mandals (
  id VARCHAR(80) PRIMARY KEY,
  district_id VARCHAR(64) NOT NULL,
  state_id VARCHAR(32) NOT NULL,
  lgd_code VARCHAR(32) NOT NULL UNIQUE,
  unit_type VARCHAR(32) NOT NULL DEFAULT 'taluk',
  name_en VARCHAR(150) NOT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  active_flag TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_taluks_district_name (district_id, name_en),
  INDEX idx_taluks_state (state_id),
  CONSTRAINT fk_taluks_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT,
  CONSTRAINT fk_taluks_state FOREIGN KEY (state_id) REFERENCES states(id) ON DELETE RESTRICT,
  CONSTRAINT fk_taluks_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS villages (
  id VARCHAR(96) PRIMARY KEY,
  taluk_id VARCHAR(80) NOT NULL,
  district_id VARCHAR(64) NOT NULL,
  state_id VARCHAR(32) NOT NULL,
  lgd_code VARCHAR(32) NOT NULL UNIQUE,
  locality_type VARCHAR(24) NOT NULL DEFAULT 'village',
  name_en VARCHAR(180) NOT NULL,
  pin_code VARCHAR(10) DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  active_flag TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_villages_taluk_name (taluk_id, name_en),
  INDEX idx_villages_district_name (district_id, name_en),
  INDEX idx_villages_pin (pin_code),
  INDEX idx_villages_name (name_en),
  CONSTRAINT fk_villages_taluk FOREIGN KEY (taluk_id) REFERENCES taluks_mandals(id) ON DELETE RESTRICT,
  CONSTRAINT fk_villages_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT,
  CONSTRAINT fk_villages_state FOREIGN KEY (state_id) REFERENCES states(id) ON DELETE RESTRICT,
  CONSTRAINT fk_villages_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS flower_crops (
  id VARCHAR(64) PRIMARY KEY,
  slug VARCHAR(80) NOT NULL UNIQUE,
  category VARCHAR(48) NOT NULL,
  common_name_en VARCHAR(150) NOT NULL,
  scientific_name VARCHAR(180) NOT NULL,
  name_ta VARCHAR(150) DEFAULT NULL,
  name_kn VARCHAR(150) DEFAULT NULL,
  name_te VARCHAR(150) DEFAULT NULL,
  name_ml VARCHAR(150) DEFAULT NULL,
  name_hi VARCHAR(150) DEFAULT NULL,
  name_tanglish VARCHAR(150) DEFAULT NULL,
  other_regional_names_json JSON DEFAULT NULL,
  commercial_flag TINYINT(1) NOT NULL DEFAULT 1,
  sunlight_req VARCHAR(120) DEFAULT NULL,
  temp_min_c DECIMAL(4,1) DEFAULT NULL,
  temp_max_c DECIMAL(4,1) DEFAULT NULL,
  soil_types_json JSON DEFAULT NULL,
  soil_ph_min DECIMAL(3,1) DEFAULT NULL,
  soil_ph_max DECIMAL(3,1) DEFAULT NULL,
  water_req_level VARCHAR(64) DEFAULT NULL,
  propagation_methods_json JSON DEFAULT NULL,
  image_url VARCHAR(500) DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'verified',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_flower_crops_category (category),
  INDEX idx_flower_crops_name (common_name_en),
  CONSTRAINT fk_flower_crops_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS flower_varieties (
  id VARCHAR(80) PRIMARY KEY,
  flower_crop_id VARCHAR(64) NOT NULL,
  variety_name VARCHAR(150) NOT NULL,
  scientific_override VARCHAR(180) DEFAULT NULL,
  local_names_json JSON DEFAULT NULL,
  is_gi_tagged TINYINT(1) NOT NULL DEFAULT 0,
  gi_region VARCHAR(150) DEFAULT NULL,
  spacing_row_cm INT DEFAULT NULL,
  spacing_plant_cm INT DEFAULT NULL,
  planting_material_info TEXT DEFAULT NULL,
  crop_duration_days_min INT DEFAULT NULL,
  crop_duration_days_max INT DEFAULT NULL,
  flowering_period VARCHAR(180) DEFAULT NULL,
  yield_range_min DECIMAL(10,2) DEFAULT NULL,
  yield_range_max DECIMAL(10,2) DEFAULT NULL,
  yield_unit VARCHAR(64) DEFAULT NULL,
  yield_conditions TEXT DEFAULT NULL,
  yield_source_id VARCHAR(64) DEFAULT NULL,
  harvesting_notes TEXT DEFAULT NULL,
  post_harvest_storage TEXT DEFAULT NULL,
  market_suitability VARCHAR(255) DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'provisional',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_variety_crop_name (flower_crop_id, variety_name),
  INDEX idx_varieties_crop (flower_crop_id),
  CONSTRAINT fk_varieties_crop FOREIGN KEY (flower_crop_id) REFERENCES flower_crops(id) ON DELETE CASCADE,
  CONSTRAINT fk_varieties_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL,
  CONSTRAINT fk_varieties_yield_source FOREIGN KEY (yield_source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_location_suitability (
  id VARCHAR(96) PRIMARY KEY,
  flower_crop_id VARCHAR(64) NOT NULL,
  variety_id VARCHAR(80) DEFAULT NULL,
  state_id VARCHAR(32) NOT NULL,
  district_id VARCHAR(64) DEFAULT NULL,
  suitability_tier VARCHAR(32) NOT NULL DEFAULT 'suitable',
  suitable_seasons_json JSON DEFAULT NULL,
  climate_notes TEXT DEFAULT NULL,
  rainfall_min_mm INT DEFAULT NULL,
  rainfall_max_mm INT DEFAULT NULL,
  market_hubs_json JSON DEFAULT NULL,
  risks_limitations TEXT DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'provisional',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_suitability_crop_state (flower_crop_id, state_id),
  INDEX idx_suitability_district (district_id),
  CONSTRAINT fk_suitability_crop FOREIGN KEY (flower_crop_id) REFERENCES flower_crops(id) ON DELETE CASCADE,
  CONSTRAINT fk_suitability_variety FOREIGN KEY (variety_id) REFERENCES flower_varieties(id) ON DELETE CASCADE,
  CONSTRAINT fk_suitability_state FOREIGN KEY (state_id) REFERENCES states(id) ON DELETE RESTRICT,
  CONSTRAINT fk_suitability_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE SET NULL,
  CONSTRAINT fk_suitability_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_cultivation_guides (
  id VARCHAR(96) PRIMARY KEY,
  flower_crop_id VARCHAR(64) NOT NULL,
  variety_id VARCHAR(80) DEFAULT NULL,
  stage_order INT NOT NULL DEFAULT 1,
  stage_name VARCHAR(150) NOT NULL,
  days_from_planting VARCHAR(80) DEFAULT NULL,
  practices_json JSON DEFAULT NULL,
  irrigation_notes TEXT DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'provisional',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_guides_crop_order (flower_crop_id, stage_order),
  CONSTRAINT fk_guides_crop FOREIGN KEY (flower_crop_id) REFERENCES flower_crops(id) ON DELETE CASCADE,
  CONSTRAINT fk_guides_variety FOREIGN KEY (variety_id) REFERENCES flower_varieties(id) ON DELETE CASCADE,
  CONSTRAINT fk_guides_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crop_nutrient_recommendations (
  id VARCHAR(96) PRIMARY KEY,
  flower_crop_id VARCHAR(64) NOT NULL,
  variety_id VARCHAR(80) DEFAULT NULL,
  crop_age_stage VARCHAR(120) NOT NULL,
  basis_unit VARCHAR(32) NOT NULL,
  n_kg DECIMAL(10,3) DEFAULT NULL,
  p2o5_kg DECIMAL(10,3) DEFAULT NULL,
  k2o_kg DECIMAL(10,3) DEFAULT NULL,
  secondary_micronutrients_json JSON DEFAULT NULL,
  organic_manure_qty DECIMAL(10,3) DEFAULT NULL,
  organic_manure_unit VARCHAR(48) DEFAULT NULL,
  biofertilizers_json JSON DEFAULT NULL,
  commercial_product_examples_json JSON DEFAULT NULL,
  soil_amendment_notes TEXT DEFAULT NULL,
  irrigation_method VARCHAR(64) DEFAULT NULL,
  soil_test_required_note TEXT DEFAULT NULL,
  split_schedule_json JSON DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'pending_source',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_nutrients_crop (flower_crop_id),
  CONSTRAINT fk_nutrients_crop FOREIGN KEY (flower_crop_id) REFERENCES flower_crops(id) ON DELETE CASCADE,
  CONSTRAINT fk_nutrients_variety FOREIGN KEY (variety_id) REFERENCES flower_varieties(id) ON DELETE CASCADE,
  CONSTRAINT fk_nutrients_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS plant_disease_catalog (
  id VARCHAR(80) PRIMARY KEY,
  flower_crop_id VARCHAR(64) DEFAULT NULL,
  issue_type VARCHAR(40) NOT NULL,
  name_en VARCHAR(180) NOT NULL,
  scientific_name VARCHAR(180) DEFAULT NULL,
  local_names_json JSON DEFAULT NULL,
  likely_causes TEXT DEFAULT NULL,
  severity_scale VARCHAR(40) DEFAULT 'low_to_high',
  is_quarantine_alert TINYINT(1) NOT NULL DEFAULT 0,
  source_id VARCHAR(64) DEFAULT NULL,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'provisional',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_diseases_crop_type (flower_crop_id, issue_type),
  CONSTRAINT fk_diseases_crop FOREIGN KEY (flower_crop_id) REFERENCES flower_crops(id) ON DELETE SET NULL,
  CONSTRAINT fk_diseases_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS disease_symptoms (
  id VARCHAR(96) PRIMARY KEY,
  disease_id VARCHAR(80) NOT NULL,
  plant_part VARCHAR(32) NOT NULL DEFAULT 'leaf',
  symptom_text_en TEXT NOT NULL,
  symptom_keywords_json JSON DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_symptoms_disease (disease_id),
  CONSTRAINT fk_symptoms_disease FOREIGN KEY (disease_id) REFERENCES plant_disease_catalog(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS disease_treatments (
  id VARCHAR(96) PRIMARY KEY,
  disease_id VARCHAR(80) NOT NULL,
  treatment_type VARCHAR(40) NOT NULL,
  action_summary TEXT NOT NULL,
  registered_active_ingredient VARCHAR(180) DEFAULT NULL,
  label_interval_note TEXT DEFAULT NULL,
  waiting_period_note TEXT DEFAULT NULL,
  safety_precautions TEXT DEFAULT NULL,
  source_id VARCHAR(64) DEFAULT NULL,
  confidence_level VARCHAR(24) NOT NULL DEFAULT 'provisional',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_treatments_disease (disease_id),
  CONSTRAINT fk_treatments_disease FOREIGN KEY (disease_id) REFERENCES plant_disease_catalog(id) ON DELETE CASCADE,
  CONSTRAINT fk_treatments_source FOREIGN KEY (source_id) REFERENCES agricultural_sources(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
