/**
 * importLgdLocations.js
 * Idempotent, transactional importer for official Local Government Directory (LGD)
 * CSV / CSV.GZ datasets covering South Indian States/UTs (TN, KA, AP, TS, KL, PY)
 * with optional `--all-states` support for future nationwide expansion.
 *
 * Usage (CLI):
 *   node backend/server/scripts/importLgdLocations.js --file path/to/taluks.csv --type taluks --dry-run
 *   node backend/server/scripts/importLgdLocations.js --file path/to/villages.csv.gz --type villages
 */

import fs from 'fs';
import zlib from 'zlib';
import { pathToFileURL } from 'url';
import dotenv from 'dotenv';
import { connectDB, getDb } from '../config/db.js';
import { SOUTH_INDIA_STATES } from '../data/southIndiaLocations.js';

const ALLOWED_STATE_CODES = new Set(SOUTH_INDIA_STATES.map(s => s.lgd_code));
const STATE_BY_NAME = new Map(SOUTH_INDIA_STATES.map(s => [s.name_en.toLowerCase(), s]));
const STATE_BY_CODE = new Map(SOUTH_INDIA_STATES.map(s => [s.lgd_code, s]));

// Official LGD spelling variations mapped cleanly to existing district names (preserves existing FKs)
export const DISTRICT_NAME_ALIASES = {
  'state_ap::anantapur': 'ananthapuramu',
  'state_ap::y.s.r.': 'ysr kadapa',
  'state_ap::ysr': 'ysr kadapa',
  'state_ap::spsr nellore': 'sri potti sriramulu nellore',
  'state_ap::visakhapatanam': 'visakhapatnam',
  'state_ka::chamarajanagara': 'chamarajanagar',
  'state_ka::davangere': 'davanagere',
  'state_ka::vijayanagar': 'vijayanagara',
  'state_py::pondicherry': 'puducherry',
  'state_tn::kanchipuram': 'kancheepuram',
  'state_tn::thiruvallur': 'tiruvallur',
  'state_tn::tuticorin': 'thoothukudi',
  'state_tn::villupuram': 'viluppuram',
  'state_ts::jagitial': 'jagtial',
  'state_ts::jayashankar bhupalapally': 'jayashankar bhupalpally',
  'state_ts::jangoan': 'jangaon',
  'state_ts::medchal malkajgiri': 'medchal-malkajgiri'
};

const BATCH_SIZE = 500;

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

const pick = (row, keys) => {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && String(row[k]).trim() !== '') {
      return String(row[k]).trim();
    }
  }
  return '';
};

const normalizeHeader = (h) =>
  String(h || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

/**
 * RFC-4180 minimal CSV line parser (handles quoted fields with commas).
 */
export function parseCsvLine(line) {
  const result = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  result.push(cur.trim());
  return result;
}

const REQUIRED_HEADER_GROUPS = {
  districts: [
    ['state_lgd_code', 'state_code', 'state_name', 'state_name_en'],
    ['district_lgd_code', 'district_code', 'lgd_code'],
    ['district_name', 'district_name_en', 'name_en']
  ],
  taluks: [
    ['state_lgd_code', 'state_code', 'state_name', 'state_name_en'],
    ['district_lgd_code', 'district_code', 'district_name', 'district_name_en'],
    ['subdistrict_lgd_code', 'sub-district_code', 'subdistrict_code', 'taluk_lgd_code', 'mandal_lgd_code', 'lgd_code'],
    ['subdistrict_name', 'sub-district_name', 'subdistrict_name_(in_english)', 'taluk_name', 'mandal_name', 'name_en']
  ],
  villages: [
    ['state_lgd_code', 'state_code', 'state_name', 'state_name_(in_english)', 'state_name_en'],
    ['subdistrict_lgd_code', 'sub-district_code', 'subdistrict_code', 'taluk_lgd_code', 'mandal_lgd_code', 'subdistrict_name', 'subdistrict_name_(in_english)', 'taluk_name', 'mandal_name'],
    ['village_lgd_code', 'village_code', 'lgd_code'],
    ['village_name', 'village_name_en', 'village_name_(in_english)', 'village_name_(in_englsih)', 'name_en']
  ]
};

export function validateCsvHeaders(headers = [], type = 'villages') {
  const groups = REQUIRED_HEADER_GROUPS[type];
  if (!groups) {
    return { valid: false, message: `Invalid import type "${type}". Must be districts, taluks, or villages.` };
  }
  if (!Array.isArray(headers) || headers.length === 0) {
    return { valid: false, message: 'CSV file is empty or missing a header row.' };
  }
  const headerSet = new Set(headers.map(normalizeHeader));
  const missing = [];
  for (const group of groups) {
    if (!group.some(alias => headerSet.has(alias))) {
      missing.push(group.join(' | '));
    }
  }
  if (missing.length > 0) {
    return {
      valid: false,
      message: `Invalid ${type} CSV headers. Missing required column(s): ${missing.join(' ; ')}. Detected: ${headers.join(', ')}`
    };
  }
  return { valid: true, message: null };
}

export function readCsvFileText(filePath) {
  const raw = fs.readFileSync(filePath);
  if (filePath.toLowerCase().endsWith('.gz')) {
    return zlib.gunzipSync(raw).toString('utf8');
  }
  return raw.toString('utf8');
}

export function parseCsvText(csvText, { type = null } = {}) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .filter(l => l.trim().length > 0);
  if (lines.length === 0) return [];
  const headers = parseCsvLine(lines[0]).map(normalizeHeader);
  if (type) {
    const check = validateCsvHeaders(headers, type);
    if (!check.valid) {
      const err = new Error(check.message);
      err.code = 'INVALID_CSV_HEADERS';
      throw err;
    }
  }
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const vals = parseCsvLine(lines[i]);
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] ?? '';
    });
    rows.push(obj);
  }
  return rows;
}

/**
 * Resolve a district row in MySQL using numeric LGD code, exact name, or official alias.
 */
export function resolveDistrict(r, distByCode, distByKey) {
  if (r.districtCode && distByCode.has(r.districtCode)) {
    return distByCode.get(r.districtCode);
  }
  const rawName = String(r.districtName || '').trim().toLowerCase();
  if (!rawName) return null;
  const directKey = `${r.stateId}::${rawName}`;
  if (distByKey.has(directKey)) return distByKey.get(directKey);
  const alias = DISTRICT_NAME_ALIASES[directKey];
  if (alias && distByKey.has(`${r.stateId}::${alias}`)) {
    return distByKey.get(`${r.stateId}::${alias}`);
  }
  return null;
}

/**
 * Validate and normalize parsed LGD CSV rows for a target level.
 */
export function validateLgdRows(rows, type, { allowAllStates = false } = {}) {
  const validTypes = new Set(['districts', 'taluks', 'villages']);
  if (!validTypes.has(type)) {
    throw new Error(`Invalid import type "${type}". Must be districts, taluks, or villages.`);
  }

  const normalized = [];
  const errors = [];
  const seenCodes = new Set();
  let skippedOutsideSouthIndia = 0;
  let duplicateCodes = 0;

  rows.forEach((row, idx) => {
    const lineNum = idx + 2;
    const rawStateCode = pick(row, ['state_lgd_code', 'state_code']);
    const rawStateName = pick(row, ['state_name', 'state_name_(in_english)', 'state_name_en']);
    let state =
      (rawStateCode && STATE_BY_CODE.get(rawStateCode)) ||
      (rawStateName && STATE_BY_NAME.get(rawStateName.toLowerCase())) ||
      null;

    if (!state || !ALLOWED_STATE_CODES.has(state.lgd_code)) {
      if (!allowAllStates) {
        skippedOutsideSouthIndia += 1;
        return;
      }
      if (!rawStateCode && !rawStateName) {
        errors.push(`Line ${lineNum}: missing state code or state name`);
        return;
      }
      state = {
        id: `state_${slugify(rawStateName || rawStateCode).slice(0, 20)}`,
        lgd_code: rawStateCode || `EXT-${slugify(rawStateName).toUpperCase().slice(0, 10)}`,
        name_en: rawStateName || rawStateCode,
        iso_code: `IN-${slugify(rawStateName || rawStateCode).toUpperCase().slice(0, 6)}`,
        isExternal: true
      };
    }

    if (type === 'districts') {
      const lgdCode = pick(row, ['district_lgd_code', 'district_code', 'lgd_code']);
      const nameEn = pick(row, ['district_name', 'district_name_en', 'name_en']);
      const headquarters = pick(row, ['headquarters', 'hq']) || null;
      if (!lgdCode || !nameEn) {
        errors.push(`Line ${lineNum}: missing district lgd_code or name_en`);
        return;
      }
      if (seenCodes.has(lgdCode)) {
        duplicateCodes += 1;
        return;
      }
      seenCodes.add(lgdCode);
      normalized.push({
        stateId: state.id,
        stateLgdCode: state.lgd_code,
        stateName: state.name_en,
        stateIsoCode: state.iso_code || 'IN',
        isExternalState: Boolean(state.isExternal),
        lgdCode,
        nameEn,
        headquarters
      });
    } else if (type === 'taluks') {
      const districtCode = pick(row, ['district_lgd_code', 'district_code']);
      const districtName = pick(row, ['district_name', 'district_name_en']);
      const lgdCode = pick(row, ['subdistrict_lgd_code', 'sub-district_code', 'subdistrict_code', 'taluk_lgd_code', 'mandal_lgd_code', 'lgd_code']);
      const nameEn = pick(row, ['subdistrict_name', 'sub-district_name', 'subdistrict_name_(in_english)', 'taluk_name', 'mandal_name', 'name_en']);
      const unitType = pick(row, ['unit_type']) || (state.id === 'state_ap' || state.id === 'state_ts' ? 'mandal' : 'taluk');
      if ((!districtCode && !districtName) || !lgdCode || !nameEn) {
        errors.push(`Line ${lineNum}: missing district reference, taluk lgd_code, or name_en`);
        return;
      }
      if (seenCodes.has(lgdCode)) {
        duplicateCodes += 1;
        return;
      }
      seenCodes.add(lgdCode);
      normalized.push({ stateId: state.id, districtCode, districtName, lgdCode, nameEn, unitType });
    } else {
      const districtCode = pick(row, ['district_lgd_code', 'district_code']);
      const districtName = pick(row, ['district_name', 'district_name_(in_english)', 'district_name_en']);
      const talukCode = pick(row, ['subdistrict_lgd_code', 'sub-district_code', 'subdistrict_code', 'taluk_lgd_code', 'mandal_lgd_code']);
      const talukName = pick(row, ['subdistrict_name', 'sub-district_name', 'subdistrict_name_(in_english)', 'taluk_name', 'mandal_name']);
      const lgdCode = pick(row, ['village_lgd_code', 'village_code', 'lgd_code']);
      // Supports the real official LGD typo "Village Name (In Englsih)"
      const nameEn = pick(row, ['village_name', 'village_name_en', 'village_name_(in_english)', 'village_name_(in_englsih)', 'name_en']);
      const localityType = pick(row, ['locality_type']) || 'village';
      const rawPin = pick(row, ['pin_code', 'pincode', 'postal_code']);
      const pinCode = /^\d{6}$/.test(rawPin) ? rawPin : null;
      if (!lgdCode || !nameEn || (!talukCode && !talukName)) {
        errors.push(`Line ${lineNum}: missing taluk reference, village lgd_code, or name_en`);
        return;
      }
      if (seenCodes.has(lgdCode)) {
        duplicateCodes += 1;
        return;
      }
      seenCodes.add(lgdCode);
      normalized.push({
        stateId: state.id,
        districtCode,
        districtName,
        talukCode,
        talukName,
        lgdCode,
        nameEn,
        localityType,
        pinCode
      });
    }
  });

  return {
    type,
    totalInputRows: rows.length,
    validRows: normalized.length,
    skippedOutsideSouthIndia,
    duplicateCodes,
    errorCount: errors.length,
    errors: errors.slice(0, 25),
    normalized
  };
}

/**
 * Transactional, batched, idempotent importer returning inserted/updated/skipped/failed counts.
 */
export async function importLgdCsvRows(rows, type, { dryRun = true, pool = null, allowAllStates = false } = {}) {
  const report = validateLgdRows(rows, type, { allowAllStates });
  if (dryRun || !pool) {
    return {
      dryRun: true,
      inserted: 0,
      updated: 0,
      applied: 0,
      skipped: report.skippedOutsideSouthIndia + report.duplicateCodes,
      unresolvedParents: 0,
      failed: report.errorCount,
      ...report,
      normalized: undefined
    };
  }

  let inserted = 0;
  let updated = 0;
  let unresolvedParents = 0;
  let failed = report.errorCount;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    if (type === 'districts') {
      const [existingRows] = await conn.execute('SELECT lgd_code FROM districts');
      const existingSet = new Set(existingRows.map(x => x.lgd_code));

      for (const r of report.normalized) {
        if (r.isExternalState) {
          await conn.execute(
            `INSERT INTO states (id, lgd_code, country_code, name_en, iso_code, entity_type, source_id, active_flag)
             VALUES (?, ?, 'IN', ?, ?, 'state', 'src_lgd', 1)
             ON DUPLICATE KEY UPDATE active_flag = 1`,
            [r.stateId, r.stateLgdCode, r.stateName, r.stateIsoCode]
          );
        }
        const id = `dist_${r.stateId.replace('state_', '')}_${slugify(r.nameEn)}`;
        const isExisting = existingSet.has(r.lgdCode);
        await conn.execute(
          `INSERT INTO districts (id, state_id, lgd_code, name_en, headquarters, source_id, active_flag)
           VALUES (?, ?, ?, ?, ?, 'src_lgd', 1)
           ON DUPLICATE KEY UPDATE
             lgd_code = VALUES(lgd_code),
             headquarters = COALESCE(VALUES(headquarters), headquarters),
             source_id = 'src_lgd',
             active_flag = 1`,
          [id, r.stateId, r.lgdCode, r.nameEn, r.headquarters]
        );
        if (isExisting) updated += 1;
        else { inserted += 1; existingSet.add(r.lgdCode); }
      }
    } else if (type === 'taluks') {
      const [dRows] = await conn.execute('SELECT id, state_id, lgd_code, name_en FROM districts');
      const distByCode = new Map(dRows.map(d => [d.lgd_code, d]));
      const distByKey = new Map(dRows.map(d => [`${d.state_id}::${d.name_en.toLowerCase()}`, d]));
      const [existingRows] = await conn.execute('SELECT lgd_code FROM taluks_mandals');
      const existingSet = new Set(existingRows.map(x => x.lgd_code));

      const toWrite = [];
      for (const r of report.normalized) {
        const dist = resolveDistrict(r, distByCode, distByKey);
        if (!dist) {
          unresolvedParents += 1;
          continue;
        }
        toWrite.push([`tlk_${r.lgdCode}`, dist.id, dist.state_id, r.lgdCode, r.unitType, r.nameEn, 'src_lgd', 1]);
        if (existingSet.has(r.lgdCode)) updated += 1;
        else { inserted += 1; existingSet.add(r.lgdCode); }
      }

      for (let i = 0; i < toWrite.length; i += BATCH_SIZE) {
        const chunk = toWrite.slice(i, i + BATCH_SIZE);
        const placeholders = chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
        await conn.execute(
          `INSERT INTO taluks_mandals (id, district_id, state_id, lgd_code, unit_type, name_en, source_id, active_flag)
           VALUES ${placeholders}
           ON DUPLICATE KEY UPDATE
             district_id = VALUES(district_id),
             unit_type = VALUES(unit_type),
             name_en = VALUES(name_en),
             active_flag = 1`,
          chunk.flat()
        );
      }
    } else if (type === 'villages') {
      const [tRows] = await conn.execute('SELECT id, district_id, state_id, lgd_code, name_en FROM taluks_mandals');
      const talukByCode = new Map(tRows.map(t => [t.lgd_code, t]));
      const talukByKey = new Map(tRows.map(t => [`${t.state_id}::${t.name_en.toLowerCase()}`, t]));
      const [existingRows] = await conn.execute('SELECT lgd_code FROM villages');
      const existingSet = new Set(existingRows.map(x => x.lgd_code));

      const toWrite = [];
      for (const r of report.normalized) {
        const taluk =
          (r.talukCode && talukByCode.get(r.talukCode)) ||
          talukByKey.get(`${r.stateId}::${String(r.talukName || '').toLowerCase()}`) ||
          null;
        if (!taluk) {
          unresolvedParents += 1;
          continue;
        }
        toWrite.push([`vil_${r.lgdCode}`, taluk.id, taluk.district_id, taluk.state_id, r.lgdCode, r.localityType, r.nameEn, r.pinCode, 'src_lgd', 1]);
        if (existingSet.has(r.lgdCode)) updated += 1;
        else { inserted += 1; existingSet.add(r.lgdCode); }
      }

      for (let i = 0; i < toWrite.length; i += BATCH_SIZE) {
        const chunk = toWrite.slice(i, i + BATCH_SIZE);
        const placeholders = chunk.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
        await conn.execute(
          `INSERT INTO villages (id, taluk_id, district_id, state_id, lgd_code, locality_type, name_en, pin_code, source_id, active_flag)
           VALUES ${placeholders}
           ON DUPLICATE KEY UPDATE
             taluk_id = VALUES(taluk_id),
             district_id = VALUES(district_id),
             locality_type = VALUES(locality_type),
             name_en = VALUES(name_en),
             pin_code = COALESCE(VALUES(pin_code), pin_code),
             active_flag = 1`,
          chunk.flat()
        );
      }
    }

    await conn.commit();
  } catch (err) {
    try { await conn.rollback(); } catch {}
    failed += 1;
    throw err;
  } finally {
    conn.release();
  }

  return {
    dryRun: false,
    inserted,
    updated,
    applied: inserted + updated,
    skipped: report.skippedOutsideSouthIndia + report.duplicateCodes + unresolvedParents,
    unresolvedParents,
    failed,
    ...report,
    normalized: undefined
  };
}

// CLI execution
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  dotenv.config();
  const args = process.argv.slice(2);
  const getArg = (flag) => {
    const idx = args.indexOf(flag);
    return idx >= 0 ? args[idx + 1] : null;
  };
  const filePath = getArg('--file');
  const type = getArg('--type') || 'villages';
  const dryRun = args.includes('--dry-run');
  const allowAllStates = args.includes('--all-states');

  if (!filePath || !fs.existsSync(filePath)) {
    console.error('Usage: node importLgdLocations.js --file <path.csv|path.csv.gz> --type <districts|taluks|villages> [--dry-run] [--all-states]');
    process.exit(1);
  }

  const csvText = readCsvFileText(filePath);
  const rows = parseCsvText(csvText, { type });

  if (!dryRun) {
    await connectDB();
  }
  const pool = dryRun ? null : getDb();
  const result = await importLgdCsvRows(rows, type, { dryRun, pool, allowAllStates });
  console.log(JSON.stringify(result, null, 2));
  process.exit(0);
}
