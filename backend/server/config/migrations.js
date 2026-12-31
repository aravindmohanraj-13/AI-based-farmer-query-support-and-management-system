/**
 * migrations.js
 * Lightweight, idempotent versioned SQL migration runner for Aiven MySQL.
 * Tracks applied migration files and SHA-256 checksums in `schema_migrations`.
 * Never runs destructive statements or alters existing auth/user tables.
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MIGRATIONS_DIR = path.resolve(__dirname, '../../database/migrations');

// 001_init_agrisaarthi.sql is handled by initializeTables() in db.js.
const SKIP_FILES = new Set(['001_init_agrisaarthi.sql']);

/**
 * Split a SQL file into individual executable statements while ignoring `--` line comments.
 */
export function splitSqlStatements(sql) {
  const cleanedLines = sql
    .split(/\r?\n/)
    .filter(line => !line.trim().startsWith('--'));
  const cleaned = cleanedLines.join('\n');
  return cleaned
    .split(/;\s*(?:\n|$)/)
    .map(stmt => stmt.trim())
    .filter(stmt => stmt.length > 0);
}

/**
 * Execute all pending versioned migrations (>= 002) against the provided MySQL pool.
 */
export async function runVersionedMigrations(pool, options = {}) {
  const migrationsDir = options.migrationsDir || MIGRATIONS_DIR;
  if (!pool) {
    return { skipped: true, reason: 'no-mysql-pool', applied: [] };
  }
  if (!fs.existsSync(migrationsDir)) {
    console.warn(`⚠️ [Migrations] Directory not found: ${migrationsDir}`);
    return { skipped: true, reason: 'missing-dir', applied: [] };
  }

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(120) PRIMARY KEY,
      checksum VARCHAR(64) NOT NULL,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const [existingRows] = await pool.execute('SELECT version, checksum FROM schema_migrations');
  const appliedMap = new Map(existingRows.map(r => [r.version, r.checksum]));

  const files = fs
    .readdirSync(migrationsDir)
    .filter(f => f.endsWith('.sql') && !SKIP_FILES.has(f))
    .sort();

  const newlyApplied = [];
  for (const filename of files) {
    const fullPath = path.join(migrationsDir, filename);
    const sql = fs.readFileSync(fullPath, 'utf8');
    const checksum = crypto.createHash('sha256').update(sql).digest('hex');

    if (appliedMap.has(filename)) {
      if (appliedMap.get(filename) !== checksum) {
        console.warn(`⚠️ [Migrations] Checksum changed for already-applied migration ${filename}; skipping re-execution for safety.`);
      }
      continue;
    }

    const statements = splitSqlStatements(sql);
    const conn = await pool.getConnection();
    try {
      for (const stmt of statements) {
        await conn.execute(stmt);
      }
      await conn.execute(
        'INSERT INTO schema_migrations (version, checksum) VALUES (?, ?)',
        [filename, checksum]
      );
      newlyApplied.push(filename);
      console.log(`✅ [Migrations] Applied ${filename} (${statements.length} statements).`);
    } finally {
      conn.release();
    }
  }

  if (newlyApplied.length === 0) {
    console.log('✅ [Migrations] All versioned schema migrations are up to date.');
  }

  return { skipped: false, applied: newlyApplied };
}
