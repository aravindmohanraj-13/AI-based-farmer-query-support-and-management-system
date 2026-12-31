-- =====================================================================
-- AgriSaarthi Migration 004: Identification Corrections & Recovery Tasks
-- Purely additive (CREATE TABLE IF NOT EXISTS). Zero destructive SQL.
-- Zero modifications to existing user/auth/OTP/query/Phase 2 tables.
-- =====================================================================

CREATE TABLE IF NOT EXISTS plant_identification_corrections (
  id VARCHAR(64) PRIMARY KEY,
  identification_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(50) NOT NULL,
  corrected_flower_name VARCHAR(180) NOT NULL,
  corrected_variety VARCHAR(150) DEFAULT NULL,
  notes TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_id_corrections_ident (identification_id),
  INDEX idx_id_corrections_user (user_id),
  CONSTRAINT fk_id_corrections_ident FOREIGN KEY (identification_id) REFERENCES plant_identification_history(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS recovery_tasks (
  id VARCHAR(64) PRIMARY KEY,
  recovery_plan_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(50) NOT NULL,
  day_bucket VARCHAR(24) NOT NULL,
  sort_order INT NOT NULL DEFAULT 1,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  is_completed TINYINT(1) NOT NULL DEFAULT 0,
  completed_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_recovery_tasks_plan (recovery_plan_id, sort_order),
  INDEX idx_recovery_tasks_user (user_id),
  CONSTRAINT fk_recovery_tasks_plan FOREIGN KEY (recovery_plan_id) REFERENCES recovery_plans(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
