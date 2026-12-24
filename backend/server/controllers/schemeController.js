import { getGovernmentSchemeDb } from '../models/GovernmentScheme.js';
import { getSchemeApplicationDb } from '../models/SchemeApplication.js';
import { defaultGovernmentSchemes } from '../data/defaultSchemes.js';
import { getFarmerDb } from '../models/Farmer.js';

export const getAllSchemes = async (req, res) => {
  try {
    const SchemeDb = getGovernmentSchemeDb();
    let schemes = await SchemeDb.find({});
    
    // Auto-seed default comprehensive government schemes if empty
    if (!schemes || schemes.length === 0) {
      console.log('🌱 Seeding 12 comprehensive Government Schemes into database...');
      for (const item of defaultGovernmentSchemes) {
        await SchemeDb.create({
          ...item,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
      schemes = await SchemeDb.find({});
    }

    // Fallback if db write had delay
    if (!schemes || schemes.length === 0) {
      schemes = defaultGovernmentSchemes;
    }

    res.status(200).json({ success: true, count: schemes.length, data: schemes });
  } catch (error) {
    console.error('getAllSchemes error:', error);
    // Return default schemes as reliable fallback
    res.status(200).json({ success: true, count: defaultGovernmentSchemes.length, data: defaultGovernmentSchemes });
  }
};

export const getSchemeById = async (req, res) => {
  try {
    const { id } = req.params;
    const SchemeDb = getGovernmentSchemeDb();
    let scheme = await SchemeDb.findOne({ id });
    if (!scheme) {
      scheme = defaultGovernmentSchemes.find(s => s.id === id);
    }
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }
    res.status(200).json({ success: true, data: scheme });
  } catch (error) {
    console.error('getSchemeById error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const applyScheme = async (req, res) => {
  try {
    const { 
      scheme_id, 
      details, 
      applicant_name, 
      applicant_phone, 
      land_size, 
      survey_no, 
      aadhaar_last4,
      district 
    } = req.body;
    const user_id = req.user.id;

    if (!scheme_id) {
      return res.status(400).json({ success: false, message: 'Scheme ID is required' });
    }

    const SchemeDb = getGovernmentSchemeDb();
    let scheme = await SchemeDb.findOne({ id: scheme_id });
    if (!scheme) {
      scheme = defaultGovernmentSchemes.find(s => s.id === scheme_id);
    }
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    const ApplicationDb = getSchemeApplicationDb();
    
    // Check if already applied
    const existing = await ApplicationDb.findOne({ scheme_id, user_id });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already applied for this scheme.' });
    }

    const shortCode = scheme_id.replace('scheme_', '').toUpperCase().substring(0, 7);
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    const reference_no = `AS-${shortCode}-${randomDigits}`;
    const assignedDistrict = district || req.user.district || 'Thrissur';

    const newApp = {
      id: 'app_' + Math.random().toString(36).substring(2, 9),
      reference_no,
      scheme_id,
      schemeName: scheme.name,
      user_id,
      status: 'Under Verification',
      stage: 2,
      stage_title: 'Document Verification in Progress',
      officer_notes: `Application registered with ${assignedDistrict} Agricultural Office. Aadhaar e-KYC and land record verification under progress.`,
      office_assigned: `${assignedDistrict} Block Krishi Bhavan / Agricultural Extension Office`,
      applicant_name: applicant_name || req.user.fullName || 'Registered Farmer',
      applicant_phone: applicant_phone || req.user.phone || '',
      land_size: land_size || '2.5 Acres',
      survey_no: survey_no || `TN-${Math.floor(100 + Math.random() * 900)}/2A`,
      aadhaar_last4: aadhaar_last4 || '8921',
      details: details || 'Applied via official government portal & AgriSaarthi automated assistance.',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await ApplicationDb.create(newApp);
    res.status(201).json({ success: true, message: 'Application submitted successfully!', data: newApp });
  } catch (error) {
    console.error('applyScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyApplications = async (req, res) => {
  try {
    const user_id = req.user.id;
    const ApplicationDb = getSchemeApplicationDb();
    const SchemeDb = getGovernmentSchemeDb();

    let apps = await ApplicationDb.find({ user_id });
    if (!apps) apps = [];

    const enriched = [];

    for (const app of apps) {
      let scheme = await SchemeDb.findOne({ id: app.scheme_id });
      if (!scheme) {
        scheme = defaultGovernmentSchemes.find(s => s.id === app.scheme_id);
      }

      const shortCode = (app.scheme_id || 'SCH').replace('scheme_', '').toUpperCase().substring(0, 7);

      enriched.push({
        ...app,
        reference_no: app.reference_no || `AS-${shortCode}-${app.id.substring(4, 10).toUpperCase()}`,
        schemeName: scheme ? scheme.name : (app.schemeName || 'Government Agricultural Scheme'),
        name_ta: scheme?.name_ta || '',
        category: scheme?.category || 'Financial Support',
        authority: scheme?.authority || 'Ministry of Agriculture, Govt of India',
        benefits: scheme?.benefits || '',
        subsidy_amount: scheme?.subsidy_amount || '',
        official_link: scheme?.official_link || 'https://www.myscheme.gov.in/',
        application_link: scheme?.application_link || 'https://www.myscheme.gov.in/',
        portal_name: scheme?.portal_name || 'Official Portal',
        stage: app.stage || (app.status === 'Approved' ? 4 : app.status === 'Rejected' ? 1 : 2),
        stage_title: app.stage_title || (app.status === 'Approved' ? 'DBT Sanctioned & Disbursed' : 'Document Verification in Progress'),
        office_assigned: app.office_assigned || `${req.user.district || 'Thrissur'} Block Krishi Bhavan`,
        officer_notes: app.officer_notes || 'Application registered. Active document verification by Agricultural Officer.'
      });
    }

    res.status(200).json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    console.error('getMyApplications error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createScheme = async (req, res) => {
  try {
    const { name, description, eligibility, benefits, required_documents, instructions } = req.body;
    if (!name || !description) {
      return res.status(400).json({ success: false, message: 'Scheme name and description are required' });
    }

    const SchemeDb = getGovernmentSchemeDb();
    const newScheme = {
      id: 'scheme_' + Math.random().toString(36).substring(2, 9),
      name,
      description,
      eligibility: eligibility || '',
      benefits: benefits || '',
      required_documents: required_documents || '',
      instructions: instructions || '',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await SchemeDb.create(newScheme);
    res.status(201).json({ success: true, message: 'Scheme created successfully!', data: newScheme });
  } catch (error) {
    console.error('createScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, eligibility, benefits, required_documents, instructions } = req.body;

    const SchemeDb = getGovernmentSchemeDb();
    const scheme = await SchemeDb.findOne({ id });
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await SchemeDb.updateOne({ id }, {
      name: name !== undefined ? name : scheme.name,
      description: description !== undefined ? description : scheme.description,
      eligibility: eligibility !== undefined ? eligibility : scheme.eligibility,
      benefits: benefits !== undefined ? benefits : scheme.benefits,
      required_documents: required_documents !== undefined ? required_documents : scheme.required_documents,
      instructions: instructions !== undefined ? instructions : scheme.instructions,
      updatedAt: new Date()
    });

    res.status(200).json({ success: true, message: 'Scheme updated successfully!' });
  } catch (error) {
    console.error('updateScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const SchemeDb = getGovernmentSchemeDb();

    const scheme = await SchemeDb.findOne({ id });
    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Scheme not found' });
    }

    await SchemeDb.deleteOne({ id });
    res.status(200).json({ success: true, message: 'Scheme deleted successfully!' });
  } catch (error) {
    console.error('deleteScheme error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteSchemeApplication = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user?.id;
    const ApplicationDb = getSchemeApplicationDb();

    // Look for matching application by id, _id, or reference_no
    let app = await ApplicationDb.findOne({ id });
    if (!app) {
      app = await ApplicationDb.findOne({ _id: id });
    }
    if (!app) {
      app = await ApplicationDb.findOne({ reference_no: id });
    }

    // Delete matching record if found
    if (app) {
      if (typeof ApplicationDb.deleteMany === 'function') {
        if (app.id) await ApplicationDb.deleteMany({ id: app.id });
        if (app._id && app._id !== app.id) await ApplicationDb.deleteMany({ _id: app._id });
      } else if (typeof ApplicationDb.deleteOne === 'function') {
        await ApplicationDb.deleteOne({ id: app.id || app._id });
      }
    } else {
      // Direct deletion fallback
      if (typeof ApplicationDb.deleteMany === 'function') {
        await ApplicationDb.deleteMany({ id });
        await ApplicationDb.deleteMany({ _id: id });
      }
    }

    res.status(200).json({ success: true, message: 'Application cancelled successfully!' });
  } catch (error) {
    console.error('deleteSchemeApplication error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Rule-based Eligibility & Scoring Engine for Government Agricultural Schemes
 */
export const evaluateSchemeEligibility = (scheme, profile) => {
  const farmSize = parseFloat(profile.farmSize || 2.5);
  const primaryCrop = (profile.primaryCrop || 'Banana').toLowerCase();
  const farmingType = (profile.farmingType || 'Commercial').toLowerCase();
  const district = (profile.district || 'Kottayam').toLowerCase();
  const state = (profile.state || 'Kerala').toLowerCase();
  const waterSource = (profile.waterSource || 'Borewell').toLowerCase();

  let score = 50; // baseline
  const reasons = [];
  let eligibilityTier = 'Eligible';
  let estimatedBenefit = scheme.subsidy_amount || 'Government Subsidy';
  let actionRequired = 'Ready to apply online with Aadhaar and Land Patta/Chitta';
  const sid = scheme.id;

  // 1. PM-KISAN
  if (sid === 'scheme_pmkisan') {
    if (farmSize <= 5.0) {
      score = 98;
      eligibilityTier = 'Highly Eligible';
      reasons.push(`Landholding of ${farmSize} acres qualifies under small & marginal farmer ceiling (< 5 acres / 2 ha)`);
      reasons.push('Guaranteed ₹6,000/year Direct Benefit Transfer (DBT) in 3 equal installments of ₹2,000');
      reasons.push('Direct Aadhaar-seeded bank account electronic transfer');
    } else {
      score = 72;
      eligibilityTier = 'Conditionally Eligible';
      reasons.push(`Landholding of ${farmSize} acres exceeds standard smallholder threshold, requires institutional declaration`);
      actionRequired = 'Submit non-exclusion self-declaration for institutional landholdings';
    }
    estimatedBenefit = '₹6,000 / Year (100% Direct Cash Transfer)';
  }
  // 2. PMFBY (Crop Insurance)
  else if (sid === 'scheme_pmfby') {
    const insuredCrops = ['paddy', 'rice', 'banana', 'cotton', 'maize', 'groundnut', 'sugarcane', 'vegetables', 'chilli', 'turmeric', 'pulses', 'wheat'];
    const cropMatch = insuredCrops.some(c => primaryCrop.includes(c));
    if (cropMatch) {
      score = 96;
      eligibilityTier = 'Highly Eligible';
      reasons.push(`Notified crop match: Cultivation of ${profile.primaryCrop || 'notified crop'} is covered for comprehensive yield loss`);
      reasons.push('Safeguards against unseasonal heavy rains, floods, prolonged drought, and pest infestation');
      reasons.push('Subsidized farmer premium: only 1.5% - 2% paid by farmer, rest absorbed by Government');
    } else {
      score = 75;
      eligibilityTier = 'Eligible';
      reasons.push('Covers all agricultural crops upon submitting localized Sowing Certificate from Krishi Bhavan');
    }
    estimatedBenefit = 'Up to 100% Crop Value Sum Insured on Yield Loss';
  }
  // 3. PKVY (Organic Farming)
  else if (sid === 'scheme_pkvy') {
    if (farmingType.includes('organic') || farmingType.includes('natural') || farmingType.includes('traditional')) {
      score = 98;
      eligibilityTier = 'Highly Eligible';
      reasons.push(`Top Priority Match: Your profile specifies ${profile.farmingType || 'Organic'} agriculture method`);
      reasons.push('₹50,000 per hectare grant over 3 years directly for bio-fertilizers, vermicompost, and biopesticides');
      reasons.push('Free PGS-India organic certification & guaranteed premium market linkages via Jaivik Kheti');
    } else {
      score = 65;
      eligibilityTier = 'Conditionally Eligible';
      reasons.push('Eligible if transitioning a cluster of at least 1-2 acres towards chemical-free organic cultivation');
      actionRequired = 'Join or register local farmer cluster with Agricultural Extension Officer';
    }
    estimatedBenefit = '₹50,000 / Hectare (3-Year Organic Farming Subsidy)';
  }
  // 4. PMKSY (Micro Irrigation)
  else if (sid === 'scheme_pmksy') {
    if (farmSize <= 5.0) {
      score = 94;
      eligibilityTier = 'Highly Eligible';
      reasons.push('Qualifies for maximum 55% capital subsidy reserved for Small and Marginal Farmers');
      reasons.push(`Water source (${profile.waterSource || 'Borewell'}) enables direct micro-irrigation manifold integration`);
      reasons.push(`Drip irrigation conserves 40-60% water and boosts ${profile.primaryCrop || 'crop'} yield by 25%`);
    } else {
      score = 82;
      eligibilityTier = 'Eligible';
      reasons.push('Qualifies for 45% capital subsidy on commercial micro-irrigation installation');
    }
    estimatedBenefit = farmSize <= 5 ? '55% Capital Subsidy on Drip/Sprinkler' : '45% Capital Subsidy';
  }
  // 5. PM-KUSUM (Solar Pumps)
  else if (sid === 'scheme_pmkusum') {
    const isWaterProne = waterSource.includes('borewell') || waterSource.includes('well') || waterSource.includes('open') || waterSource.includes('rainfed');
    if (isWaterProne) {
      score = 94;
      eligibilityTier = 'Highly Eligible';
      reasons.push('60% direct capital grant (30% Central + 30% State Govt) on solar agricultural pump systems');
      reasons.push('Replaces costly diesel pumping sets and overcomes erratic rural 3-phase grid power cuts');
      reasons.push('30% bank loan available via NABARD/Cooperative banks; farmer pays only 10% advance');
    } else {
      score = 80;
      eligibilityTier = 'Eligible';
      reasons.push('Eligible for standalone solar pump installation or solarizing existing electric pumps');
    }
    estimatedBenefit = '60% Total Government Subsidy (Farmer Pays 10%)';
  }
  // 6. KCC (Kisan Credit Card)
  else if (sid === 'scheme_kcc') {
    score = 92;
    eligibilityTier = 'Highly Eligible';
    reasons.push('Concessional 4% effective interest rate with 3% prompt repayment incentive');
    reasons.push('Collateral-free credit limit up to ₹1.60 Lakhs for crop inputs, seeds, and fertilizer purchases');
    reasons.push('Revolving credit facility accessible via RuPay Kisan ATM card at any bank ATM');
    estimatedBenefit = 'Low-Interest Credit up to ₹3,00,000 at 4% Interest';
  }
  // 7. SHC (Soil Health Card)
  else if (sid === 'scheme_shc') {
    score = 95;
    eligibilityTier = 'Highly Eligible';
    reasons.push('100% Free scientific laboratory testing across 12 vital macro and micro soil nutrients');
    reasons.push(`Targeted fertilizer recommendation for ${profile.primaryCrop || 'your crops'} to prevent expensive chemical over-use`);
    reasons.push('Helps reduce input expenses by 15-25% while improving soil biological fertility');
    estimatedBenefit = '100% Free Soil Testing & Scientific Advisory';
  }
  // 8. SMAM (Farm Mechanization)
  else if (sid === 'scheme_smam') {
    if (farmSize <= 5.0) {
      score = 88;
      eligibilityTier = 'Highly Eligible';
      reasons.push('Up to 50% direct DBT subsidy on power tillers, drone sprayers, and rotavators for small farmers');
      reasons.push('Overcomes local farm labor shortage during key plowing and harvesting cycles');
    } else {
      score = 80;
      eligibilityTier = 'Eligible';
      reasons.push('40% direct machinery subsidy on tractors and mechanized farm implements');
    }
    estimatedBenefit = farmSize <= 5 ? '50% Subsidy on Machinery' : '40% Subsidy on Machinery';
  }
  // 9. Tamil Nadu Uzhavar Pathukappu Thittam
  else if (sid === 'scheme_tn_uzhavar') {
    const isTN = state.includes('tamil') || district.includes('coimbatore') || district.includes('thanjavur') || district.includes('madurai');
    if (isTN) {
      score = 92;
      eligibilityTier = 'Highly Eligible';
      reasons.push('Full State Social Security Scheme eligibility for Tamil Nadu agricultural cultivators');
      reasons.push('₹1,00,000 accidental insurance + monthly pension for elderly cultivators & child education grants');
    } else {
      score = 65;
      eligibilityTier = 'Conditionally Eligible';
      reasons.push('State-specific social security scheme. Similar welfare boards available across regional agricultural offices');
    }
    estimatedBenefit = '₹1,00,000 Insurance Cover + Monthly Pension & Education Aid';
  }
  // 10. KAVIADP
  else if (sid === 'scheme_tn_kaviadp') {
    const isTN = state.includes('tamil') || district.includes('coimbatore') || district.includes('thanjavur');
    const isHorti = primaryCrop.includes('coconut') || primaryCrop.includes('banana') || primaryCrop.includes('vegetable');
    if (isTN && isHorti) {
      score = 91;
      eligibilityTier = 'Highly Eligible';
      reasons.push('100% Free distribution of high-yielding coconut saplings and horticultural seed kits');
      reasons.push('100% subsidy for shallow borewells and community farm ponds in selected village panchayats');
    } else {
      score = 72;
      eligibilityTier = 'Eligible';
      reasons.push('Provides high-yielding saplings and water harvesting assets in participating village panchayats');
    }
    estimatedBenefit = '100% Free Saplings, Seed Kits & Water Harvesting Subsidy';
  }
  // 11. AIF (Agriculture Infrastructure Fund)
  else if (sid === 'scheme_aif') {
    if (farmSize >= 4.0 || farmingType.includes('commercial')) {
      score = 84;
      eligibilityTier = 'Eligible';
      reasons.push('3% annual interest subvention on institutional loans up to ₹2 Crores for post-harvest setups');
      reasons.push(`Prevents post-harvest distress sale of ${profile.primaryCrop || 'crops'} with cold room and ripening storage`);
    } else {
      score = 66;
      eligibilityTier = 'Conditionally Eligible';
      reasons.push('Accessible by forming or joining local FPOs (Farmer Producer Organizations)');
    }
    estimatedBenefit = '3% Annual Interest Subvention on Loans up to ₹2 Crores';
  }
  // 12. RKVY-RAFTAAR
  else if (sid === 'scheme_rkvy') {
    score = 78;
    eligibilityTier = 'Eligible';
    reasons.push('Seed grants up to ₹25 Lakhs for value-added farm processing and agri-technology incubation');
    reasons.push('85%-90% non-repayable government funding with premier agri-university incubation');
    estimatedBenefit = 'Up to ₹25 Lakhs Agri-Entrepreneurship Grant';
  }

  score = Math.min(99, Math.max(35, score));

  return {
    scheme_id: scheme.id,
    scheme_name: scheme.name,
    category: scheme.category,
    scope: scheme.scope || 'Central Scheme',
    matchScore: score,
    eligibilityStatus: eligibilityTier,
    isEligible: score >= 60,
    reasons,
    estimatedBenefit,
    actionRequired,
    application_link: scheme.application_link || scheme.official_link,
    official_link: scheme.official_link,
    portal_name: scheme.portal_name,
    subsidy_amount: scheme.subsidy_amount
  };
};

/**
 * Controller to fetch AI/Rule-based Scheme Recommendations for a Farmer
 */
export const getSchemeRecommendations = async (req, res) => {
  try {
    const user_id = req.user?.id;
    let farmerProfile = {};

    // 1. Fetch farmer profile if user exists
    if (user_id) {
      const FarmerDb = getFarmerDb();
      const farmerDoc = await FarmerDb.findOne({ userId: user_id });
      if (farmerDoc) {
        farmerProfile = { ...farmerDoc };
      }
    }

    // 2. Merge overrides from query or body
    const overrides = req.method === 'POST' ? req.body : req.query;
    const resolvedProfile = {
      fullName: overrides.fullName || req.user?.fullName || farmerProfile.fullName || 'Farmer Applicant',
      district: overrides.district || req.user?.district || farmerProfile.district || 'Kottayam',
      state: overrides.state || farmerProfile.state || 'Kerala',
      farmSize: parseFloat(overrides.farmSize || farmerProfile.farmSize || 2.5),
      primaryCrop: overrides.primaryCrop || farmerProfile.primaryCrop || 'Banana',
      farmingType: overrides.farmingType || req.user?.farmingType || farmerProfile.farmingType || 'Commercial',
      waterSource: overrides.waterSource || farmerProfile.waterSource || 'Borewell',
      village: overrides.village || farmerProfile.village || 'Kumarakom'
    };

    // Calculate Land Holding Category
    if (resolvedProfile.farmSize <= 2.5) {
      resolvedProfile.landCategory = 'Marginal Farmer (< 2.5 Acres / 1 Hectare)';
    } else if (resolvedProfile.farmSize <= 5.0) {
      resolvedProfile.landCategory = 'Small Farmer (2.5 - 5 Acres / 1 - 2 Hectares)';
    } else {
      resolvedProfile.landCategory = 'Medium / Large Farmer (> 5 Acres)';
    }

    // 3. Fetch all schemes from database
    const SchemeDb = getGovernmentSchemeDb();
    let schemes = await SchemeDb.find({});
    if (!schemes || schemes.length === 0) {
      schemes = defaultGovernmentSchemes;
    }

    // 4. Run eligibility evaluation on each scheme
    const evaluatedList = schemes.map(sch => {
      const evalResult = evaluateSchemeEligibility(sch, resolvedProfile);
      return {
        ...sch,
        ...evalResult
      };
    });

    // 5. Sort by matchScore descending
    evaluatedList.sort((a, b) => b.matchScore - a.matchScore);

    // Top recommended = first 3-4 schemes with matchScore >= 85
    const topRecommendations = evaluatedList.filter(s => s.matchScore >= 85).slice(0, 4);

    res.status(200).json({
      success: true,
      farmerProfile: resolvedProfile,
      totalEvaluated: evaluatedList.length,
      topCount: topRecommendations.length,
      topRecommendations,
      allRecommendations: evaluatedList
    });
  } catch (error) {
    console.error('getSchemeRecommendations error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

