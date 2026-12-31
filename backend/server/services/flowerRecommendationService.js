/**
 * flowerRecommendationService.js
 * Deterministic, source-grounded Flower Recommendation & Variety Comparison Engine.
 *
 * Scientific Integrity Rules:
 * - Never invents yield ranges, input costs, pesticide dosages, or profit guarantees.
 * - Unverified fields remain strictly null with honest explanatory notices.
 * - Location is OPTIONAL: South India is prioritized, and farmers without a location
 *   (or from other states added in the future) still receive safe guidance labeled
 *   `regional_check_needed`.
 */

const safeJson = (val) => {
  if (val === null || val === undefined) return null;
  if (typeof val !== 'string') return val;
  try { return JSON.parse(val); } catch { return val; }
};

const SOIL_ALIASES = {
  red_loam: ['red loam', 'red loamy'],
  sandy_loam: ['sandy loam'],
  loamy: ['loam', 'loamy', 'tropical soil', 'garden loam'],
  porous: ['porous', 'epiphytic', 'coconut husk'],
  clay: ['clay', 'submerged'],
  pond_aquatic: ['submerged', 'pond', 'aquatic']
};

const WATER_LEVEL_RANK = {
  low: 1,
  moderate: 2,
  high: 3,
  aquatic: 4
};

function inferCropWaterRank(waterText = '') {
  const w = String(waterText || '').toLowerCase();
  if (w.includes('aquatic') || w.includes('standing')) return 4;
  if (w.includes('frequent') || w.includes('high humidity')) return 3;
  if (w.includes('low to moderate')) return 1.5;
  if (w.includes('moderate')) return 2;
  return 2;
}

function isProtectedCrop(crop = {}) {
  const sun = String(crop.sunlight_req || '').toLowerCase();
  return sun.includes('protected') || sun.includes('polyhouse') || sun.includes('shade-net');
}

function matchesSoil(crop, soilType) {
  if (!soilType || soilType === 'any') return { matched: false, neutral: true };
  const terms = SOIL_ALIASES[soilType] || [soilType.replace(/_/g, ' ')];
  const soils = safeJson(crop.soil_types_json) || [];
  const haystack = (Array.isArray(soils) ? soils.join(' ') : String(soils)).toLowerCase();
  const matched = terms.some(t => haystack.includes(t));
  return { matched, neutral: false };
}

function matchesSeason(suitabilityRow, season) {
  if (!season || season === 'any') return false;
  const seasons = safeJson(suitabilityRow?.suitable_seasons_json) || [];
  const text = (Array.isArray(seasons) ? seasons.join(' ') : String(seasons)).toLowerCase();
  if (!text) return false;
  if (season === 'year_round') return text.includes('year-round') || text.includes('regular') || text.includes('continuous');
  if (season === 'kharif') return text.includes('june') || text.includes('july') || text.includes('kharif') || text.includes('november');
  if (season === 'rabi') return text.includes('october') || text.includes('november') || text.includes('december') || text.includes('rabi') || text.includes('winter');
  if (season === 'summer') return text.includes('march') || text.includes('summer');
  return false;
}

export function buildFlowerRecommendations(filters = {}, dataset = {}) {
  const {
    crops = [],
    varieties = [],
    suitability = [],
    nutrients = [],
    sources = []
  } = dataset;

  const {
    stateId = null,
    districtId = null,
    season = 'any',
    soilType = 'any',
    soilPh = null,
    waterAvailability = 'any',
    irrigationType = 'any',
    landSizeAcres = null,
    budgetLevel = 'any',
    cultivationPreference = 'any'
  } = filters || {};

  const srcById = new Map(sources.map(s => [s.id, s]));
  const hasLocation = Boolean(stateId || districtId);
  const parsedPh = soilPh !== null && soilPh !== undefined && soilPh !== '' ? Number(soilPh) : null;
  const validPh = Number.isFinite(parsedPh) && parsedPh >= 3 && parsedPh <= 10 ? parsedPh : null;

  const recommendations = [];

  for (const crop of crops) {
    const cropVarieties = varieties.filter(v => v.flower_crop_id === crop.id);
    const cropSuitRows = suitability.filter(s => s.flower_crop_id === crop.id);
    const cropNutrients = nutrients.filter(n => n.flower_crop_id === crop.id);
    const protectedOnly = isProtectedCrop(crop);

    // Filter hard mismatch on aquatic vs land crops when explicitly selected
    const cropWaterRank = inferCropWaterRank(crop.water_req_level);
    if (waterAvailability === 'aquatic' && cropWaterRank !== 4) continue;
    if (['low', 'moderate', 'high'].includes(waterAvailability) && cropWaterRank === 4) continue;
    if (cultivationPreference === 'open_field' && protectedOnly) continue;

    // Evaluate best location match
    let bestSuit = null;
    if (districtId) {
      bestSuit = cropSuitRows.find(s => s.district_id === districtId) || null;
    }
    if (!bestSuit && stateId) {
      bestSuit = cropSuitRows.find(s => s.state_id === stateId && !s.district_id) || null;
    }

    let score = 20; // Baseline neutral score so farmers without location still get useful verified info
    const whySuitable = [];
    const risksLimitations = [];

    // 1. Location suitability (0–35 pts)
    let suitabilityTier = hasLocation ? 'regional_check_needed' : 'general_reference';
    if (bestSuit) {
      suitabilityTier = bestSuit.suitability_tier || 'suitable';
      if (bestSuit.district_id && bestSuit.suitability_tier === 'highly_suitable') {
        score += 35;
        whySuitable.push('Verified high-suitability cultivation belt for your selected district.');
      } else if (bestSuit.district_id && bestSuit.suitability_tier === 'protected_only') {
        score += 26;
        whySuitable.push('Verified protected-cultivation suitability for your selected district.');
      } else if (bestSuit.suitability_tier === 'suitable' || bestSuit.suitability_tier === 'protected_only') {
        score += 22;
        whySuitable.push('State-level suitability recorded; verify taluk/village microclimate locally.');
      }
      if (bestSuit.climate_notes) whySuitable.push(bestSuit.climate_notes);
      if (bestSuit.risks_limitations) risksLimitations.push(bestSuit.risks_limitations);
    } else if (hasLocation) {
      risksLimitations.push('District-specific suitability is not yet verified in the catalog. Confirm with your local KVK or horticulture officer before large-scale planting.');
    } else {
      risksLimitations.push('No location selected — showing general verified commercial flowers. Select your state/district for tighter regional matching.');
    }

    // 2. Soil & pH (0–15 pts)
    const soilCheck = matchesSoil(crop, soilType);
    if (!soilCheck.neutral) {
      if (soilCheck.matched) {
        score += 12;
        whySuitable.push(`Compatible with ${soilType.replace(/_/g, ' ')} soil requirement.`);
      } else {
        score -= 5;
        risksLimitations.push(`Preferred soil noted as: ${(safeJson(crop.soil_types_json) || ['Well-drained loam']).join(', ')}.`);
      }
    }
    if (validPh !== null && crop.soil_ph_min !== null && crop.soil_ph_max !== null) {
      if (validPh >= Number(crop.soil_ph_min) && validPh <= Number(crop.soil_ph_max)) {
        score += 5;
        whySuitable.push(`Soil pH ${validPh} is within the documented range (${crop.soil_ph_min}–${crop.soil_ph_max}).`);
      } else {
        score -= 6;
        risksLimitations.push(`Soil pH ${validPh} is outside the documented range (${crop.soil_ph_min}–${crop.soil_ph_max}); obtain a soil test amendment plan.`);
      }
    }

    // 3. Water availability (0–10 pts)
    if (waterAvailability && waterAvailability !== 'any' && WATER_LEVEL_RANK[waterAvailability]) {
      const userWater = WATER_LEVEL_RANK[waterAvailability];
      if (Math.abs(userWater - cropWaterRank) <= 0.6) {
        score += 10;
        whySuitable.push(`Water requirement (${crop.water_req_level || 'Moderate'}) fits your availability.`);
      } else if (userWater > cropWaterRank) {
        score += 6;
      } else {
        score -= 8;
        risksLimitations.push(`Crop typically requires ${crop.water_req_level || 'moderate'} water; limited water may reduce bloom quality.`);
      }
    }

    // 4. Season fit (0–10 pts)
    if (season && season !== 'any' && bestSuit && matchesSeason(bestSuit, season)) {
      score += 10;
      whySuitable.push(`Documented planting/season window aligns with ${season.replace(/_/g, ' ')}.`);
    }

    // 5. Budget / Protected cultivation awareness (0–8 pts)
    if (protectedOnly) {
      if (budgetLevel === 'low') {
        score -= 10;
        risksLimitations.push('Typically requires polyhouse/shade-net infrastructure (higher upfront capital cost).');
      } else if (budgetLevel === 'high' || cultivationPreference === 'protected') {
        score += 8;
        whySuitable.push('Matches protected cultivation preference / higher capital capacity.');
      }
    } else if (budgetLevel === 'low' && crop.commercial_flag) {
      score += 5;
      whySuitable.push('Open-field cultivation option without mandatory polyhouse infrastructure.');
    }

    // 6. Irrigation bonus
    if (irrigationType && irrigationType !== 'any') {
      if (irrigationType === 'drip' || irrigationType === 'protected_drip') {
        score += 3;
      } else if (irrigationType === 'rainfed' && cropWaterRank >= 2) {
        risksLimitations.push('Purely rainfed conditions increase dry-spell stress risk; supplemental irrigation is advised.');
      }
    }

    // 7. Data confidence bonus (0–10 pts)
    if (crop.confidence_level === 'verified') score += 8;
    else if (crop.confidence_level === 'provisional') score += 4;
    if (cropNutrients.length > 0) score += 2;

    const clampedScore = Math.max(0, Math.min(100, Math.round(score)));

    // Choose representative variety (prefer suitability-linked variety or GI-tagged / first)
    const primaryVariety =
      (bestSuit?.variety_id && cropVarieties.find(v => v.id === bestSuit.variety_id)) ||
      cropVarieties.find(v => v.is_gi_tagged) ||
      cropVarieties[0] ||
      null;

    const primaryNutrient =
      (primaryVariety && cropNutrients.find(n => n.variety_id === primaryVariety.id)) ||
      cropNutrients[0] ||
      null;

    const recSourceIds = [...new Set([crop.source_id, bestSuit?.source_id, primaryVariety?.source_id, primaryNutrient?.source_id].filter(Boolean))];
    const recSources = recSourceIds.map(id => srcById.get(id)).filter(Boolean);

    const seasons = bestSuit ? (safeJson(bestSuit.suitable_seasons_json) || []) : [];
    const marketHubs = bestSuit ? (safeJson(bestSuit.market_hubs_json) || []) : [];

    recommendations.push({
      flowerCropId: crop.id,
      slug: crop.slug,
      category: crop.category,
      commonNameEn: crop.common_name_en,
      scientificName: crop.scientific_name,
      localNames: {
        ta: crop.name_ta,
        kn: crop.name_kn,
        te: crop.name_te,
        ml: crop.name_ml,
        hi: crop.name_hi,
        tanglish: crop.name_tanglish
      },
      variety: primaryVariety ? {
        id: primaryVariety.id,
        name: primaryVariety.variety_name,
        isGiTagged: Boolean(primaryVariety.is_gi_tagged),
        giRegion: primaryVariety.gi_region || null,
        spacingRowCm: primaryVariety.spacing_row_cm ?? null,
        spacingPlantCm: primaryVariety.spacing_plant_cm ?? null,
        floweringPeriod: primaryVariety.flowering_period || null,
        harvestingNotes: primaryVariety.harvesting_notes || null,
        marketSuitability: primaryVariety.market_suitability || null
      } : null,
      availableVarietyCount: cropVarieties.length,
      matchScore: clampedScore,
      suitabilityTier,
      confidenceLevel: crop.confidence_level,
      whySuitable: whySuitable.length > 0 ? whySuitable : ['Documented commercial/local South Indian flower crop; check local soil and climate fit.'],
      plantingSeason: seasons.length > 0 ? seasons.join(', ') : null,
      soilRequirements: safeJson(crop.soil_types_json) || [],
      soilPhRange: (crop.soil_ph_min !== null && crop.soil_ph_max !== null) ? `${crop.soil_ph_min}–${crop.soil_ph_max}` : null,
      waterRequirements: crop.water_req_level || null,
      sunlightRequirements: crop.sunlight_req || null,
      fertilizerSummary: primaryNutrient ? {
        basisUnit: primaryNutrient.basis_unit,
        nKg: primaryNutrient.n_kg,
        p2o5Kg: primaryNutrient.p2o5_kg,
        k2oKg: primaryNutrient.k2o_kg,
        organicManureQty: primaryNutrient.organic_manure_qty,
        organicManureUnit: primaryNutrient.organic_manure_unit,
        note: safeJson(primaryNutrient.commercial_product_examples_json)?.note || null,
        soilTestNote: primaryNutrient.soil_test_required_note || null,
        confidenceLevel: primaryNutrient.confidence_level
      } : null,
      cultivationDuration: (primaryVariety?.crop_duration_days_min || primaryVariety?.crop_duration_days_max)
        ? `${primaryVariety.crop_duration_days_min || '?'}–${primaryVariety.crop_duration_days_max || '?'} days`
        : null,
      // Strictly never fabricate cost or yield estimates!
      estimatedInputCost: null,
      estimatedInputCostNote: 'Not yet verified for this region — request local cost sheet from KVK or horticulture department.',
      expectedYieldRange: (primaryVariety?.yield_range_min !== null && primaryVariety?.yield_range_min !== undefined)
        ? {
            min: primaryVariety.yield_range_min,
            max: primaryVariety.yield_range_max,
            unit: primaryVariety.yield_unit,
            conditions: primaryVariety.yield_conditions
          }
        : null,
      expectedYieldNote: 'Yields depend heavily on variety, soil, irrigation, weather, and management; no yield or profit is guaranteed.',
      marketConsiderations: {
        suitability: primaryVariety?.market_suitability || null,
        hubs: marketHubs
      },
      risksLimitations,
      sources: recSources.map(s => ({ id: s.id, orgCode: s.org_code, title: s.title, url: s.url }))
    });
  }

  recommendations.sort((a, b) => b.matchScore - a.matchScore || a.commonNameEn.localeCompare(b.commonNameEn));

  return {
    locationProvided: hasLocation,
    landSizeAcres: landSizeAcres ? Number(landSizeAcres) : null,
    count: recommendations.length,
    disclaimer: 'Recommendations are educational and source-grounded. No yield, market price, or profit is guaranteed. Always verify with your district KVK or Horticulture Department and perform soil testing before investment.',
    recommendations
  };
}

export function buildVarietyComparison(varietyIds = [], dataset = {}) {
  const { crops = [], varieties = [], suitability = [], nutrients = [], sources = [] } = dataset;
  const cropById = new Map(crops.map(c => [c.id, c]));
  const srcById = new Map(sources.map(s => [s.id, s]));
  const uniqueIds = [...new Set(varietyIds.map(String).filter(Boolean))];

  const items = [];
  const notFound = [];

  for (const vid of uniqueIds) {
    const v = varieties.find(row => row.id === vid);
    if (!v) {
      notFound.push(vid);
      continue;
    }
    const crop = cropById.get(v.flower_crop_id) || {};
    const vSuit = suitability.filter(s => s.flower_crop_id === v.flower_crop_id && (!s.variety_id || s.variety_id === v.id));
    const vNut = nutrients.find(n => n.variety_id === v.id) || nutrients.find(n => n.flower_crop_id === v.flower_crop_id && !n.variety_id) || null;
    const src = srcById.get(v.source_id || crop.source_id) || null;

    items.push({
      varietyId: v.id,
      varietyName: v.variety_name,
      isGiTagged: Boolean(v.is_gi_tagged),
      giRegion: v.gi_region || null,
      flowerCropId: crop.id || v.flower_crop_id,
      slug: crop.slug || null,
      category: crop.category || null,
      commonNameEn: crop.common_name_en || null,
      scientificName: v.scientific_override || crop.scientific_name || null,
      localNames: {
        ta: crop.name_ta || null,
        kn: crop.name_kn || null,
        te: crop.name_te || null,
        ml: crop.name_ml || null,
        hi: crop.name_hi || null,
        tanglish: crop.name_tanglish || null
      },
      spacing: (v.spacing_row_cm && v.spacing_plant_cm) ? `${v.spacing_row_cm} × ${v.spacing_plant_cm} cm` : null,
      plantingMaterial: v.planting_material_info || null,
      sunlight: crop.sunlight_req || null,
      water: crop.water_req_level || null,
      soilTypes: safeJson(crop.soil_types_json) || [],
      soilPhRange: (crop.soil_ph_min !== null && crop.soil_ph_max !== null) ? `${crop.soil_ph_min}–${crop.soil_ph_max}` : null,
      floweringPeriod: v.flowering_period || null,
      harvestingNotes: v.harvesting_notes || null,
      marketSuitability: v.market_suitability || null,
      yieldRange: (v.yield_range_min !== null && v.yield_range_min !== undefined)
        ? `${v.yield_range_min}–${v.yield_range_max} ${v.yield_unit || ''}`.trim()
        : null,
      nutrientSchedule: vNut ? {
        basisUnit: vNut.basis_unit,
        nKg: vNut.n_kg,
        p2o5Kg: vNut.p2o5_kg,
        k2oKg: vNut.k2o_kg,
        organicManure: vNut.organic_manure_qty ? `${vNut.organic_manure_qty} ${vNut.organic_manure_unit || ''}`.trim() : null,
        note: safeJson(vNut.commercial_product_examples_json)?.note || null
      } : null,
      suitableDistrictsCount: vSuit.filter(s => s.district_id).length,
      suitableStatesCount: new Set(vSuit.map(s => s.state_id)).size,
      confidenceLevel: v.confidence_level || crop.confidence_level || 'provisional',
      source: src ? { id: src.id, orgCode: src.org_code, title: src.title, url: src.url } : null
    });
  }

  return { items, notFound };
}
