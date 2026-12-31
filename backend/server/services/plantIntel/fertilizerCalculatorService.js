/**
 * fertilizerCalculatorService.js
 * Phase 6: Deterministic Scientific Land Area & Fertilizer Calculator.
 *
 * Strict Scientific Integrity Rules:
 * - Exact unit conversions (sqft, cents, acres, hectares).
 * - Scales nutrient quantities STRICTLY by the source's `basis_unit`:
 *     * `per_plant`   -> multiplies by calculated plant population (NEVER blindly by area!)
 *     * `per_hectare` -> multiplies by normalizedHectares
 *     * `per_acre`    -> multiplies by normalizedAcres
 * - Clearly separates elemental nutrients (N, P2O5, K2O kg) from mathematical
 *   commercial straight-fertilizer equivalents (Urea 46% N, SSP 16% P2O5, MOP 60% K2O).
 * - Never invents nutrient schedules, input costs, or irrigation volumes when unverified.
 * - Flags recommendations as PROVISIONAL whenever soil test data is not provided.
 */

const SQFT_PER_ACRE = 43560;
const CENTS_PER_ACRE = 100;
const HECTARES_PER_ACRE = 0.40468564224;
const SQM_PER_ACRE = 4046.8564224;

// Standard textbook nutrient concentrations for straight fertilizers (mathematical conversion only)
const UREA_N_FRACTION = 0.46;
const SSP_P2O5_FRACTION = 0.16;
const MOP_K2O_FRACTION = 0.60;

const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const round3 = (n) => Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;

const formatTotalManureUnit = (rawUnit = 'kg') => {
  const cleaned = String(rawUnit || 'kg')
    .replace(/\s*\/\s*(ha|hectare|hectares|acre|acres|plant|plants)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || 'kg';
};

export function convertArea(value, unit = 'acres') {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Land area must be a positive number greater than 0.');
  }
  if (num > 100000) {
    throw new Error('Land area value is unusually large; please check the unit.');
  }

  const u = String(unit || '').toLowerCase().trim();
  let acres;
  if (u === 'acres' || u === 'acre' || u === 'ac') {
    acres = num;
  } else if (u === 'hectares' || u === 'hectare' || u === 'ha') {
    acres = num / HECTARES_PER_ACRE;
  } else if (u === 'cents' || u === 'cent') {
    acres = num / CENTS_PER_ACRE;
  } else if (u === 'sqft' || u === 'sq_ft' || u === 'square_feet') {
    acres = num / SQFT_PER_ACRE;
  } else {
    throw new Error(`Unsupported land area unit "${unit}". Use sqft, cents, acres, or hectares.`);
  }

  return {
    inputValue: num,
    inputUnit: u,
    acres: round3(acres),
    hectares: round3(acres * HECTARES_PER_ACRE),
    cents: round2(acres * CENTS_PER_ACRE),
    sqft: Math.round(acres * SQFT_PER_ACRE),
    sqm: round2(acres * SQM_PER_ACRE)
  };
}

export function calculateFertilizerPlan({
  areaValue,
  areaUnit = 'acres',
  crop,
  variety = null,
  nutrientRecommendation = null,
  source = null,
  spacingRowCm = null,
  spacingPlantCm = null,
  cropAgeStage = '',
  irrigationType = 'basin',
  soilType = '',
  soilPh = null,
  soilTestProvided = false,
  soilTestNotes = ''
}) {
  if (!crop) {
    throw new Error('A valid flower crop is required for calculation.');
  }

  const area = convertArea(areaValue, areaUnit);

  const rowCm = Number(spacingRowCm || variety?.spacing_row_cm || 0);
  const plantCm = Number(spacingPlantCm || variety?.spacing_plant_cm || 0);
  const hasSpacing = Number.isFinite(rowCm) && rowCm > 0 && Number.isFinite(plantCm) && plantCm > 0;
  if ((spacingRowCm || spacingPlantCm) && (!hasSpacing || rowCm > 1000 || plantCm > 1000)) {
    throw new Error('Spacing values must be positive numbers between 1 and 1000 cm.');
  }

  const plantAreaSqm = hasSpacing ? (rowCm / 100) * (plantCm / 100) : null;
  const approxPlantPopulation = plantAreaSqm ? Math.floor(area.sqm / plantAreaSqm) : null;

  const isProvisional = !soilTestProvided;
  const assumptions = [
    '1 acre = 100 cents = 43,560 sq.ft = 0.4047 hectares (4,046.86 sq.m).',
    hasSpacing
      ? `Plant population estimated geometrically from ${rowCm} cm × ${plantCm} cm spacing without subtracting field bunds/pathways (~5–10% allowance advised).`
      : 'Plant spacing not provided/verified for this variety; plant population could not be calculated.',
    isProvisional
      ? 'PROVISIONAL: No soil test report supplied. Always adjust final doses using your district Soil Health Card.'
      : 'Farmer indicated soil test data is available; verify final adjustment with local KVK agronomist.'
  ];

  const parsedPh = soilPh !== null && soilPh !== undefined && soilPh !== '' ? Number(soilPh) : null;
  if (parsedPh !== null && (!Number.isFinite(parsedPh) || parsedPh < 3 || parsedPh > 10)) {
    throw new Error('Soil pH must be a number between 3.0 and 10.0.');
  }
  if (Number.isFinite(parsedPh) && crop.soil_ph_min !== null && crop.soil_ph_max !== null) {
    if (parsedPh < Number(crop.soil_ph_min) || parsedPh > Number(crop.soil_ph_max)) {
      assumptions.push(`Soil pH ${parsedPh} is outside the documented range (${crop.soil_ph_min}–${crop.soil_ph_max}); lime/gypsum/organic amendments require soil test confirmation.`);
    }
  }

  let nutrientBreakdown = null;
  let commercialEquivalents = null;
  let organicManure = null;
  let splitSchedule = null;
  let scalingBasisNote = null;

  if (nutrientRecommendation && (nutrientRecommendation.n_kg !== null || nutrientRecommendation.p2o5_kg !== null || nutrientRecommendation.k2o_kg !== null)) {
    const basis = String(nutrientRecommendation.basis_unit || '').toLowerCase();
    let multiplier = null;

    if (basis === 'per_plant') {
      if (!approxPlantPopulation) {
        scalingBasisNote = 'Official recommendation is per plant. Enter valid row & plant spacing (cm) to calculate total field requirement.';
      } else {
        multiplier = approxPlantPopulation;
        scalingBasisNote = `Scaled strictly by plant count (${approxPlantPopulation.toLocaleString('en-IN')} plants × per-plant recommendation).`;
      }
    } else if (basis === 'per_hectare') {
      multiplier = area.hectares;
      scalingBasisNote = `Scaled strictly by area (${area.hectares} ha × per-hectare recommendation).`;
    } else if (basis === 'per_acre') {
      multiplier = area.acres;
      scalingBasisNote = `Scaled strictly by area (${area.acres} acres × per-acre recommendation).`;
    } else {
      scalingBasisNote = 'Basis unit unavailable; showing raw reference values only.';
    }

    const baseN = Number(nutrientRecommendation.n_kg ?? 0);
    const baseP = Number(nutrientRecommendation.p2o5_kg ?? 0);
    const baseK = Number(nutrientRecommendation.k2o_kg ?? 0);

    if (multiplier !== null) {
      const totalN = round2(baseN * multiplier);
      const totalP = round2(baseP * multiplier);
      const totalK = round2(baseK * multiplier);

      nutrientBreakdown = {
        basisUnit: basis,
        perBasisUnit: { nKg: baseN, p2o5Kg: baseP, k2oKg: baseK },
        totalElementalKg: { nKg: totalN, p2o5Kg: totalP, k2oKg: totalK }
      };

      // Clearly distinguish elemental nutrients vs straight-fertilizer mathematical equivalents
      commercialEquivalents = {
        note: 'Mathematical equivalent ONLY using straight fertilizers (Urea 46% N, SSP 16% P₂O₅, MOP 60% K₂O). Confirm product availability and complex/DAP alternatives with KVK.',
        ureaKg: totalN > 0 ? round2(totalN / UREA_N_FRACTION) : 0,
        sspKg: totalP > 0 ? round2(totalP / SSP_P2O5_FRACTION) : 0,
        mopKg: totalK > 0 ? round2(totalK / MOP_K2O_FRACTION) : 0
      };

      if (nutrientRecommendation.organic_manure_qty !== null && nutrientRecommendation.organic_manure_qty !== undefined) {
        const baseOrg = Number(nutrientRecommendation.organic_manure_qty);
        organicManure = {
          basisUnit: basis,
          totalQty: round2(baseOrg * multiplier),
          unit: formatTotalManureUnit(nutrientRecommendation.organic_manure_unit || 'kg')
        };
      }
    } else {
      nutrientBreakdown = {
        basisUnit: basis,
        perBasisUnit: { nKg: baseN, p2o5Kg: baseP, k2oKg: baseK },
        totalElementalKg: null
      };
    }

    const rawSplit = nutrientRecommendation.split_schedule_json;
    if (rawSplit) {
      splitSchedule = typeof rawSplit === 'string' ? (() => { try { return JSON.parse(rawSplit); } catch { return rawSplit; } })() : rawSplit;
    }
  } else {
    scalingBasisNote = 'No verified university NPK schedule is loaded yet for this crop/variety. Perform a soil test and consult your district KVK or Horticulture Department.';
  }

  return {
    crop: {
      id: crop.id,
      slug: crop.slug,
      commonNameEn: crop.common_name_en,
      scientificName: crop.scientific_name
    },
    variety: variety ? {
      id: variety.id,
      name: variety.variety_name
    } : null,
    area,
    spacing: hasSpacing ? { rowCm, plantCm, plantAreaSqm: round3(plantAreaSqm) } : null,
    approxPlantPopulation,
    plantingMaterialInfo: variety?.planting_material_info || null,
    irrigationType,
    soilType: soilType || null,
    soilPh: Number.isFinite(parsedPh) ? parsedPh : null,
    cropAgeStage: cropAgeStage || nutrientRecommendation?.crop_age_stage || null,
    isProvisional,
    soilTestProvided: Boolean(soilTestProvided),
    soilTestNotes: soilTestNotes || null,
    scalingBasisNote,
    nutrientBreakdown,
    commercialEquivalents,
    organicManure,
    splitSchedule,
    // Strictly never invent irrigation litres or market costs!
    irrigationRequirementNote: 'Exact irrigation volume depends on local ET₀, soil water-holding capacity, and rainfall. Not estimated without local weather/soil data.',
    estimatedInputCost: null,
    estimatedInputCostNote: 'Not yet verified — local seed, manure, and fertilizer prices vary by district.',
    source: source ? {
      id: source.id,
      orgCode: source.org_code,
      title: source.title,
      url: source.url
    } : null,
    assumptions
  };
}
