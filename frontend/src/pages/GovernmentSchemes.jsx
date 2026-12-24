import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { 
  Landmark, ArrowRight, CheckCircle2, AlertCircle, Clock, FileText, 
  HelpCircle, ListFilter, ShieldCheck, Trash2, ExternalLink, Search, 
  Building2, Sparkles, MapPin, Calendar, User, Phone, Printer, 
  Download, Check, Copy, ChevronRight, Layers, Eye, X, Award, CheckCircle,
  Sliders, Zap, Info, ChevronDown
} from 'lucide-react';

// Comprehensive dictionary for Schemes Portal in English, Tamil, Malayalam, Hindi, Telugu, and Kannada
const SCHEMES_I18N = {
  en: {
    portalTag: "Government Direct Benefit Transfer (DBT) & Subsidies Portal",
    portalTitle: "Government Schemes Portal",
    portalSubtitle: "Explore Central and State agricultural support schemes, access direct official portal application links below each scheme, and monitor real-time applied statuses with assigned Krishi Bhavan verification details.",
    activeSchemesStat: "ACTIVE SCHEMES",
    appliedByYouStat: "APPLIED BY YOU",
    officialPortalsStat: "OFFICIAL PORTALS",
    searchPlaceholder: "Search schemes by name, keyword (e.g., KCC, PM-KISAN, Solar, Insurance)...",
    showingSchemes: "Showing: {count} schemes",
    clear: "Clear",
    categories: {
      'All': 'All',
      'Top Recommended': '🎯 Top Recommended',
      'Financial Assistance': 'Financial Assistance',
      'Crop Insurance': 'Crop Insurance',
      'Credit & Loans': 'Credit & Loans',
      'Irrigation & Water': 'Irrigation & Water',
      'Equipment & Machinery': 'Equipment & Machinery',
      'Solar & Energy': 'Solar & Energy',
      'Soil & Nutrient Health': 'Soil & Nutrient Health',
      'Organic & Sustainable': 'Organic & Sustainable',
      'Tamil Nadu State Scheme': 'Tamil Nadu State Schemes'
    },
    engineTag: "AI-Powered • Direct Benefit Transfer Matcher",
    engineTitle: "Smart Scheme Suggestion & Eligibility Engine",
    engineSubtitle: "Personalized Central & State government subsidies recommended based on your landholding, cultivated crops, farming method, and district.",
    topRecommendedHeading: "Recommended For You (Top Matches)",
    testEligibilityBtn: "⚡ Test / Adjust Parameters",
    recalculateBtn: "Recalculate Eligibility",
    topRecommendedTab: "Top Recommended",
    whyEligible: "Why You Are Eligible",
    eligibilityMatch: "Eligibility Match",
    simulateModalTitle: "Check & Simulate Scheme Eligibility",
    simulateModalSub: "Adjust your landholding, crop, and farming practices to see instant eligibility scoring and subsidized benefits.",
    farmSizeSliderLabel: "Farm Size / Cultivable Land",
    primaryCropLabel: "Primary Cultivated Crop",
    farmingTypeLabel: "Farming Practice",
    waterSourceLabel: "Irrigation & Water Access",
    districtSelectLabel: "District / Region",
    applySimulationBtn: "Apply & View Recommendations",
    availableSchemesHeading: "Available Support Schemes",
    availableSchemesSub: "Direct official portal application links are provided at the bottom of each scheme card.",
    centralScheme: "Central Scheme",
    stateScheme: "Tamil Nadu State Scheme",
    financialBenefitLabel: "Financial Benefit",
    eligibilityLabel: "Eligibility",
    requiredDocsLabel: "Required Documents",
    officialLinkBtn: "Official Portal Application Link",
    detailsBtn: "Details",
    applyAndTrackBtn: "Apply & Track",
    viewAppliedStatusBtn: "View Applied Status",
    appliedStatusTitle: "Your Applied Status",
    activeText: "Active",
    appliedStatusDesc: "Real-time verification progress, assigned Krishi Bhavan office, and sanction stages for your submitted scheme applications.",
    noActiveAppsTitle: "No Active Applications Yet",
    noActiveAppsDesc: "Click 'Apply & Track' on any scheme to register and track verification progress here.",
    quickApplyBtn: "Quick Apply",
    refNumberLabel: "Reference Number",
    submittedOnLabel: "Submitted on",
    verificationProgressLabel: "Verification Progress",
    stageOf: "Stage {current} of {total}",
    stages: {
      1: "Submitted",
      2: "Docs Verified",
      3: "Inspection",
      4: "Sanctioned"
    },
    liveTimelineBtn: "Live Timeline",
    receiptSlipBtn: "Receipt Slip",
    cancelAppBtn: "Cancel Application",
    statusLabels: {
      applied: "Applied",
      pending: "Pending",
      underReview: "Under Review",
      underVerification: "Under Verification",
      approved: "Approved & Active",
      rejected: "Rejected",
      completed: "Completed"
    },
    successMsgTemplate: 'Application for "{name}" registered successfully! Reference ID: {ref}',
    cancelSuccessMsg: "Application cancelled and removed successfully.",
    directoryTag: "Government Portals Directory",
    directoryTitle: "Official Central & State Agricultural Portals",
    directoryDesc: "Direct access to official Ministry of Agriculture portals, state departments, and DBT registration sites.",
    portals: {
      pmkisan: { title: "PM-KISAN Portal", desc: "Direct Benefit Transfer ₹6,000/yr registration & e-KYC status", tag: "Central DBT" },
      pmfby: { title: "PM Fasal Bima (PMFBY)", desc: "Crop insurance enrollment, policy certificates & claim tracking", tag: "Insurance" },
      smam: { title: "DBT in AgriMachinery", desc: "Subsidies up to 50% on tractors, tillers, and rotavators (SMAM)", tag: "Machinery" },
      pmksy: { title: "PMKSY Micro Irrigation", desc: "Per Drop More Crop - Drip & sprinkler irrigation subsidy portal", tag: "Irrigation" },
      shc: { title: "Soil Health Card Portal", desc: "Free soil testing results, sample tracking & nutrient advisory", tag: "Soil Testing" },
      kusum: { title: "PM-KUSUM Solar Scheme", desc: "MNRE 60% subsidy for solar agricultural water pumping systems", tag: "Solar Energy" },
      kcc: { title: "JanSamarth KCC Portal", desc: "Digital Kisan Credit Card loan applications at 4% interest", tag: "Credit / Loan" },
      tn: { title: "Tamil Nadu AgriNet", desc: "Uzhavar Sandhai, Uzhavan App & Tamil Nadu farmer welfare schemes", tag: "Tamil Nadu" }
    },
    modalApplyTitle: "Apply for {name}",
    farmerNameLabel: "Farmer Full Name",
    phoneLabel: "Registered Phone",
    districtLabel: "District / Block",
    landSizeLabel: "Cultivated Land Size",
    surveyNoLabel: "Survey / Patta No.",
    aadhaarLabel: "Aadhaar (Last 4 Digits for e-KYC validation)",
    notesLabel: "Application Remarks / Crop Details",
    submitAppBtn: "Submit Application",
    submittingBtn: "Registering...",
    closeBtn: "Close",
    printBtn: "Print / Save PDF",
    doneBtn: "Done"
  },
  ta: {
    portalTag: "அரசு நேரடி பலன் பரிமாற்றம் (DBT) & மானியங்கள் போர்டல்",
    portalTitle: "அரசு நலத்திட்டங்கள் போர்டல்",
    portalSubtitle: "மத்திய மற்றும் மாநில விவசாய உதவித் திட்டங்களை ஆராய்ந்து, ஒவ்வொரு திட்டத்தின் கீழும் உள்ள நேரடி அதிகாரப்பூர்வ விண்ணப்ப இணைப்புகளை அணுகி, வேளாண் அலுவலக சரிபார்ப்பு விவரங்களுடன் விண்ணப்ப நிலவரங்களை கண்காணிக்கவும்.",
    activeSchemesStat: "செயலில் உள்ள திட்டங்கள்",
    appliedByYouStat: "நீங்கள் விண்ணப்பித்தவை",
    officialPortalsStat: "அதிகாரப்பூர்வ தளங்கள்",
    searchPlaceholder: "திட்டத்தின் பெயர், குறிச்சொல் மூலம் தேடவும் (எ.கா: KCC, PM-KISAN, சோலார், காப்பீடு)...",
    showingSchemes: "காட்டப்படுகிறது: {count} திட்டங்கள்",
    clear: "அழி",
    categories: {
      'All': 'அனைத்தும்',
      'Top Recommended': '🎯 பரிந்துரைக்கப்பட்டவை',
      'Financial Assistance': 'நிதி உதவி',
      'Crop Insurance': 'பயிர் காப்பீடு',
      'Credit & Loans': 'கடன் உதவிகள்',
      'Irrigation & Water': 'பாசனம் & நீர்',
      'Equipment & Machinery': 'வேளாண் இயந்திரங்கள்',
      'Solar & Energy': 'சோலார் & ஆற்றல்',
      'Soil & Nutrient Health': 'மண் வளம்',
      'Organic & Sustainable': 'இயற்கை விவசாயம்',
      'Tamil Nadu State Scheme': 'தமிழ்நாடு அரசு திட்டங்கள்'
    },
    availableSchemesHeading: "கிடைக்கக்கூடிய ஆதரவு திட்டங்கள்",
    availableSchemesSub: "ஒவ்வொரு திட்ட அட்டையின் கீழும் அதிகாரப்பூர்வ விண்ணப்ப தளத்தின் நேரடி இணைப்புகள் வழங்கப்பட்டுள்ளன.",
    centralScheme: "மத்திய அரசு திட்டம்",
    stateScheme: "தமிழ்நாடு மாநில திட்டம்",
    financialBenefitLabel: "நிதி நன்மை",
    eligibilityLabel: "தகுதி வரம்பு",
    requiredDocsLabel: "தேவையான ஆவணங்கள்",
    officialLinkBtn: "அதிகாரப்பூர்வ விண்ணப்ப தளம்",
    detailsBtn: "விவரங்கள்",
    applyAndTrackBtn: "விண்ணப்பித்து கண்காணிக்கவும்",
    viewAppliedStatusBtn: "விண்ணப்ப நிலவரத்தை காண்க",
    appliedStatusTitle: "உங்கள் விண்ணப்ப நிலவரம்",
    activeText: "செயலில் உள்ளது",
    appliedStatusDesc: "நீங்கள் சமர்ப்பித்த திட்ட விண்ணப்பங்களுக்கான சரிபார்ப்பு முன்னேற்றம், ஒதுக்கப்பட்ட வேளாண் அலுவலகம் மற்றும் ஒப்புதல் நிலைகள்.",
    noActiveAppsTitle: "செயலில் உள்ள விண்ணப்பங்கள் ஏதுமில்லை",
    noActiveAppsDesc: "திட்ட அட்டையில் 'விண்ணப்பித்து கண்காணிக்கவும்' என்பதை கிளிக் செய்து விண்ணப்ப நிலவரத்தை இங்கே கண்காணிக்கவும்.",
    quickApplyBtn: "விரைவு விண்ணப்பம்",
    refNumberLabel: "விண்ணப்ப குறிப்பு எண்",
    submittedOnLabel: "சமர்ப்பிக்கப்பட்ட நாள்",
    verificationProgressLabel: "சரிபார்ப்பு முன்னேற்றம்",
    stageOf: "நிலை {current} / {total}",
    stages: {
      1: "சமர்ப்பிக்கப்பட்டது",
      2: "ஆவணம் சரிபார்ப்பு",
      3: "கள ஆய்வு",
      4: "ஒப்புதல் அளிக்கப்பட்டது"
    },
    liveTimelineBtn: "நேரடி காலவரிசை",
    receiptSlipBtn: "ஒப்புகை சீட்டு",
    cancelAppBtn: "விண்ணப்பத்தை ரத்து செய்",
    statusLabels: {
      applied: "விண்ணப்பிக்கப்பட்டது",
      pending: "நிலுவையில் உள்ளது",
      underReview: "ஆய்வில் உள்ளது",
      underVerification: "சரிபார்ப்பில் உள்ளது",
      approved: "ஒப்புதல் அளிக்கப்பட்டது",
      rejected: "நிராகரிக்கப்பட்டது",
      completed: "நிறைவடைந்தது"
    },
    successMsgTemplate: '"{name}" திட்டத்திற்கான விண்ணப்பம் வெற்றிகரமாக பதிவு செய்யப்பட்டது! குறிப்பு எண்: {ref}',
    cancelSuccessMsg: "விண்ணப்பம் வெற்றிகரமாக ரத்து செய்யப்பட்டு நீக்கப்பட்டது.",
    directoryTag: "அரசு இணையதளங்கள் பட்டியல்",
    directoryTitle: "அதிகாரப்பூர்வ மத்திய & மாநில வேளாண் இணையதளங்கள்",
    directoryDesc: "மத்திய வேளாண் அமைச்சகம் மற்றும் தமிழ்நாடு அரசு வேளாண் துறையின் நேரடி விண்ணப்ப மற்றும் DBT போர்ட்டல்கள்.",
    portals: {
      pmkisan: { title: "PM-KISAN போர்டல்", desc: "நேரடி பலன் பரிமாற்றம் ₹6,000/ஆண்டு பதிவு மற்றும் e-KYC நிலை", tag: "மத்திய DBT" },
      pmfby: { title: "PM பயிர் காப்பீடு (PMFBY)", desc: "பயிர் காப்பீடு பதிவு, பாலிசி சான்றிதழ்கள் மற்றும் இழப்பீடு", tag: "காப்பீடு" },
      smam: { title: "வேளாண் இயந்திரங்கள் DBT", desc: "டிராக்டர்கள், பவர் டில்லர்களுக்கு 50% வரை மானியம் (SMAM)", tag: "இயந்திரங்கள்" },
      pmksy: { title: "PMKSY நுண்ணீர்ப்பாசனம்", desc: "சொட்டுநீர் மற்றும் தெளிப்பான் பாசனத்திற்கான நேரடி மானிய தளம்", tag: "பாசனம்" },
      shc: { title: "மண் வள அட்டை போர்டல்", desc: "இலவச மண் பரிசோதனை முடிவுகள் மற்றும் உரப் பரிந்துரைகள்", tag: "மண் பரிசோதனை" },
      kusum: { title: "PM-KUSUM சோலார் திட்டம்", desc: "சோலார் விவசாய பம்புகளுக்கு மத்திய-மாநில அரசின் 60% மானியம்", tag: "சோலார் ஆற்றல்" },
      kcc: { title: "ஜன்சமர்த் KCC போர்டல்", desc: "4% குறைந்த வட்டியில் கிசான் கிரெடிட் கார்டு டிஜிட்டல் கடன் தளம்", tag: "கடன் உதவி" },
      tn: { title: "தமிழ்நாடு அக்ரிநெட்", desc: "உழவர் சந்தை, உழவன் செயலி & தமிழ்நாடு உழவர் நலத்திட்டங்கள்", tag: "தமிழ்நாடு" }
    },
    modalApplyTitle: "{name} திட்டத்திற்கு விண்ணப்பிக்கவும்",
    farmerNameLabel: "விவசாயியின் முழுப் பெயர்",
    phoneLabel: "பதிவு செய்யப்பட்ட தொலைபேசி எண்",
    districtLabel: "மாவட்டம் / வட்டம்",
    landSizeLabel: "சாகுபடி நிலப்பரப்பு",
    surveyNoLabel: "பட்டா / புல எண்",
    aadhaarLabel: "ஆதார் எண் (e-KYC சரிபார்ப்பிற்கான கடைசி 4 இலக்கங்கள்)",
    notesLabel: "விண்ணப்ப குறிப்புகள் / பயிர் விவரங்கள்",
    submitAppBtn: "விண்ணப்பத்தை சமர்ப்பிக்கவும்",
    submittingBtn: "பதிவு செய்யப்படுகிறது...",
    closeBtn: "மூடுக",
    printBtn: "அச்சிடுக / PDF சேமி",
    doneBtn: "முடிந்தது"
  },
  ml: {
    portalTag: "സർക്കാർ ഡിബിടി (DBT) & സബ്സിഡി പോർട്ടൽ",
    portalTitle: "സർക്കാർ പദ്ധതികളുടെ പോർട്ടൽ",
    portalSubtitle: "കേന്ദ്ര-സംസ്ഥാന കാർഷിക സഹായ പദ്ധതികൾ കണ്ടെത്തുക, ഔദ്യോഗിക അപേക്ഷാ ലിങ്കുകൾ നേരിട്ട് ഉപയോഗിക്കുക, കൃഷിഭവൻ പരിശോധന വിവരങ്ങളോടെ അപേക്ഷകളുടെ തത്സമയ പുരോഗതി നിരീക്ഷിക്കുക.",
    activeSchemesStat: "സജീവ പദ്ധതികൾ",
    appliedByYouStat: "നിങ്ങൾ അപേക്ഷിച്ചവ",
    officialPortalsStat: "ഔദ്യോഗിക പോർട്ടലുകൾ",
    searchPlaceholder: "പദ്ധതിയുടെ പേര്, കീവേഡ് വഴി തിരയുക (ഉദാ: KCC, PM-KISAN, സോളാർ, ഇൻഷുറൻസ്)...",
    showingSchemes: "കാണിക്കുന്നത്: {count} പദ്ധതികൾ",
    clear: "മായ്ക്കുക",
    categories: {
      'All': 'എല്ലാം',
      'Top Recommended': '🎯 മുൻഗണനാ പദ്ധതികൾ',
      'Financial Assistance': 'സാമ്പത്തിക സഹായങ്ങൾ',
      'Crop Insurance': 'വിള ഇൻഷുറൻസ്',
      'Credit & Loans': 'വായ്പകളും ക്രെഡിറ്റും',
      'Irrigation & Water': 'ജലസേചനവും വെള്ളവും',
      'Equipment & Machinery': 'കാർഷിക യന്ത്രങ്ങൾ',
      'Solar & Energy': 'സോളാർ & ഊർജ്ജം',
      'Soil & Nutrient Health': 'മണ്ണ് പരിശോധന',
      'Organic & Sustainable': 'ജൈവകൃഷി',
      'Tamil Nadu State Scheme': 'തമിഴ്നാട് സംസ്ഥാന പദ്ധതികൾ'
    },
    availableSchemesHeading: "ലഭ്യമായ സഹായ പദ്ധതികൾ",
    availableSchemesSub: "ഓരോ കാർഡിനും താഴെയായി ഔദ്യോഗിക അപേക്ഷാ പോർട്ടൽ ലിങ്കുകൾ നേരിട്ട് നൽകിയിട്ടുണ്ട്.",
    centralScheme: "കേന്ദ്ര പദ്ധതി",
    stateScheme: "തമിഴ്നാട് സംസ്ഥാന പദ്ധതി",
    financialBenefitLabel: "സാമ്പത്തിക നേട്ടം",
    eligibilityLabel: "അർഹത",
    requiredDocsLabel: "ആവശ്യമായ രേഖകൾ",
    officialLinkBtn: "ഔദ്യോഗിക അപേക്ഷാ പോർട്ടൽ ലിങ്ക്",
    detailsBtn: "വിശദാംശങ്ങൾ",
    applyAndTrackBtn: "അപേക്ഷിക്കുക & ട്രാക്ക് ചെയ്യുക",
    viewAppliedStatusBtn: "അപേക്ഷാ സ്ഥിതി കാണുക",
    appliedStatusTitle: "നിങ്ങളുടെ അപേക്ഷാ സ്ഥിതി",
    activeText: "സജീവം",
    appliedStatusDesc: "നിങ്ങൾ സമർപ്പിച്ച അപേക്ഷകളുടെ തത്സമയ പരിശോധനാ പുരോഗതി, കൃഷിഭവൻ ഓഫീസ്, അനുമതി ഘട്ടങ്ങൾ എന്നിവ.",
    noActiveAppsTitle: "സജീവ അപേക്ഷകൾ നിലവിലില്ല",
    noActiveAppsDesc: "പദ്ധതിയിൽ 'അപേക്ഷിക്കുക & ട്രാക്ക് ചെയ്യുക' ക്ലിക്ക് ചെയ്ത് പരിശോധനാ പുരോഗതി ഇവിടെ കാണുക.",
    quickApplyBtn: "പെട്ടെന്ന് അപേക്ഷിക്കുക",
    refNumberLabel: "റഫറൻസ് നമ്പർ",
    submittedOnLabel: "സമർപ്പിച്ച തീയതി",
    verificationProgressLabel: "പരിശോധനാ പുരോഗതി",
    stageOf: "ഘട്ടം {current} / {total}",
    stages: {
      1: "സമർപ്പിച്ചു",
      2: "രേഖ പരിശോധന",
      3: "ഫീൽഡ് ഇൻസ്പെക്ഷൻ",
      4: "അനുവദിച്ചു"
    },
    liveTimelineBtn: "തത്സമയ പുരോഗതി",
    receiptSlipBtn: "രസീത് സ്ലിപ്പ്",
    cancelAppBtn: "അപേക്ഷ റദ്ദാക്കുക",
    statusLabels: {
      applied: "അപേക്ഷ സമർപ്പിച്ചു",
      pending: "തീരുമാനമായില്ല",
      underReview: "പരിശോധനയിലാണ്",
      underVerification: "പരിശോധന പുരോഗമിക്കുന്നു",
      approved: "അംഗീകരിച്ചു & സജീവം",
      rejected: "നിരസിച്ചു",
      completed: "പൂർത്തിയായി"
    },
    successMsgTemplate: '"{name}" പദ്ധതിക്കുള്ള അപേക്ഷ വിജയകരമായി സമർപ്പിച്ചു! റഫറൻസ് നമ്പർ: {ref}',
    cancelSuccessMsg: "അപേക്ഷ വിജയകരമായി റദ്ദാക്കുകയും നീക്കം ചെയ്യുകയും ചെയ്തു.",
    directoryTag: "സർക്കാർ പോർട്ടലുകളുടെ പട്ടിക",
    directoryTitle: "ഔദ്യോഗിക കേന്ദ്ര-സംസ്ഥാന കാർഷിക പോർട്ടലുകൾ",
    directoryDesc: "കേന്ദ്ര കൃഷി മന്ത്രാലയത്തിന്റെയും സംസ്ഥാന കൃഷി വകുപ്പിന്റെയും ഔദ്യോഗിക അപേക്ഷാ & DBT പോർട്ടലുകൾ.",
    portals: {
      pmkisan: { title: "പിഎം-കിസാൻ പോർട്ടൽ", desc: "പ്രതിവർഷം ₹6,000 നേരിട്ടുള്ള ബാങ്ക് കൈമാറ്റം രജിസ്ട്രേഷനും ഇ-കെവൈസിയും", tag: "കേന്ദ്ര DBT" },
      pmfby: { title: "പിഎം ഫസൽ ബീമ (PMFBY)", desc: "വിള ഇൻഷുറൻസ് രജിസ്ട്രേഷൻ, പോളിസി സർട്ടിഫിക്കറ്റ്, ക്ലെയിം ട്രാക്കിംഗ്", tag: "ഇൻഷുറൻസ്" },
      smam: { title: "കാർഷിക യന്ത്രവൽക്കരണം DBT", desc: "ട്രാക്ടറുകൾ, ടില്ലറുകൾ എന്നിവയ്ക്ക് 50% വരെ സബ്സിഡി (SMAM)", tag: "യന്ത്രങ്ങൾ" },
      pmksy: { title: "പിഎംകെഎസ്‌വൈ ജലസേചനം", desc: "ഡ്രിപ്പ്, സ്പ്രിങ്ക്ലർ സൂക്ഷ്മ ജലസേചന സബ്സിഡി പോർട്ടൽ", tag: "ജലസേചനം" },
      shc: { title: "സോയിൽ ഹെൽത്ത് കാർഡ്", desc: "സൗജന്യ മണ്ണ് പരിശോധനാ ഫലങ്ങളും വളപ്രയോഗ നിർദ്ദേശങ്ങളും", tag: "മണ്ണ് പരിശോധന" },
      kusum: { title: "പിഎം-കുസും സോളാർ", desc: "സോളാർ വാട്ടർ പമ്പുകൾ സ്ഥാപിക്കുന്നതിന് 60% വരെ സർക്കാർ സബ്സിഡി", tag: "സോളാർ ഊർജ്ജം" },
      kcc: { title: "ജൻസമർത്ഥ് കെസിസി പോർട്ടൽ", desc: "4% കുറഞ്ഞ പലിശ നിരക്കിൽ കിസാൻ ക്രെഡിറ്റ് കാർഡ് വായ്പാ പോർട്ടൽ", tag: "വായ്പകൾ" },
      tn: { title: "തമിഴ്നാട് അഗ്രിനെറ്റ്", desc: "ഉഴവർ ചന്ത, ഉഴവൻ ആപ്പ്, കർഷക ക്ഷേമ പദ്ധതികൾ", tag: "തമിഴ്നാട്" }
    },
    modalApplyTitle: "{name} പദ്ധതിക്ക് അപേക്ഷിക്കുക",
    farmerNameLabel: "കർഷകന്റെ മുഴുവൻ പേര്",
    phoneLabel: "രജിസ്റ്റർ ചെയ്ത ഫോൺ നമ്പർ",
    districtLabel: "ജില്ല / ബ്ലോക്ക്",
    landSizeLabel: "കൃഷിസ്ഥലത്തിന്റെ വിസ്തീർണ്ണം",
    surveyNoLabel: "സർവേ / പട്ടയ നമ്പർ",
    aadhaarLabel: "ആധാർ നമ്പർ (ഇ-കെവൈസി പരിശോധനയ്ക്കുള്ള അവസാന 4 അക്കങ്ങൾ)",
    notesLabel: "അപേക്ഷാ വിവരങ്ങൾ / വിള വിവരങ്ങൾ",
    submitAppBtn: "അപേക്ഷ സമർപ്പിക്കുക",
    submittingBtn: "സമർപ്പിക്കുന്നു...",
    closeBtn: "അടയ്ക്കുക",
    printBtn: "പ്രിന്റ് / PDF സേവ് ചെയ്യുക",
    doneBtn: "പൂർത്തിയായി"
  },
  hi: {
    portalTag: "सरकारी प्रत्यक्ष लाभ अंतरण (DBT) एवं सब्सिडी पोर्टल",
    portalTitle: "सरकारी योजना पोर्टल",
    portalSubtitle: "केंद्रीय और राज्य कृषि कल्याण योजनाओं का अन्वेषण करें, प्रत्येक योजना के नीचे दिए गए आधिकारिक पोर्टल आवेदन लिंक का उपयोग करें, और कृषि भवन सत्यापन विवरण के साथ रीयल-टाइम आवेदन स्थिति की निगरानी करें।",
    activeSchemesStat: "सक्रिय योजनाएं",
    appliedByYouStat: "आपके आवेदन",
    officialPortalsStat: "आधिकारिक पोर्टल",
    searchPlaceholder: "योजना का नाम, कीवर्ड द्वारा खोजें (जैसे KCC, PM-KISAN, सोलर, बीमा)...",
    showingSchemes: "दिखाए जा रहे हैं: {count} योजनाएं",
    clear: "हटाएं",
    categories: {
      'All': 'सभी',
      'Top Recommended': '🎯 शीर्ष अनुशंसित',
      'Financial Assistance': 'वित्तीय सहायता',
      'Crop Insurance': 'फसल बीमा',
      'Credit & Loans': 'ऋण एवं क्रेडिट',
      'Irrigation & Water': 'सिंचाई एवं जल',
      'Equipment & Machinery': 'कृषि यंत्र एवं मशीनरी',
      'Solar & Energy': 'सौर एवं ऊर्जा',
      'Soil & Nutrient Health': 'मृदा स्वास्थ्य एवं परीक्षण',
      'Organic & Sustainable': 'जैविक एवं टिकाऊ खेती',
      'Tamil Nadu State Scheme': 'तमिलनाडु राज्य योजनाएं'
    },
    availableSchemesHeading: "उपलब्ध सहायता योजनाएं",
    availableSchemesSub: "प्रत्येक योजना कार्ड के नीचे आधिकारिक पोर्टल आवेदन लिंक सीधे दिए गए हैं।",
    centralScheme: "केंद्रीय योजना",
    stateScheme: "तमिलनाडु राज्य योजना",
    financialBenefitLabel: "वित्तीय लाभ",
    eligibilityLabel: "पात्रता",
    requiredDocsLabel: "आवश्यक दस्तावेज",
    officialLinkBtn: "आधिकारिक पोर्टल आवेदन लिंक",
    detailsBtn: "विवरण",
    applyAndTrackBtn: "आवेदन करें और ट्रैक करें",
    viewAppliedStatusBtn: "आवेदन स्थिति देखें",
    appliedStatusTitle: "आपकी आवेदन स्थिति",
    activeText: "सक्रिय",
    appliedStatusDesc: "आपके जमा किए गए योजना आवेदनों के लिए रीयल-टाइम सत्यापन प्रगति, आवंटित कृषि भवन कार्यालय और अनुमोदन चरण।",
    noActiveAppsTitle: "अभी कोई सक्रिय आवेदन नहीं है",
    noActiveAppsDesc: "सत्यापन प्रगति दर्ज करने और ट्रैक करने के लिए किसी भी योजना पर 'आवेदन करें और ट्रैक करें' पर क्लिक करें।",
    quickApplyBtn: "त्वरित आवेदन",
    refNumberLabel: "संदर्भ संख्या",
    submittedOnLabel: "जमा करने की तिथि",
    verificationProgressLabel: "सत्यापन प्रगति",
    stageOf: "चरण {current} / {total}",
    stages: {
      1: "जमा किया गया",
      2: "दस्तावेज़ सत्यापित",
      3: "क्षेत्र निरीक्षण",
      4: "स्वीकृत एवं जारी"
    },
    liveTimelineBtn: "लाइव टाइमलाइन",
    receiptSlipBtn: "पावती रसीद",
    cancelAppBtn: "आवेदन रद्द करें",
    statusLabels: {
      applied: "आवेदन किया गया",
      pending: "लंबित",
      underReview: "समीक्षाधीन",
      underVerification: "सत्यापन प्रगति पर",
      approved: "स्वीकृत एवं सक्रिय",
      rejected: "अस्वीकृत",
      completed: "पूर्ण"
    },
    successMsgTemplate: '"{name}" योजना के लिए आवेदन सफलतापूर्वक पंजीकृत हो गया! संदर्भ आईडी: {ref}',
    cancelSuccessMsg: "आवेदन सफलतापूर्वक रद्द और हटा दिया गया।",
    directoryTag: "सरकारी पोर्टल निर्देशिका",
    directoryTitle: "आधिकारिक केंद्रीय एवं राज्य कृषि पोर्टल",
    directoryDesc: "कृषि मंत्रालय के आधिकारिक पोर्टलों, राज्य विभागों और प्रत्यक्ष लाभ अंतरण (DBT) पंजीकरण साइटों तक सीधी पहुंच।",
    portals: {
      pmkisan: { title: "पीएम-किसान पोर्टल", desc: "प्रत्यक्ष लाभ अंतरण ₹6,000/वर्ष पंजीकरण और ई-केवाईसी स्थिति", tag: "केंद्रीय DBT" },
      pmfby: { title: "पीएम फसल बीमा (PMFBY)", desc: "फसल बीमा नामांकन, पॉलिसी प्रमाण पत्र और क्लेम ट्रैकिंग", tag: "बीमा" },
      smam: { title: "कृषि यंत्रीकरण DBT", desc: "ट्रैक्टर, टिलर पर 50% तक सब्सिडी (SMAM)", tag: "यंत्र/मशीनरी" },
      pmksy: { title: "पीएमकेएसवाई सूक्ष्म सिंचाई", desc: "ड्रिप और स्प्रिंकलर सिंचाई सब्सिडी पोर्टल", tag: "सिंचाई" },
      shc: { title: "मृदा स्वास्थ्य कार्ड पोर्टल", desc: "निःशुल्क मिट्टी परीक्षण परिणाम और पोषक तत्व सिफारिशें", tag: "मृदा परीक्षण" },
      kusum: { title: "पीएम-कुसुम सोलर योजना", desc: "सोलर कृषि जल पंपों के लिए 60% सरकारी सब्सिडी", tag: "सौर ऊर्जा" },
      kcc: { title: "जनसमर्थ केसीसी पोर्टल", desc: "4% रियायती ब्याज पर डिजिटल किसान क्रेडिट कार्ड ऋण पोर्टल", tag: "ऋण सहायता" },
      tn: { title: "तमिलनाडु एग्रीनेट", desc: "उझावर संधाई, उझावन ऐप और तमिलनाडु किसान कल्याण योजनाएं", tag: "तमिलनाडु" }
    },
    modalApplyTitle: "{name} के लिए आवेदन करें",
    farmerNameLabel: "किसान का पूरा नाम",
    phoneLabel: "पंजीकृत मोबाइल नंबर",
    districtLabel: "जिला / ब्लॉक",
    landSizeLabel: "कृषि भूमि का आकार",
    surveyNoLabel: "खसरा / खतौनी / पट्टा संख्या",
    aadhaarLabel: "आधार संख्या (ई-केवाईसी सत्यापन के लिए अंतिम 4 अंक)",
    notesLabel: "आवेदन विवरण / फसल विवरण",
    submitAppBtn: "आवेदन जमा करें",
    submittingBtn: "पंजीकरण जारी है...",
    closeBtn: "बंद करें",
    printBtn: "प्रिंट / पीडीएफ सुरक्षित करें",
    doneBtn: "पूर्ण"
  },
  te: {
    portalTag: "ప్రభుత్వ ప్రత్యక్ష ప్రయోజన బదిలీ (DBT) & రాయితీల పోర్టల్",
    portalTitle: "ప్రభుత్వ పథకాల పోర్టల్",
    portalSubtitle: "కేంద్ర మరియు రాష్ట్ర వ్యవసాయ సహాయక పథకాలను అన్వేషించండి, ప్రతి పథకం క్రింద ఉన్న అధికారిక పోర్టల్ దరఖాస్తు లింక్‌లను పొందండి మరియు వ్యవసాయ అధికారి ధృవీకరణ వివరాలతో దరఖాస్తు స్థితిని పర్యవేక్షించండి.",
    activeSchemesStat: "క్రియాశీల పథకాలు",
    appliedByYouStat: "మీ దరఖాస్తులు",
    officialPortalsStat: "అధికారిక పోర్టల్స్",
    searchPlaceholder: "పథకం పేరు, కీలకపదాలతో శోధించండి (ఉదా: KCC, PM-KISAN, సోలార్, బీమా)...",
    showingSchemes: "చూపిస్తున్నవి: {count} పథకాలు",
    clear: "క్లియర్",
    categories: {
      'All': 'అన్నీ',
      'Top Recommended': '🎯 సిఫార్సు చేయబడినవి',
      'Financial Assistance': 'ఆర్థిక సహాయం',
      'Crop Insurance': 'పంట బీమా',
      'Credit & Loans': 'రుణాలు & క్రెడిట్',
      'Irrigation & Water': 'నీటిపారుదల & నీరు',
      'Equipment & Machinery': 'వ్యవసాయ యంత్రాలు',
      'Solar & Energy': 'సోలార్ & విద్యుత్',
      'Soil & Nutrient Health': 'మట్టి ఆరోగ్యం & పరీక్ష',
      'Organic & Sustainable': 'సేంద్రీయ వ్యవసాయం',
      'Tamil Nadu State Scheme': 'తమిళనాడు రాష్ట్ర పథకాలు'
    },
    availableSchemesHeading: "అందుబాటులో ఉన్న సహాయక పథకాలు",
    availableSchemesSub: "ప్రతి పథకం కార్డు దిగువన అధికారిక పోర్టల్ దరఖాస్తు లింకులు నేరుగా అందించబడ్డాయి.",
    centralScheme: "కేంద్ర పథకం",
    stateScheme: "తమిళనాడు రాష్ట్ర పథకం",
    financialBenefitLabel: "ఆర్థిక ప్రయోజనం",
    eligibilityLabel: "అర్హత",
    requiredDocsLabel: "అవసరమైన పత్రాలు",
    officialLinkBtn: "అధికారిక పోర్టల్ దరఖాస్తు లింక్",
    detailsBtn: "వివరాలు",
    applyAndTrackBtn: "దరఖాస్తు చేసి ట్రాక్ చేయండి",
    viewAppliedStatusBtn: "దరఖాస్తు స్థితి చూడండి",
    appliedStatusTitle: "మీ దరఖాస్తు స్థితి",
    activeText: "యాక్టివ్",
    appliedStatusDesc: "మీరు సమర్పించిన పథకం దరఖాస్తుల పురోగతి, కేటాయించిన వ్యవసాయ కార్యాలయం మరియు ఆమోద దశలు.",
    noActiveAppsTitle: "ఇంకా క్రియాశీల దరఖాస్తులు లేవు",
    noActiveAppsDesc: "ధృవీకరణ పురోగతిని నమోదు చేయడానికి మరియు ట్రాక్ చేయడానికి ఏదైనా పథకంపై 'దరఖాస్తు చేసి ట్రాక్ చేయండి' క్లిక్ చేయండి.",
    quickApplyBtn: "త్వరిత దరఖాస్తు",
    refNumberLabel: "రిఫరెన్స్ సంఖ్య",
    submittedOnLabel: "సమర్పించిన తేదీ",
    verificationProgressLabel: "ధృవీకరణ పురోగతి",
    stageOf: "దశ {current} / {total}",
    stages: {
      1: "సమర్పించబడింది",
      2: "పత్రాల ధృవీకరణ",
      3: "క్షేత్ర పరిశీలన",
      4: "మంజూరైంది"
    },
    liveTimelineBtn: "లైవ్ టైమ్‌లైన్",
    receiptSlipBtn: "రసీదు స్లిప్",
    cancelAppBtn: "దరఖాస్తును రద్దు చేయండి",
    statusLabels: {
      applied: "దరఖాస్తు చేయబడింది",
      pending: "పెండింగ్‌లో ఉంది",
      underReview: "సమీక్షలో ఉంది",
      underVerification: "ధృవీకరణ పురోగతిలో ఉంది",
      approved: "ఆమోదించబడింది & క్రియాశీలం",
      rejected: "తిరస్కరించబడింది",
      completed: "పూర్తయింది"
    },
    successMsgTemplate: '"{name}" పథకానికి దరఖాస్తు విజయవంతంగా నమోదైంది! రిఫరెన్స్ ఐడీ: {ref}',
    cancelSuccessMsg: "దరఖాస్తు విజయవంతంగా రద్దు చేయబడింది మరియు తొలగించబడింది.",
    directoryTag: "ప్రభుత్వ పోర్టల్స్ డైరెక్టరీ",
    directoryTitle: "అధికారిక కేంద్ర & రాష్ట్ర వ్యవసాయ పోర్టల్స్",
    directoryDesc: "వ్యవసాయ మంత్రిత్వ శాఖ అధికారిక పోర్టల్స్, రాష్ట్ర విభాగాలు మరియు DBT రిజిస్ట్రేషన్ సైట్లకు ప్రత్యక్ష ప్రవేశం.",
    portals: {
      pmkisan: { title: "పీఎం-కిసాన్ పోర్టల్", desc: "ప్రత్యక్ష నగదు బదిలీ ₹6,000/సంవత్సరం రిజిస్ట్రేషన్ మరియు ఈ-కేవైసీ", tag: "కేంద్ర DBT" },
      pmfby: { title: "పీఎం ఫసల్ బీమా (PMFBY)", desc: "పంట బీమా నమోదు, పాలసీ సర్టిఫికేట్లు మరియు క్లెయిమ్ ట్రాకింగ్", tag: "బీమా" },
      smam: { title: "వ్యవసాయ యాంత్రీకరణ DBT", desc: "ట్రాక్టర్లు, టిల్లర్లపై 50% వరకు సబ్సిడీ (SMAM)", tag: "యంత్రాలు" },
      pmksy: { title: "పీఎంకేఎస్వై సూక్ష్మ నీటిపారుదల", desc: "డ్రిప్ మరియు స్ప్రింక్లర్ సూక్ష్మ నీటిపారుదల సబ్సిడీ పోర్టల్", tag: "నీటిపారుదల" },
      shc: { title: "సాయిల్ హెల్త్ కార్డ్ పోర్టల్", desc: "ఉచిత మట్టి పరీక్ష ఫలితాలు మరియు ఎరువుల సిఫార్సులు", tag: "మట్టి పరీక్ష" },
      kusum: { title: "పీఎం-కుసుమ్ సోలార్ పథకం", desc: "వ్యవసాయ సోలార్ వాటర్ పంపులకు 60% వరకు సబ్సిడీ", tag: "సౌర విద్యుత్" },
      kcc: { title: "జన్‌సమర్థ్ కేసీసీ పోర్టల్", desc: "4% తక్కువ వడ్డీతో డిజిటల్ కిసాన్ క్రెడిట్ కార్డ్ రుణ పోర్టల్", tag: "రుణ సహాయం" },
      tn: { title: "తమిళనాడు అగ్రినెట్", desc: "ఉళవర్ సంత, ఉళవన్ యాప్ & తమిళనాడు రైతు సంక్షేమ పథకాలు", tag: "తమిళనాడు" }
    },
    modalApplyTitle: "{name} పథకానికి దరఖాస్తు చేసుకోండి",
    farmerNameLabel: "రైతు పూర్తి పేరు",
    phoneLabel: "నమోదిత మొబైల్ సంఖ్య",
    districtLabel: "జిల్లా / మండలం",
    landSizeLabel: "సాగు భూమి విస్తీర్ణం",
    surveyNoLabel: "సర్వే / పట్టా నంబర్",
    aadhaarLabel: "ఆధార్ నంబర్ (ధృవీకరణ కోసం చివరి 4 అంకెలు)",
    notesLabel: "దరఖాస్తు వివరణ / పంట వివరాలు",
    submitAppBtn: "దరఖాస్తు సమర్పించండి",
    submittingBtn: "నమోదు అవుతోంది...",
    closeBtn: "మూసివేయి",
    printBtn: "ప్రింట్ / PDF సేవ్ చేయండి",
    doneBtn: "పూర్తయింది"
  },
  kn: {
    portalTag: "ಸರ್ಕಾರಿ ನೇರ ಲಾಭ ವರ್ಗಾವಣೆ (DBT) ಮತ್ತು ಸಬ್ಸಿಡಿಗಳ ಪೋರ್ಟಲ್",
    portalTitle: "ಸರ್ಕಾರಿ ಯೋಜನೆಗಳ ಪೋರ್ಟಲ್",
    portalSubtitle: "ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಕೃಷಿ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ, ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಅರ್ಜಿ ಲಿಂಕ್‌ಗಳನ್ನು ನೇರವಾಗಿ ಬಳಸಿ ಮತ್ತು ಕೃಷಿ ಭವನದ ಪರಿಶೀಲನೆ ವಿವರಗಳೊಂದಿಗೆ ನೈಜ-ಸಮಯದ ಅರ್ಜಿ ಸ್ಥಿತಿಯನ್ನು ಟ್ರ್ಯಾಕ್ ಮಾಡಿ.",
    activeSchemesStat: "ಸಕ್ರಿಯ ಯೋಜನೆಗಳು",
    appliedByYouStat: "ನೀವು ಅರ್ಜಿ ಸಲ್ಲಿಸಿದವು",
    officialPortalsStat: "ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ಗಳು",
    searchPlaceholder: "ಯೋಜನೆಯ ಹೆಸರು, ಕೀವರ್ಡ್ ಮೂಲಕ ಹುಡುಕಿ (ಉದಾ: KCC, PM-KISAN, ಸೋಲಾರ್, ವಿಮೆ)...",
    showingSchemes: "ತೋರಿಸಲಾಗುತ್ತಿದೆ: {count} ಯೋಜನೆಗಳು",
    clear: "ತೆರವುಗೊಳಿಸಿ",
    categories: {
      'All': 'ಎಲ್ಲಾ',
      'Top Recommended': '🎯 ಶಿಫಾರಸು ಮಾಡಲಾದ ಯೋಜನೆಗಳು',
      'Financial Assistance': 'ಆರ್ಥಿಕ ನೆರವು',
      'Crop Insurance': 'ಬೆಳೆ ವಿಮೆ',
      'Credit & Loans': 'ಸಾಲಗಳು ಮತ್ತು ಕ್ರೆಡಿಟ್',
      'Irrigation & Water': 'ನೀರಾವರಿ ಮತ್ತು ನೀರು',
      'Equipment & Machinery': 'ಕೃಷಿ ಯಂತ್ರೋಪಕರಣಗಳು',
      'Solar & Energy': 'ಸೌರ ಮತ್ತು ಇಂಧನ',
      'Soil & Nutrient Health': 'ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಮತ್ತು ಪರೀಕ್ಷೆ',
      'Organic & Sustainable': 'ಸಾವಯವ ಕೃಷಿ',
      'Tamil Nadu State Scheme': 'ತಮಿಳುನಾಡು ರಾಜ್ಯ ಯೋಜನೆಗಳು'
    },
    availableSchemesHeading: "ಲಭ್ಯವಿರುವ ಬೆಂಬಲ ಯೋಜನೆಗಳು",
    availableSchemesSub: "ಪ್ರತಿ ಯೋಜನೆಯ ಕಾರ್ಡ್‌ನ ಕೆಳಭಾಗದಲ್ಲಿ ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಅರ್ಜಿ ಲಿಂಕ್‌ಗಳನ್ನು ನೇರವಾಗಿ ನೀಡಲಾಗಿದೆ.",
    centralScheme: "ಕೇಂದ್ರ ಯೋಜನೆ",
    stateScheme: "ತಮಿಳುನಾಡು ರಾಜ್ಯ ಯೋಜನೆ",
    financialBenefitLabel: "ಆರ್ಥಿಕ ಪ್ರಯೋಜನ",
    eligibilityLabel: "ಅರ್ಹತೆ",
    requiredDocsLabel: "ಅಗತ್ಯ ದಾಖಲೆಗಳು",
    officialLinkBtn: "ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಅರ್ಜಿ ಲಿಂಕ್",
    detailsBtn: "ವಿವರಗಳು",
    applyAndTrackBtn: "ಅರ್ಜಿ ಸಲ್ಲಿಸಿ & ಟ್ರ್ಯಾಕ್ ಮಾಡಿ",
    viewAppliedStatusBtn: "ಅರ್ಜಿ ಸ್ಥಿತಿ ವೀಕ್ಷಿಸಿ",
    appliedStatusTitle: "ನಿಮ್ಮ ಅರ್ಜಿ ಸ್ಥಿತಿ",
    activeText: "ಸಕ್ರಿಯ",
    appliedStatusDesc: "ನೀವು ಸಲ್ಲಿಸಿದ ಅರ್ಜಿಗಳ ನೈಜ-ಸಮಯದ ಪರಿಶೀಲನಾ ಪ್ರಗತಿ, ನಿಯೋಜಿತ ಕೃಷಿ ಭವನ ಕಚೇರಿ ಮತ್ತು ಮಂಜೂರಾತಿ ಹಂತಗಳು.",
    noActiveAppsTitle: "ಇನ್ನೂ ಯಾವುದೇ ಸಕ್ರಿಯ ಅರ್ಜಿಗಳಿಲ್ಲ",
    noActiveAppsDesc: "ಪರಿಶೀಲನಾ ಪ್ರಗತಿಯನ್ನು ದಾಖಲಿಸಲು ಮತ್ತು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ಯಾವುದೇ ಯೋಜನೆಯ ಮೇಲೆ 'ಅರ್ಜಿ ಸಲ್ಲಿಸಿ & ಟ್ರ್ಯಾಕ್ ಮಾಡಿ' ಕ್ಲಿಕ್ ಮಾಡಿ.",
    quickApplyBtn: "ತ್ವರಿತ ಅರ್ಜಿ",
    refNumberLabel: "ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ",
    submittedOnLabel: "ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ",
    verificationProgressLabel: "ಪರಿಶೀಲನಾ ಪ್ರಗತಿ",
    stageOf: "ಹಂತ {current} / {total}",
    stages: {
      1: "ಸಲ್ಲಿಸಲಾಗಿದೆ",
      2: "ದಾಖಲೆ ಪರಿಶೀಲನೆ",
      3: "ಕ್ಷೇತ್ರ ತಪಾಸಣೆ",
      4: "ಮಂಜೂರಾಗಿದೆ"
    },
    liveTimelineBtn: "ಲೈವ್ ಟೈಮ್‌ಲೈನ್",
    receiptSlipBtn: "ಸ್ವೀಕೃತಿ ರಸೀದಿ",
    cancelAppBtn: "ಅರ್ಜಿ ರದ್ದುಮಾಡಿ",
    statusLabels: {
      applied: "ಅರ್ಜಿ ಸಲ್ಲಿಸಲಾಗಿದೆ",
      pending: "ಬಾಕಿ ಇದೆ",
      underReview: "ಪರಿಶೀಲನೆಯಲ್ಲಿದೆ",
      underVerification: "ಪರಿಶೀಲನೆ ಪ್ರಗತಿಯಲ್ಲಿದೆ",
      approved: "ಅನುಮೋದಿಸಲಾಗಿದೆ & ಸಕ್ರಿಯ",
      rejected: "ತಿರಸ್ಕರಿಸಲಾಗಿದೆ",
      completed: "ಪೂರ್ಣಗೊಂಡಿದೆ"
    },
    successMsgTemplate: '"{name}" ಯೋಜನೆಗೆ ಅರ್ಜಿ ಯಶಸ್ವಿಯಾಗಿ ನೋಂದಣಿಯಾಗಿದೆ! ಉಲ್ಲೇಖ ಐಡಿ: {ref}',
    cancelSuccessMsg: "ಅರ್ಜಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ ಮತ್ತು ತೆಗೆದುಹಾಕಲಾಗಿದೆ.",
    directoryTag: "ಸರ್ಕಾರಿ ಪೋರ್ಟಲ್ ಡೈರೆಕ್ಟರಿ",
    directoryTitle: "ಅಧಿಕೃತ ಕೇಂದ್ರ ಮತ್ತು ರಾಜ್ಯ ಕೃಷಿ ಪೋರ್ಟಲ್‌ಗಳು",
    directoryDesc: "ಕೃಷಿ ಸಚಿವಾಲಯದ ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ಗಳು, ರಾಜ್ಯ ಇಲಾಖೆಗಳು ಮತ್ತು ನೇರ ಲಾಭ ವರ್ಗಾವಣೆ (DBT) ತಾಣಗಳಿಗೆ ನೇರ ಪ್ರವೇಶ.",
    portals: {
      pmkisan: { title: "ಪಿಎಂ-ಕಿಸಾನ್ ಪೋರ್ಟಲ್", desc: "ವರ್ಷಕ್ಕೆ ₹6,000 ನೇರ ಲಾಭ ವರ್ಗಾವಣೆ ನೋಂದಣಿ ಮತ್ತು ಇ-ಕೆವೈಸಿ ಸ್ಥಿತಿ", tag: "ಕೇಂದ್ರ DBT" },
      pmfby: { title: "ಪಿಎಂ ಫಸಲ್ ಬಿಮಾ (PMFBY)", desc: "ಬೆಳೆ ವಿಮೆ ನೋಂದಣಿ, ಪಾಲಿಸಿ ಪ್ರಮಾಣಪತ್ರ ಮತ್ತು ಕ್ಲೈಮ್ ಟ್ರ್ಯಾಕಿಂಗ್", tag: "ವಿಮೆ" },
      smam: { title: "ಕೃಷಿ ಯಾಂತ್ರೀಕರಣ DBT", desc: "ಟ್ರ್ಯಾಕ್ಟರ್, ಟಿಲ್ಲರ್‌ಗಳ ಮೇಲೆ 50% ವರೆಗೆ ಸಬ್ಸಿಡಿ (SMAM)", tag: "ಯಂತ್ರೋಪಕರಣ" },
      pmksy: { title: "ಪಿಎಂಕೆಎಸ್ವೈ ಸೂಕ್ಷ್ಮ ನೀರಾವರಿ", desc: "ಹನಿ ಮತ್ತು ತುಂತುರು ನೀರಾವರಿ ಸಬ್ಸಿಡಿ ಪೋರ್ಟಲ್", tag: "ನೀರಾವರಿ" },
      shc: { title: "ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್ ಪೋರ್ಟಲ್", desc: "ಉಚಿತ ಮಣ್ಣು ಪರೀಕ್ಷೆಯ ಫಲಿತಾಂಶಗಳು ಮತ್ತು ಗೊಬ್ಬರ ಶಿಫಾರಸುಗಳು", tag: "ಮಣ್ಣು ಪರೀಕ್ಷೆ" },
      kusum: { title: "ಪಿಎಂ-ಕುಸುಮ್ ಸೌರ ಯೋಜನೆ", desc: "ಸೌರ ಕೃಷಿ ನೀರಿನ ಪಂಪ್‌ಗಳಿಗೆ 60% ವರೆಗೆ ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ", tag: "ಸೌರ ಇಂಧನ" },
      kcc: { title: "ಜನಸಮರ್ಥ ಕೆಸಿಸಿ ಪೋರ್ಟಲ್", desc: "4% ರಿಯಾಯಿತಿ ಬಡ್ಡಿಯಲ್ಲಿ ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ ಸಾಲ ಪೋರ್ಟಲ್", tag: "ಸಾಲ ನೆರವು" },
      tn: { title: "ತಮಿಳುನಾಡು ಅಗ್ರಿನೆಟ್", desc: "ಉಳವರ್ ಸಂತೆ, ಉಳವನ್ ಆಪ್ ಮತ್ತು ರೈತ ಕಲ್ಯಾಣ ಯೋಜನೆಗಳು", tag: "ತಮಿಳುನಾಡು" }
    },
    modalApplyTitle: "{name} ಯೋಜನೆಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ",
    farmerNameLabel: "ರೈತರ ಪೂರ್ಣ ಹೆಸರು",
    phoneLabel: "ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
    districtLabel: "ಜಿಲ್ಲೆ / ತಾಲ್ಲೂಕು",
    landSizeLabel: "ಕೃಷಿ ಭೂಮಿಯ ವಿಸ್ತೀರ್ಣ",
    surveyNoLabel: "ಸರ್ವೆ / ಪಹಣಿ ಸಂಖ್ಯೆ",
    aadhaarLabel: "ಆಧಾರ್ ಸಂಖ್ಯೆ (ಇ-ಕೆವೈಸಿ ಪರಿಶೀಲನೆಗಾಗಿ ಕೊನೆಯ 4 ಅಂಕಿಗಳು)",
    notesLabel: "ಅರ್ಜಿ ವಿವರಗಳು / ಬೆಳೆ ವಿವರಗಳು",
    submitAppBtn: "ಅರ್ಜಿ ಸಲ್ಲಿಸಿ",
    submittingBtn: "ನೋಂದಾಯಿಸಲಾಗುತ್ತಿದೆ...",
    closeBtn: "ಮುಚ್ಚಿ",
    printBtn: "ಮುದ್ರಿಸಿ / PDF ಉಳಿಸಿ",
    doneBtn: "ಮುಗಿದಿದೆ"
  }
};

// Localized Scheme Data for all 12 schemes across EN, TA, ML, HI, TE, KN
const SCHEME_TRANSLATIONS = {
  scheme_pmkisan: {
    en: {
      name: "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
      name_alt: "PM-KISAN Income Support",
      description: "Direct income support scheme providing ₹6,000 per year in three equal installments of ₹2,000 to all landholding farmer families via Direct Benefit Transfer (DBT).",
      benefits: "₹6,000 per year paid in three 4-monthly installments of ₹2,000 directly via DBT into bank accounts.",
      eligibility: "All small and marginal landholder farmer families with cultivable landholding in their names.",
      required_documents: "Aadhaar Card, Land Holding Ownership Proof (Patta / Chitta), Bank Passbook, Active Mobile Number."
    },
    ta: {
      name: "பிரதம மந்திரி கிசான் சம்மான் நிதி (PM-KISAN)",
      name_alt: "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
      description: "நேரடி பலன் பரிமாற்றம் (DBT) மூலம் அனைத்து நிலமுள்ள விவசாய குடும்பங்களுக்கும் ஆண்டுக்கு ₹6,000 மூன்று தவணைகளில் (தலா ₹2,000) வழங்கும் வருமான ஆதரவு திட்டம்.",
      benefits: "ஆண்டுக்கு ₹6,000 (DBT மூலம் தலா ₹2,000 வீதம் 3 தவணைகளில் நேரடியாக வங்கி கணக்கில் செலுத்தப்படும்).",
      eligibility: "தங்கள் பெயரில் சாகுபடி நிலம் வைத்துள்ள அனைத்து சிறு மற்றும் குறு விவசாய குடும்பங்கள்.",
      required_documents: "ஆதார் அட்டை, நில உரிமை ஆவணம் (பட்டா / சிட்டா), வங்கி கணக்கு புத்தகம், மொபைல் எண்."
    },
    ml: {
      name: "പ്രധാനമന്ത്രി കിസാൻ സമ്മാൻ നിധി (PM-KISAN)",
      name_alt: "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
      description: "ഭൂവുടമകളായ എല്ലാ കർഷക കുടുംബങ്ങൾക്കും പ്രതിവർഷം ₹6,000 (മൂന്ന് തുല്യ ഗഡുക്കളായി ₹2,000 വീതം) ബാങ്ക് അക്കൗണ്ടിലേക്ക് നേരിട്ട് നൽകുന്ന വരുമാന സഹായ പദ്ധതി (DBT).",
      benefits: "പ്രതിവർഷം ₹6,000 (DBT വഴി ₹2,000 വീതമുള്ള 3 ഗഡുക്കളായി ബാങ്ക് അക്കൗണ്ടിലേക്ക്).",
      eligibility: "സ്വന്തം പേരിൽ കൃഷിഭൂമിയുള്ള എല്ലാ ചെറുകിട നാമമാത്ര കർഷക കുടുംബങ്ങൾക്കും അർഹതയുണ്ട്.",
      required_documents: "ആധാർ കാർഡ്, ഭൂവുടമസ്ഥത തെളിയിക്കുന്ന രേഖ (പട്ടയം), ബാങ്ക് പാസ്സ്ബുക്ക്, മൊബൈൽ നമ്പർ."
    },
    hi: {
      name: "पीएम-किसान (प्रधानमंत्री किसान सम्मान निधि)",
      name_alt: "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
      description: "प्रत्यक्ष लाभ अंतरण (DBT) के माध्यम से सभी भूमिधारक किसान परिवारों को ₹6,000 प्रति वर्ष (तीन समान किश्तों में ₹2,000) प्रदान करने वाली आय सहायता योजना।",
      benefits: "₹6,000 प्रति वर्ष (DBT के माध्यम से ₹2,000 की 3 किस्तों में सीधे बैंक खाते में)।",
      eligibility: "अपने नाम पर कृषि योग्य भूमि रखने वाले सभी छोटे और सीमांत किसान परिवार।",
      required_documents: "आधार कार्ड, भूमि स्वामित्व प्रमाण (खतौनी/पट्टा), बैंक पासबुक, सक्रिय मोबाइल नंबर।"
    },
    te: {
      name: "పీఎం-కిసాన్ (ప్రధాన మంత్రి కిసాన్ సమ్మాన్ నిధి)",
      name_alt: "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
      description: "డైరెక్ట్ బెనిఫిట్ ట్రాన్స్‌ఫర్ (DBT) ద్వారా భూమి ఉన్న రైతు కుటుంబాలన్నింటికీ సంవత్సరానికి ₹6,000 (మూడు సమాన వాయిదాలలో ₹2,000) అందించే ప్రత్యక్ష ఆదాయ సహాయ పథకం.",
      benefits: "సంవత్సరానికి ₹6,000 (DBT ద్వారా ₹2,000 చొప్పున 3 విడతల్లో నేరుగా బ్యాంక్ ఖాతాలో జమ).",
      eligibility: "తమ పేరు మీద సాగు భూమి ఉన్న చిన్న మరియు సన్నకారు రైతు కుటుంబాలన్నీ అర్హులు.",
      required_documents: "ఆధార్ కార్డు, పట్టాదార్ పాస్‌బుక్ / భూమి యాజమాన్య పత్రాలు, బ్యాంక్ ఖాతా పాస్‌బుక్, మొబైల్ సంఖ్య."
    },
    kn: {
      name: "ಪಿಎಂ-ಕಿಸಾನ್ (ಪ್ರಧಾನ ಮಂತ್ರಿ ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ)",
      name_alt: "PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)",
      description: "ನೇರ ಲಾಭ ವರ್ಗಾವಣೆ (DBT) ಮೂಲಕ ಎಲ್ಲಾ ಭೂಹಿಡುವಳಿದಾರ ರೈತ ಕುಟುಂಬಗಳಿಗೆ ವರ್ಷಕ್ಕೆ ₹6,000 (ಮೂರು ಕಂತುಗಳಲ್ಲಿ ತಲಾ ₹2,000) ನೀಡುವ ಆದಾಯ ಬೆಂಬಲ ಯೋಜನೆ.",
      benefits: "ವರ್ಷಕ್ಕೆ ₹6,000 (DBT ಮೂಲಕ ₹2,000 ರ 3 ಕಂತುಗಳಲ್ಲಿ ನೇರವಾಗಿ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ಜಮೆ).",
      eligibility: "ತಮ್ಮ ಹೆಸರಿನಲ್ಲಿ ಕೃಷಿ ಭೂಮಿ ಹೊಂದಿರುವ ಎಲ್ಲಾ ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ರೈತ ಕುಟುಂಬಗಳು.",
      required_documents: "ಆಧಾರ್ ಕಾರ್ಡ್, ಪಹಣಿ / ಭೂಮಿ ದಾಖಲೆ (RTC/ಪಟ್ಟಾ), ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್, ಮೊಬೈಲ್ ಸಂಖ್ಯೆ."
    }
  },
  scheme_pmfby: {
    en: {
      name: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      name_alt: "National Crop Insurance Scheme",
      description: "Comprehensive crop insurance policy safeguarding farmers against non-preventable natural risks, drought, floods, pests, plant diseases, and post-harvest crop losses.",
      benefits: "Up to 100% claim coverage for crop failure. Minimal farmer premium: 1.5% for Rabi, 2% for Kharif, 5% for commercial crops.",
      eligibility: "All farmers cultivating notified crops in notified areas, including sharecroppers and tenant farmers.",
      required_documents: "Land Record Certificate (Patta/Chitta/Adangal), Sowing Certificate/Crop Declaration, Bank Passbook, Aadhaar Card."
    },
    ta: {
      name: "பிரதம மந்திரி பயிர் காப்பீட்டுத் திட்டம் (PMFBY)",
      name_alt: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      description: "இயற்கை சீற்றங்கள், வறட்சி, வெள்ளம், பூச்சிகள் மற்றும் அறுவடைக்கு பிந்தைய இழப்புகளிலிருந்து விவசாயிகளை பாதுகாக்கும் விரிவான பயிர் காப்பீட்டு திட்டம்.",
      benefits: "பயிர் இழப்பிற்கு 100% வரை இழப்பீட்டு கவரேஜ். மிகக் குறைந்த பிரீமியம் (ரபிக்கு 1.5%, காரீபிற்கு 2%, தோட்டக்கலைக்கு 5%).",
      eligibility: "அறிவிக்கப்பட்ட பகுதிகளில் அறிவிக்கப்பட்ட பயிர்களை பயிரிடும் குத்தகைதாரர்கள் உட்பட அனைத்து விவசாயிகள்.",
      required_documents: "நில உரிமை ஆவணம் (பட்டா/சிட்டா/அடங்கல்), விதைப்பு சான்றிதழ், வங்கி கணக்கு புத்தகம், ஆதார் அட்டை."
    },
    ml: {
      name: "പ്രധാനമന്ത്രി ഫസൽ ബീമാ യോജന (PMFBY)",
      name_alt: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      description: "പ്രകൃതിക്ഷോഭങ്ങൾ, വരൾച്ച, പ്രളയം, കീടബാധകൾ, വിളവെടുപ്പിനു ശേഷമുള്ള നഷ്ടങ്ങൾ എന്നിവയിൽ നിന്ന് കർഷകർക്ക് സംരക്ഷണം നൽകുന്ന സമഗ്ര വിള ഇൻഷുറൻസ് പദ്ധതി.",
      benefits: "വിളനാശത്തിന് 100% വരെ ഇൻഷുറൻസ് പരിരക്ഷ. കർഷകർക്ക് കുറഞ്ഞ പ്രീമിയം നിരക്ക് (1.5% - 5%).",
      eligibility: "വിജ്ഞാപനം ചെയ്ത പ്രദേശങ്ങളിൽ നിശ്ചിത വിളകൾ കൃഷി ചെയ്യുന്ന എല്ലാ കർഷകർക്കും പാട്ടക്കർഷകർക്കും അർഹതയുണ്ട്.",
      required_documents: "ഭൂമിയുടെ രേഖകൾ (പട്ടയം/കരം രസീത്), കൃഷി ഇറക്കിയ സർട്ടിഫിക്കറ്റ്, ബാങ്ക് പാസ്സ്ബുക്ക്, ആധാർ കാർഡ്."
    },
    hi: {
      name: "प्रधानमंत्री फसल बीमा योजना (PMFBY)",
      name_alt: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      description: "प्राकृतिक आपदाओं, सूखे, बाढ़, कीटों, रोगों और कटाई के बाद के नुकसान से किसानों को सुरक्षा प्रदान करने वाली व्यापक फसल बीमा नीति।",
      benefits: "फसल नुकसान पर 100% तक दावा कवरेज। न्यूनतम प्रीमियम: रबी 1.5%, खरीफ 2%, वाणिज्यिक फसलें 5%।",
      eligibility: "अधिसूचित क्षेत्रों में अधिसूचित फसलें उगाने वाले सभी किसान, जिनमें बटाईदार और काश्तकार शामिल हैं।",
      required_documents: "भूमि रिकॉर्ड (खसरा/खतौनी), बुवाई प्रमाण पत्र, बैंक पासबुक, आधार कार्ड।"
    },
    te: {
      name: "ప్రధాన మంత్రి ఫసల్ బీమా యోజన (PMFBY)",
      name_alt: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      description: "ప్రకృతి వైపరీత్యాలు, కరువు, వరదలు, తెగుళ్లు మరియు పంట కోత అనంతర నష్టాల నుండి రైతులకు రక్షణ కల్పించే సమగ్ర పంటల బీమా పథకం.",
      benefits: "పంట నష్టానికి 100% వరకు క్లెయిమ్ కవరేజ్. కనీస ప్రీమియం: రబీకి 1.5%, ఖరీఫ్‌కు 2%, వాణిజ్య పంటలకు 5%.",
      eligibility: "నోటిఫై చేసిన ప్రాంతాల్లో పంటలు సాగు చేసే రైతులు, కౌలు రైతులు అందరూ అర్హులు.",
      required_documents: "భూమి రికార్డులు (పట్టా/అడంగల్), విత్తన సర్టిఫికేట్, బ్యాంక్ పాస్‌బుక్, ఆధార్ కార్డు."
    },
    kn: {
      name: "ಪ್ರಧಾನ ಮಂತ್ರಿ ಫಸಲ್ ಬಿಮಾ ಯೋಜನೆ (PMFBY)",
      name_alt: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      description: "ನೈಸರ್ಗಿಕ ವಿಕೋಪಗಳು, ಬರ, ಪ್ರವಾಹ, ಕೀಟಬಾಧೆ ಮತ್ತು ಕೊಯ್ಲಿನ ನಂತರದ ನಷ್ಟಗಳಿಂದ ರೈತರನ್ನು ರಕ್ಷಿಸುವ ಸಮಗ್ರ ಬೆಳೆ ವಿಮಾ ಯೋಜನೆ.",
      benefits: "ಬೆಳೆ ನಷ್ಟಕ್ಕೆ 100% ವರೆಗೆ ವಿಮಾ ಪರಿಹಾರ. ಕನಿಷ್ಠ ಪ್ರೀಮಿಯಂ: ರಬಿಗೆ 1.5%, ಖಾರೀಫ್‌ಗೆ 2%, ವಾಣಿಜ್ಯ ಬೆಳೆಗಳಿಗೆ 5%.",
      eligibility: "ಅಧಿಸೂಚಿತ ಪ್ರದೇಶಗಳಲ್ಲಿ ಬೆಳೆ ಬೆಳೆಯುವ ಎಲ್ಲಾ ರೈತರು ಮತ್ತು ಗೇಣಿದಾರರು ಅರ್ಹರು.",
      required_documents: "ಪಹಣಿ (RTC), ಬಿತ್ತನೆ ದೃಢೀಕರಣ ಪತ್ರ, ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್, ಆಧಾರ್ ಕಾರ್ಡ್."
    }
  },
  scheme_kcc: {
    en: {
      name: "Kisan Credit Card (KCC) Scheme",
      name_alt: "Subsidized Institutional Crop Loan",
      description: "Provides flexible, low-cost institutional credit to farmers for cultivation expenses, crop inputs, farm maintenance, animal husbandry, and allied operations.",
      benefits: "Revolving credit limit up to ₹3,00,000 at effective 4% annual interest rate. Collateral-free credit up to ₹1.60 Lakhs.",
      eligibility: "All individual farmers, joint cultivators, tenant farmers, oral lessees, sharecroppers, and Self-Help Groups (SHGs).",
      required_documents: "Land ownership records/tenancy proof, Land cultivation certificates, Identity proof (Aadhaar/Voter ID), Photographs."
    },
    ta: {
      name: "கிசான் கடன் அட்டை திட்டம் (KCC)",
      name_alt: "Kisan Credit Card (KCC) Scheme",
      description: "பயிர்கள் சாகுபடி, உரங்கள் வாங்குதல், பண்ணை பராமரிப்பு மற்றும் கால்நடை வளர்ப்பிற்காக குறைந்த வட்டியில் நெகிழ்வான வங்கி கடன் வழங்கும் திட்டம்.",
      benefits: "ஆண்டுக்கு 4% மானிய வட்டியில் ₹3,00,000 வரை சுழலும் கடன் வரம்பு. ₹1.60 லட்சம் வரை பிணையம் தேவையில்லை.",
      eligibility: "தனிநபர் நில உரிமையாளர்கள், குத்தகை விவசாயிகள், பங்கு சாகுபடியாளர்கள் மற்றும் சுய உதவிக் குழுக்கள்.",
      required_documents: "நில உரிமை ஆவணம்/குத்தகை ஒப்பந்தம், சாகுபடி சான்றிதழ், அடையாள அட்டை (ஆதார்), பாஸ்போர்ட் புகைப்படங்கள்."
    },
    ml: {
      name: "കിസാൻ ക്രെഡിറ്റ് കാർഡ് (KCC) പദ്ധതി",
      name_alt: "Kisan Credit Card (KCC) Scheme",
      description: "കൃഷിച്ചെലവുകൾ, വിത്തുകൾ, വളങ്ങൾ വാങ്ങൽ, കന്നുകാലി വളർത്തൽ എന്നിവക്കായി കർഷകർക്ക് കുറഞ്ഞ പലിശ നിരക്കിൽ ബാങ്ക് വായ്പ ലഭ്യമാക്കുന്ന പദ്ധതി.",
      benefits: "4% കുറഞ്ഞ പലിശ നിരക്കിൽ ₹3,00,000 വരെ വായ്പാ പരിധി. ₹1.60 ലക്ഷം വരെ ഈട് ആവശ്യമಿಲ್ಲ.",
      eligibility: "സ്വന്തമായി ഭൂമിയുള്ള കർഷകർ, പാട്ടക്കർഷകർ, സ്വയംസഹായ സംഘങ്ങൾ (SHG) എന്നിവർക്ക് അപേക്ഷിക്കാം.",
      required_documents: "ഭൂമിയുടെ ഉടമസ്ഥാവകാശ രേഖകൾ, കൃഷി സർട്ടിഫിക്കറ്റ്, തിരിച്ചറിയൽ കാർഡ് (ആധാർ), ഫോട്ടോ."
    },
    hi: {
      name: "किसान क्रेडिट कार्ड (KCC) योजना",
      name_alt: "Kisan Credit Card (KCC) Scheme",
      description: "फसल उत्पादन, बीज-खाद खरीद, कृषि रखरखाव और पशुपालन गतिविधियों के लिए किसानों को कम ब्याज पर संस्थागत ऋण प्रदान करता है।",
      benefits: "4% की प्रभावी रियायती वार्षिक ब्याज दर पर ₹3,00,000 तक परिक्रामी ऋण सीमा। ₹1.60 लाख तक बिना गारंटी ऋण।",
      eligibility: "सभी व्यक्तिगत किसान, संयुक्त काश्तकार, पट्टेदार किसान और स्वयं सहायता समूह (SHG)।",
      required_documents: "भूमि स्वामित्व रिकॉर्ड / पट्टा दस्तावेज, फसल पैटर्न प्रमाण पत्र, पहचान पत्र (आधार/मतदाता पहचान पत्र), फोटो।"
    },
    te: {
      name: "కిసాన్ క్రెడిట్ కార్డ్ (KCC) పథకం",
      name_alt: "Kisan Credit Card (KCC) Scheme",
      description: "పంటల సాగు ఖర్చులు, ఎరువులు, విత్తనాల కొనుగోలు, పశుపోషణ కోసం రైతులకు తక్కువ వడ్డీతో బ్యాంక్ రుణాలు అందించే పథకం.",
      benefits: "4% రాయితీ వార్షిక వడ్డీ రేటుతో ₹3,00,000 వరకు రుణం. ₹1.60 లక్షల వరకు ఎటువంటి హామీ అవసరం లేదు.",
      eligibility: "వ్యక్తిగత భూయజమానులు, కౌలు రైతులు, వాటాదారులు మరియు స్వయం సహాయక సంఘాలు (SHG).",
      required_documents: "భూమి యాజమాన్య పత్రాలు, సాగు ధృవీకరణ పత్రం, గుర్తింపు కార్డు (ఆధార్), పాస్‌పోర్ట్ సైజ్ ఫోటోలు."
    },
    kn: {
      name: "ಕಿಸಾನ್ ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್ (KCC) ಯೋಜನೆ",
      name_alt: "Kisan Credit Card (KCC) Scheme",
      description: "ಬೆಳೆ ಉತ್ಪಾದನಾ ವೆಚ್ಚಗಳು, ಗೊಬ್ಬರ, ಕೃಷಿ ನಿರ್ವಹಣೆ ಮತ್ತು ಹೈನುಗಾರಿಕೆಗಾಗಿ ರೈತರಿಗೆ ರಿಯಾಯಿತಿ ಬಡ್ಡಿದರದಲ್ಲಿ ಬ್ಯಾಂಕ್ ಸಾಲ ಒದಗಿಸುವ ಯೋಜನೆ.",
      benefits: "4% ರಿಯಾಯಿತಿ ಬಡ್ಡಿದರದಲ್ಲಿ ₹3,00,000 ವರೆಗೆ ಸಾಲ ಮಿತಿ. ₹1.60 ಲಕ್ಷದವರೆಗೆ ಯಾವುದೇ ಭದ್ರತೆ ಅಗತ್ಯವಿಲ್ಲ.",
      eligibility: "ಸ್ವಂತ ಜಮೀನು ಹೊಂದಿರುವ ರೈತರು, ಗೇಣಿದಾರರು ಮತ್ತು ಸ್ವಸಹಾಯ ಸಂಘಗಳು (SHG) ಅರ್ಹರು.",
      required_documents: "ಆರ್‌ಟಿಸಿ/ಭೂಮಿ ದಾಖಲೆಗಳು, ಬೆಳೆ ದೃಢೀಕರಣ ಪತ್ರ, ಗುರುತಿನ ಚೀಟಿ (ಆಧಾರ್), ಭಾವಚಿತ್ರ."
    }
  },
  scheme_pmksy: {
    en: {
      name: "PM Krishi Sinchayee Yojana (PMKSY - Per Drop More Crop)",
      name_alt: "Micro Irrigation Drip & Sprinkler Subsidy",
      description: "Promotes micro-irrigation systems (Drip and Sprinkler) to achieve 'Per Drop More Crop', conserving farm water while maximizing crop yields and fertilizer use efficiency.",
      benefits: "Capital subsidy of 55% for Small and Marginal farmers and 45% for other farmers on drip and sprinkler installations.",
      eligibility: "All landholding farmers having an assured source of water (borewell, open well, farm pond, or canal).",
      required_documents: "Land ownership documents (Patta, Chitta, FMB sketch), Soil and Water test report, Aadhaar Card, Bank Passbook, Supplier Quotation."
    },
    ta: {
      name: "பிரதம மந்திரி நுண்ணீர்ப்பாசன திட்டம் (PMKSY)",
      name_alt: "PM Krishi Sinchayee Yojana (PMKSY)",
      description: "'ஒரு துளிக்கு அதிக பயிர்' என்ற நோக்கில் சொட்டுநீர் மற்றும் தெளிப்பு நீர் பாசன அமைப்புகளை அமைக்க விவசாயிகளுக்கு மானியம் வழங்கும் திட்டம்.",
      benefits: "சிறு மற்றும் குறு விவசாயிகளுக்கு 55% மானியம், பிற விவசாயிகளுக்கு 45% மூலதன மானியம்.",
      eligibility: "பாசன நீர் ஆதாரம் (கிணறு, ஆழ்துளை கிணறு, குட்டை) கொண்ட அனைத்து நில உரிமையாளர் விவசாயிகள்.",
      required_documents: "நில ஆவணங்கள் (பட்டா, சிட்டா, வரைபடம்), மண் மற்றும் நீர் ஆய்வு அறிக்கை, ஆதார் அட்டை, விலைப்புள்ளி (Quotation)."
    },
    ml: {
      name: "പ്രധാനമന്ത്രി കൃഷി സിഞ്ചായി യോജന (PMKSY)",
      name_alt: "PM Krishi Sinchayee Yojana (PMKSY)",
      description: "'ഓരോ തുള്ളിയിലും കൂടുതൽ വിളവ്' ലക്ഷ്യമിട്ട് ഡ്രിപ്പ്, സ്പ്രിങ്ക്ലർ ജലസേചന സംവിധാനങ്ങൾ സ്ഥാപിക്കുന്നതിന് സബ്സിഡി നൽകുന്ന പദ്ധതി.",
      benefits: "ചെറുകിട നാമമാത്ര കർഷകർക്ക് 55% വരെയും മറ്റ് കർഷകർക്ക് 45% വരെയും മൂലಧನ സബ്സിഡി.",
      eligibility: "കൃഷിഭൂമിയും ജലസ്രോതസ്സും (കിണർ, കുഴൽക്കിണർ, കുളം) ഉള്ള എല്ലാ കർഷകർക്കും അർಹതയുണ്ട്.",
      required_documents: "ഭൂമിയുടെ രേഖകൾ (പട്ടയം), മണ്ണ്-ജല പരിശോധനാ റിപ്പോർട്ട്, ആധാർ കാർഡ്, അംഗീകൃത ക്വട്ടേഷൻ."
    },
    hi: {
      name: "पीएम कृषि सिंचाई योजना (PMKSY - हर खेत को पानी)",
      name_alt: "PM Krishi Sinchayee Yojana (PMKSY)",
      description: "'प्रति बूंद अधिक फसल' प्राप्त करने, खेत के पानी को संरक्षित करने और उपज बढ़ाने के लिए ड्रिप और स्प्रिंकलर माइक्रो-इरिगेशन सिस्टम को बढ़ावा देता है।",
      benefits: "ड्रिप और स्प्रिंकलर सिंचाई प्रणालियों की स्थापना पर छोटे और सीमांत किसानों के लिए 55% और अन्य के लिए 45% पूंजीगत सब्सिडी।",
      eligibility: "निश्चित जल स्रोत (नलकूप, कुआं, तालाब या नहर) वाले सभी भूमिधारक किसान।",
      required_documents: "भूमि स्वामित्व दस्तावेज (खसरा/खतौनी/नक्शा), मृदा एवं जल परीक्षण रिपोर्ट, आधार कार्ड, बैंक पासबुक, कोटेशन।"
    },
    te: {
      name: "పీఎం కృషి సించాయి యోజన (PMKSY - సూక్ష్మ నీటిపారుదల)",
      name_alt: "PM Krishi Sinchayee Yojana (PMKSY)",
      description: "'ప్రతి చుక్కకు ఎక్కువ పంట' లక్ష్యంతో డ్రిప్ మరియు స్ప్రింక్లర్ సూక్ష్మ నీటిపారుదల వ్యవస్థలను ఏర్పాటు చేయడానికి సబ్సిడీ అందించే పథకం.",
      benefits: "చిన్న మరియు సన్నకారు రైతులకు 55% వరకు, ఇతర రైతులకు 45% వరకు మూలధన సబ్సిడీ.",
      eligibility: "సాగునీటి వనరు (బోరుబావి, బావి, చెరువు) కలిగిన రైతులందరూ అర్హులు.",
      required_documents: "భూమి పత్రాలు (పట్టా/అడంగల్/ఎఫ్ఎంబి), మట్టి-నీటి పరీక్ష నివేదిక, ఆధార్ కార్డు, కొటేషన్."
    },
    kn: {
      name: "ಪಿಎಂ ಕೃಷಿ ಸಿಂಚಾಯಿ ಯೋಜನೆ (PMKSY - ಹನಿ ನೀರಾವರಿ)",
      name_alt: "PM Krishi Sinchayee Yojana (PMKSY)",
      description: "'ಪ್ರತಿ ಹನಿಗೆ ಹೆಚ್ಚು ಬೆಳೆ' ಗುರಿಯೊಂದಿಗೆ ಹನಿ ಮತ್ತು ತುಂತುರು ನೀರಾವರಿ ವ್ಯವಸ್ಥೆಗಳನ್ನು ಅಳವಡಿಸಲು ರೈತರಿಗೆ ಸಬ್ಸಿಡಿ ನೀಡುವ ಯೋಜನೆ.",
      benefits: "ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ರೈತರಿಗೆ 55% ವರೆಗೆ ಹಾಗೂ ಇತರ ರೈತರಿಗೆ 45% ವರೆಗೆ ಬಂಡವಾಳ ಸಬ್ಸಿಡಿ.",
      eligibility: "ಖಚಿತ ನೀರಿನ ಮೂಲ (ಬೋರ್‌ವೆಲ್, ಬಾವಿ, ಕೃಷಿ ಹೊಂಡ) ಹೊಂದಿರುವ ಎಲ್ಲಾ ಜಮೀನ್ದಾರ ರೈತರು.",
      required_documents: "ಆರ್‌ಟಿಸಿ/ಭೂಮಿ ದಾಖಲೆಗಳು, ಮಣ್ಣು ಮತ್ತು ನೀರಿನ ಪರೀಕ್ಷಾ ವರದಿ, ಆಧಾರ್ ಕಾರ್ಡ್, ಕೊಟೇಶನ್."
    }
  },
  scheme_pmkusum: {
    en: {
      name: "PM-KUSUM (Solar Agricultural Pumps Scheme)",
      name_alt: "Solar Water Pumping Subsidies",
      description: "Enables farmers to install standalone off-grid solar agricultural water pumps and solarize existing grid-connected agricultural pumps with massive government subsidies.",
      benefits: "60% direct subsidy (30% Central + 30% State Govt), 30% bank loan. The farmer pays only 10% of total system cost.",
      eligibility: "Individual farmers, farmer groups, cooperatives, and Water User Associations having cultivable land with a water source.",
      required_documents: "Land record documents (Patta / Chitta), Aadhaar Card, Bank account passbook, Electricity connection details."
    },
    ta: {
      name: "பி.எம் குசும் சோலார் பம்பு திட்டம் (PM-KUSUM)",
      name_alt: "PM-KUSUM (Solar Agricultural Pumps Scheme)",
      description: "டீசல் பம்புகளுக்கு மாற்றாக தனித்த சோலார் விவசாய பம்புகளை நிறுவவும் மின் பம்புகளை சோலார் மயமாக்கவும் 60% வரை மானியம் வழங்கும் திட்டம்.",
      benefits: "60% நேரடி மானியம் (30% மத்திய அரசு + 30% மாநில அரசு), 30% வங்கி கடன். விவசாயி பங்கு வெறும் 10% மட்டுமே.",
      eligibility: "சாகுபடி நிலம் மற்றும் நீர் ஆதாரம் கொண்ட தனிநபர் விவசாயிகள் மற்றும் விவசாய குழுக்கள்.",
      required_documents: "நில ஆவணங்கள் (பட்டா/சிட்டா), ஆதார் அட்டை, வங்கி பாஸ்புக், மின் இணைப்பு விவரங்கள்."
    },
    ml: {
      name: "പിഎം കുസും സോളാർ പമ്പ് പദ്ധതി (PM-KUSUM)",
      name_alt: "PM-KUSUM (Solar Agricultural Pumps Scheme)",
      description: "ഡീസൽ പമ്പുകൾക്ക് പകരമായി സോളാർ വാട്ടർ പമ്പുകൾ സ്ഥാപിക്കുന്നതിനും നിലവിലുള്ള പമ്പുകൾ സൗരോർജ്ജത്തിലേക്ക് മാറ്റുന്നതിനും സബ്സിഡി നൽകുന്ന പദ്ധതി.",
      benefits: "60% നേരിട്ടുള്ള സബ്സിഡി (30% കേന്ദ്രം + 30% സംസ്ഥാനം), 30% ബാങ്ക് വായ്പ. കർഷകന്റെ വിഹിതം 10% മാത്രം.",
      eligibility: "കൃഷിഭൂമിയും ജലസ്രോതസ്സുമുള്ള വ്യക്തിഗത കർഷകർക്കും കർഷക കൂട്ടായ്മകൾക്കും അപേക്ഷിക്കാം.",
      required_documents: "ഭൂമിയുടെ രേഖകൾ (പട്ടയം), ആധാർ കാർഡ്, ബാങ്ക് പാസ്സ്ബുക്ക്, ഫോട്ടോ."
    },
    hi: {
      name: "पीएम-कुसुम योजना (सौर कृषि पंप सब्सिडी)",
      name_alt: "PM-KUSUM (Solar Agricultural Pumps Scheme)",
      description: "किसानों को स्टैंडअलोन ऑफ-ग्रिड सोलर वॉटर पंप स्थापित करने और मौजूदा ग्रिड पंपों को सौर ऊर्जा में बदलने के लिए भारी सरकारी सब्सिडी प्रदान करता है।",
      benefits: "60% प्रत्यक्ष वित्तीय सब्सिडी (30% केंद्र + 30% राज्य सरकार), 30% बैंक ऋण। किसान को केवल 10% लागत देनी होगी।",
      eligibility: "कृषि योग्य भूमि और जल स्रोत वाले व्यक्तिगत किसान, जल उपभोक्ता संघ और सहकारी समितियां।",
      required_documents: "भूमि अभिलेख (खतौनी/पट्टा), आधार कार्ड, बैंक पासबुक, बिजली कनेक्शन विवरण (यदि लागू हो)।"
    },
    te: {
      name: "పీఎం-కుసుమ్ పథకం (సోలార్ అగ్రికల్చరల్ పంపులు)",
      name_alt: "PM-KUSUM (Solar Agricultural Pumps Scheme)",
      description: "రైతులు డీజిల్ పంపుల స్థానంలో సోలార్ వాటర్ పంపులను ఏర్పాటు చేసుకోవడానికి మరియు గ్రిడ్ పంపులను సౌరశక్తిగా మార్చడానికి భారీ సబ్సిడీ.",
      benefits: "60% ప్రత్యక్ష సబ్సిడీ (30% కేంద్రం + 30% రాష్ట్రం), 30% బ్యాంక్ రుణం. రైతు వాటా కేవలం 10% మాత్రమే.",
      eligibility: "సాగు భూమి మరియు నీటి వనరు కలిగిన వ్యక్తిగత రైతులు, రైతు బృందాలు మరియు సహకార సంఘాలు.",
      required_documents: "భూమి రికార్డులు (పట్టాదారు పాస్‌బుక్), ఆధార్ కార్డు, బ్యాంక్ ఖాతా వివరాలు, ఫోటో."
    },
    kn: {
      name: "ಪಿಎಂ-ಕುಸುಮ್ ಯೋಜನೆ (ಸೌರ ಕೃಷಿ ಪಂಪ್ ಸಬ್ಸಿಡಿ)",
      name_alt: "PM-KUSUM (Solar Agricultural Pumps Scheme)",
      description: "ರೈತರು ಡೀಸೆಲ್ ಪಂಪ್‌ಗಳ ಬದಲಿಗೆ ಸೌರಶಕ್ತಿ ಚಾಲಿತ ಕೃಷಿ ಪಂಪ್‌ಗಳನ್ನು ಅಳವಡಿಸಲು 60% ವರೆಗೆ ಸರ್ಕಾರಿ ಸಬ್ಸಿಡಿ ನೀಡುವ ಯೋಜನೆ.",
      benefits: "60% ನೇರ ಸಬ್ಸಿಡಿ (30% ಕೇಂದ್ರ + 30% ರಾಜ್ಯ ಸರ್ಕಾರ), 30% ಬ್ಯಾಂಕ್ ಸಾಲ. ರೈತರ ಪಾಲು ಕೇವಲ 10% ಮಾತ್ರ.",
      eligibility: "ಕೃಷಿ ಜಮೀನು ಮತ್ತು ನೀರಿನ ಮೂಲ ಹೊಂದಿರುವ ರೈತರು, ನೀರು ಬಳಕೆದಾರರ ಸಂಘಗಳು ಮತ್ತು ಸಹಕಾರ ಸಂಘಗಳು.",
      required_documents: "ಭೂಮಿ ದಾಖಲೆಗಳು (ಆರ್‌ಟಿಸಿ), ಆಧಾರ್ ಕಾರ್ಡ್, ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್, ವಿದ್ಯುತ್ ಸಂಪರ್ಕ ವಿವರಗಳು."
    }
  },
  scheme_smam: {
    en: {
      name: "Sub-Mission on Agricultural Mechanization (SMAM)",
      name_alt: "Farm Machinery & Tractor Subsidy",
      description: "Promotes agricultural mechanization by providing direct subsidies on modern agricultural machinery including tractors, power tillers, drone sprayers, rotavators, and harvesters.",
      benefits: "Direct financial subsidy ranging from 40% to 50% for individual farmers (up to 50% for SC/ST/Women/Marginal farmers).",
      eligibility: "Individual landholding farmers, farming self-help groups, cooperative societies, and custom hiring centers.",
      required_documents: "Aadhaar Card, Land holding records, Bank account details, Machinery quotation from approved manufacturers/dealers."
    },
    ta: {
      name: "வேளாண் இயந்திரமயமாக்கல் திட்டம் (SMAM / DBT)",
      name_alt: "Sub-Mission on Agricultural Mechanization (SMAM)",
      description: "டிராக்டர்கள், பவர் டில்லர்கள், ட்ரோன் தெளிப்பான்கள் மற்றும் அறுவடை இயந்திரங்கள் வாங்குவதற்கு 40% முதல் 50% வரை நேரடி மானியம் வழங்கும் திட்டம்.",
      benefits: "தனிநபர் விவசாயிகளுக்கு 40% முதல் 50% வரை மானியம்; வாடகை மையங்களுக்கு (CHC) 80% வரை நிதி உதவி.",
      eligibility: "நிலமுள்ள விவசாயிகள், உழவர் உற்பத்தியாளர் அமைப்புகள் மற்றும் வேளாண் தொழில்முனைவோர்.",
      required_documents: "ஆதார் அட்டை, நில உரிமை ஆவணங்கள், வங்கி கணக்கு புத்தகம், அங்கீகரிக்கப்பட்ட டீலர் விலைப்புள்ளி."
    },
    ml: {
      name: "കാർഷിക യന്ത്രവൽക്കരണ സബ്-മിഷൻ (SMAM)",
      name_alt: "Sub-Mission on Agricultural Mechanization (SMAM)",
      description: "ട്രാക്ടറുകൾ, പവർ ടില്ലറുകൾ, ഡ്രോൺ സ്പ്രേയറുകൾ, കൊയ്ത്തുയന്ത്രങ്ങൾ എന്നിവ വാങ്ങുന്നതിന് 40% മുതൽ 50% വരെ സബ്സിഡി നൽകുന്ന പദ്ധതി.",
      benefits: "കർഷകർക്ക് കാർഷിക യന്ത്രങ്ങൾ വാങ്ങുന്നതിന് 40% മുതൽ 50% വരെ നേരിട്ടുള്ള സാമ്പത്തിക സബ്സിഡി.",
      eligibility: "ഭൂവുടമകളായ കർഷകർ, കർഷക സ്വയംസഹായ സംഘങ്ങൾ, കാർഷിക കൂട്ടായ്മകൾ എന്നിവർക്ക് അർഹതയുണ്ട്.",
      required_documents: "ആധാർ കാർഡ്, ഭൂമിയുടെ രേഖകൾ, ബാങ്ക് അക്കൗണ്ട് വിവരങ്ങൾ, അംഗീകൃത ഡീലർ ക്വട്ടേഷൻ."
    },
    hi: {
      name: "कृषि यंत्रीकरण उप-मिशन (SMAM / DBT)",
      name_alt: "Sub-Mission on Agricultural Mechanization (SMAM)",
      description: "ट्रैक्टर, पावर टिलर, ड्रोन स्प्रेयर, रोटावेटर और कंबाइन हार्वेस्टर सहित आधुनिक कृषि उपकरणों पर प्रत्यक्ष सब्सिडी प्रदान करता है।",
      benefits: "व्यक्तिगत किसानों के लिए 40% से 50% सब्सिडी (महिला/एससी/एसटी किसानों के लिए 50%); कस्टम हायरिंग केंद्रों के लिए 80% तक सहायता।",
      eligibility: "भूमिधारक किसान, स्वयं सहायता समूह, सहकारी समितियां और कस्टम हायरिंग सेंटर स्थापित करने वाले ग्रामीण युवा।",
      required_documents: "आधार कार्ड, भूमि जोत रिकॉर्ड, बैंक खाता विवरण, अनुमोदित डीलर से मशीनरी कोटेशन।"
    },
    te: {
      name: "వ్యవసాయ యాంత్రీకరణ సబ్-మిషన్ (SMAM / DBT)",
      name_alt: "Sub-Mission on Agricultural Mechanization (SMAM)",
      description: "ట్రాక్టర్లు, పవర్ టిల్లర్లు, డ్రోన్ స్ప్రేయర్లు, రోటవేటర్లు మరియు హార్వెస్టర్ల కొనుగోలుపై రైతులకు ప్రత్యక్ష సబ్సిడీ అందించే పథకం.",
      benefits: "వ్యక్తిగత రైతులకు 40% నుండి 50% వరకు సబ్సిడీ; కస్టమ్ హైరింగ్ కేంద్రాలకు (CHC) 80% వరకు సహాయం.",
      eligibility: "వ్యవసాయ భూమి ఉన్న రైతులు, రైతు ఉత్పత్తిదారుల సంఘాలు (FPO) మరియు గ్రామీణ యువత.",
      required_documents: "ఆధార్ కార్డు, భూమి పత్రాలు, బ్యాంక్ ఖాతా వివరాలు, రిజిస్టర్డ్ డీలర్ కొటేషన్."
    },
    kn: {
      name: "ಕೃಷಿ ಯಾಂತ್ರೀಕರಣ ಉಪ-ಅಭಿಯಾನ (SMAM / DBT)",
      name_alt: "Sub-Mission on Agricultural Mechanization (SMAM)",
      description: "ಟ್ರ್ಯಾಕ್ಟರ್‌ಗಳು, ಪವರ್ ಟಿಲ್ಲರ್‌ಗಳು, ಡ್ರೋನ್ ಸ್ಪ್ರೇಯರ್‌ಗಳು ಮತ್ತು ಕೊಯ್ಲು ಯಂತ್ರಗಳ ಖರೀದಿಗೆ ನೇರ ಸಬ್ಸಿಡಿ ನೀಡುವ ಯೋಜನೆ.",
      benefits: "ವೈಯಕ್ತಿಕ ರೈತರಿಗೆ 40% ರಿಂದ 50% ವರೆಗೆ ಸಬ್ಸಿಡಿ; ಕಸ್ಟಮ್ ಹೈರಿಂಗ್ ಕೇಂದ್ರಗಳಿಗೆ (CHC) 80% ವರೆಗೆ ಧನಸಹಾಯ.",
      eligibility: "ಜಮೀನ್ದಾರ ರೈತರು, ರೈತ ಸ್ವಸಹಾಯ ಗುಂಪುಗಳು ಮತ್ತು ಕೃಷಿ ಸಹಕಾರ ಸಂಘಗಳು ಅರ್ಹರು.",
      required_documents: "ಆಧಾರ್ ಕಾರ್ಡ್, ಆರ್‌ಟಿಸಿ ದಾಖಲೆಗಳು, ಬ್ಯಾಂಕ್ ಖಾತೆ ವಿವರಗಳು, ಅಧಿಕೃತ ಡೀಲರ್ ಕೊಟೇಶನ್."
    }
  },
  scheme_shc: {
    en: {
      name: "Soil Health Card (SHC) Scheme",
      name_alt: "National Soil Testing & Advisory",
      description: "Promotes soil test-based scientific nutrient management and issues Soil Health Cards containing crop-wise fertilizer dosage recommendations across 12 vital soil parameters.",
      benefits: "100% Free Soil Testing across 12 parameters (N, P, K, S, Zn, Fe, Cu, Mn, Bo, pH, EC, OC) & customized crop advisory.",
      eligibility: "All farmers across India holding or cultivating agricultural and horticultural land.",
      required_documents: "Land survey details, Aadhaar Card, Sowing crop details, Soil sample."
    },
    ta: {
      name: "மண் வள அட்டை திட்டம் (Soil Health Card)",
      name_alt: "Soil Health Card (SHC) Scheme",
      description: "மண்ணின் 12 ஊட்டச்சத்து அளவுருக்களை இலவசமாக ஆய்வு செய்து, பயிருக்கு ஏற்ற உர பரிந்துரைகளுடன் கூடிய மண் வள அட்டையை வழங்கும் திட்டம்.",
      benefits: "12 அளவுருக்களுக்கான 100% இலவச மண் பரிசோதனை. உரச் செலவை 20% குறைத்து மகசூலை அதிகரிக்கிறது.",
      eligibility: "விவசாய நிலம் வைத்துள்ள இந்தியாவின் அனைத்து விவசாயிகளும் இத்திட்டத்தில் பயன்பெறலாம்.",
      required_documents: "புல எண் விவரங்கள், ஆதார் அட்டை, சாகுபடி பயிர் விவரம், சேகரிக்கப்பட்ட மண் மாதிரி."
    },
    ml: {
      name: "സോയിൽ ഹെൽത്ത് കാർഡ് പദ്ധതി (SHC)",
      name_alt: "Soil Health Card (SHC) Scheme",
      description: "മണ്ണിലെ 12 പ്രധാന പോഷക ഘടകങ്ങൾ പരിശോധിച്ച് വിളകൾക്ക് ആവശ്യമായ കൃത്യമായ വളപ്രയോഗ നിർദ്ദേശങ്ങൾ അടങ്ങിയ സോയിൽ ഹെൽത്ത് കാർഡ് നൽകുന്ന പദ്ധതി.",
      benefits: "12 ഘടകങ്ങളിൽ 100% സൗജന്യ മണ്ണ് പരിശോധനയും ശാസ്ത്രീയ വളപ്രയോഗ ശുപാർശകളും.",
      eligibility: "കൃഷിഭൂമിയുള്ള ഇന്ത്യയിലെ എല്ലാ കർഷകർക്കും ഈ പദ്ധതിയിലൂടെ മണ്ണ് പരിശോധിക്കാം.",
      required_documents: "സർവേ നമ്പർ, ആധാർ കാർഡ്, വിള വിവരങ്ങൾ, ശേഖരിച്ച മണ്ണ് സാമ്പിൾ."
    },
    hi: {
      name: "मृदा स्वास्थ्य कार्ड (SHC) योजना",
      name_alt: "Soil Health Card (SHC) Scheme",
      description: "12 प्रमुख रासायनिक और भौतिक मापदंडों पर मिट्टी की मुफ्त प्रयोगशाला जांच करता है और फसलवार उर्वरक सिफारिशों वाला कार्ड जारी करता है।",
      benefits: "12 मापदंडों पर 100% मुफ्त मृदा परीक्षण। रासायनिक खाद की लागत 15-25% कम करता है और फसल पैदावार बढ़ाता है।",
      eligibility: "भारत भर में कृषि योग्य भूमि रखने वाले सभी किसान।",
      required_documents: "खसरा/खतौनी विवरण, आधार कार्ड, बोई जाने वाली फसल का विवरण, मिट्टी का नमूना।"
    },
    te: {
      name: "సాయిల్ హెల్త్ కార్డ్ (SHC) పథకం",
      name_alt: "Soil Health Card (SHC) Scheme",
      description: "మట్టిలోని 12 ముఖ్య పోషకాలను ఉచితంగా పరీక్షించి, పంటల వారీగా ఖచ్చితమైన ఎరువుల సిఫార్సులతో కూడిన సాయిల్ హెల్త్ కార్డును అందిస్తుంది.",
      benefits: "12 పారామితులలో 100% ఉచిత మట్టి పరీక్ష. ఎరువుల ఖర్చును 20% తగ్గించి దిగుబడిని పెంచుతుంది.",
      eligibility: "వ్యవసాయ లేదా ఉద్యానవన భూమి కలిగిన దేశంలోని రైతులందరూ అర్హులు.",
      required_documents: "సర్వే నంబర్ వివరాలు, ఆధార్ కార్డు, పంట వివరాలు, సేకరించిన మట్టి నమూనా."
    },
    kn: {
      name: "ಮಣ್ಣು ಆರೋಗ್ಯ ಕಾರ್ಡ್ (SHC) ಯೋಜನೆ",
      name_alt: "Soil Health Card (SHC) Scheme",
      description: "ಮಣ್ಣಿನ 12 ಪ್ರಮುಖ ಪೋಷಕಾಂಶಗಳನ್ನು ಉಚಿತವಾಗಿ ಪರೀಕ್ಷಿಸಿ, ಬೆಳೆವಾರು ವೈಜ್ಞಾನಿಕ ಗೊಬ್ಬರ ಶಿಫಾರಸುಗಳೊಂದಿಗೆ ಸಾಯಿಲ್ ಹೆಲ್ತ್ ಕಾರ್ಡ್ ನೀಡುವ ಯೋಜನೆ.",
      benefits: "12 ನಿಯತಾಂಕಗಳಲ್ಲಿ 100% ಉಚಿತ ಮಣ್ಣು ಪರೀಕ್ಷೆ ಮತ್ತು ವೈಜ್ಞಾನಿಕ ಕೃಷಿ ಸಲಹೆ.",
      eligibility: "ಕೃಷಿ ಭೂಮಿ ಹೊಂದಿರುವ ಭಾರತದ ಎಲ್ಲಾ ರೈತರು ಈ ಯೋಜನೆಯ ಪ್ರಯೋಜನ ಪಡೆಯಬಹುದು.",
      required_documents: "ಸರ್ವೆ ನಂಬರ್ ವಿವರ, ಆಧಾರ್ ಕಾರ್ಡ್, ಬಿತ್ತನೆ ಬೆಳೆ ವಿವರ, ಸಂಗ್ರಹಿಸಿದ ಮಣ್ಣಿನ ಮಾದರಿ."
    }
  },
  scheme_pkvy: {
    en: {
      name: "Paramparagat Krishi Vikas Yojana (PKVY - Organic Farming)",
      name_alt: "Cluster Organic Farming Support",
      description: "Promotes commercial organic farming through cluster approach and PGS certification, eliminating toxic pesticides and chemical fertilizers.",
      benefits: "Financial assistance of ₹50,000 per hectare for 3 years (₹31,000 for organic inputs, ₹8,800 for certification and packaging).",
      eligibility: "Groups of farmers forming organic clusters covering at least 20 hectares committed to chemical-free agriculture.",
      required_documents: "Cluster registration details, Aadhaar cards of member farmers, Land ownership documents, Organic management plan."
    },
    ta: {
      name: "பாரம்பரிய வேளாண் வளர்ச்சி திட்டம் (PKVY)",
      name_alt: "Paramparagat Krishi Vikas Yojana (PKVY)",
      description: "இயற்கை உரங்கள், மண்புழு உரம் மற்றும் இயற்கை வேளாண்மை இடுபொருட்களுக்கு நிதியுதவி வழங்கி இரசாயனமற்ற இயற்கை விவசாயத்தை ஊக்குவிக்கும் திட்டம்.",
      benefits: "3 ஆண்டுகளுக்கு ஒரு ஹெக்டேருக்கு ₹50,000 நிதியுதவி (இடுபொருட்களுக்கு ₹31,000, சான்றிதழ் மற்றும் விற்பனைக்கு ₹8,800).",
      eligibility: "குறைந்தது 20 ஹெக்டேர் பரப்பளவில் இயற்கை விவசாயம் செய்ய முன்வரும் விவசாயிகள் குழுக்கள் (Clusters).",
      required_documents: "குழு பதிவு விவரங்கள், உறுப்பினர்களின் ஆதார் அட்டை, நில ஆவணங்கள், இயற்கை சாகுபடி திட்டம்."
    },
    ml: {
      name: "പരമ്പരാഗത കൃഷി വികാസ് യോജന (PKVY)",
      name_alt: "Paramparagat Krishi Vikas Yojana (PKVY)",
      description: "ജൈവവളങ്ങൾ, കമ്പോസ്റ്റ്, ജൈവ കീടനാശിനികൾ എന്നിവ ഉപയോഗിച്ച് രാസവളങ്ങളില്ലാത്ത ജൈവകൃഷി പ്രോത്സാഹിപ്പിക്കുന്നതിനുള്ള കേന്ദ്ര പദ്ധതി.",
      benefits: "3 വർഷത്തേക്ക് ഹെക്ടറിന് ₹50,000 സാമ്പത്തിക സഹായം (ജൈവ ഉൽപാദന സാമഗ്രികൾക്കും സർട്ടിഫിക്കേഷനും).",
      eligibility: "കുറഞ്ഞത് 20 ഹെക്ടർ വിസ്തൃതിയിൽ ജൈവകൃഷി ക്ലസ്റ്ററുകൾ രൂപീകരിക്കുന്ന കർഷക കൂട്ടായ്മകൾ.",
      required_documents: "ക്ലസ്റ്റർ വിവരങ്ങൾ, അംഗങ്ങളുടെ ആധാർ കാർഡ്, ഭൂമിയുടെ രേഖകൾ, ജൈവകൃഷി പ്ലാൻ."
    },
    hi: {
      name: "परंपरागत कृषि विकास योजना (PKVY - जैविक खेती)",
      name_alt: "Paramparagat Krishi Vikas Yojana (PKVY)",
      description: "क्लस्टर दृष्टिकोण और पीजीएस प्रमाणन के माध्यम से रासायनिक मुक्त जैविक खेती, जैव उर्वरक, वर्मीकम्पोस्ट और विपणन को बढ़ावा देता है।",
      benefits: "3 वर्षों के लिए ₹50,000 प्रति हेक्टेयर की वित्तीय सहायता (जैविक आदानों के लिए ₹31,000, प्रमाणन और पैकेजिंग के लिए ₹8,800)।",
      eligibility: "कम से कम 20 हेक्टेयर में क्लस्टर बनाकर जैविक खेती करने के इच्छुक किसानों के समूह।",
      required_documents: "क्लस्टर पंजीकरण विवरण, सदस्य किसानों के आधार कार्ड, भूमि अभिलेख, जैविक प्रबंधन योजना।"
    },
    te: {
      name: "పరంపరాగత్ కృషి వికాస్ యోజన (PKVY - సేంద్రీయ వ్యవసాయం)",
      name_alt: "Paramparagat Krishi Vikas Yojana (PKVY)",
      description: "రసాయన రహిత సేంద్రీయ వ్యవసాయం, జీవ ఎరువులు, వర్మీ కంపోస్ట్ వాడకాన్ని ప్రోత్సహించడానికి నిధులు మరియు పీజీఎస్ సర్టిఫికేషన్ అందించే పథకం.",
      benefits: "3 సంవత్సరాలకు హెక్టారుకు ₹50,000 ఆర్థిక సహాయం (సేంద్రీయ ఎరువులకు ₹31,000, ప్యాకేజింగ్ మరియు మార్కెటింగ్‌కు ₹8,800).",
      eligibility: "కనీసం 20 హెక్టార్ల విస్తీర్ణంలో సేంద్రీయ క్లస్టర్‌లను ఏర్పాటు చేసుకునే రైతు బృందాలు.",
      required_documents: "క్లస్టర్ రిజిస్ట్రేషన్ వివరాలు, సభ్యుల ఆధార్ కార్డులు, భూమి పత్రాలు, సేంద్రీయ ప్రణాళిక."
    },
    kn: {
      name: "ಪರಂಪರಾಗತ್ ಕೃಷಿ ವಿಕಾಸ್ ಯೋಜನೆ (PKVY - ಸಾವಯವ ಕೃಷಿ)",
      name_alt: "Paramparagat Krishi Vikas Yojana (PKVY)",
      description: "ಜೈವಿಕ ಗೊಬ್ಬರಗಳು, ಎರೆಹುಳು ಗೊಬ್ಬರ ಮತ್ತು ನೈಸರ್ಗಿಕ ಕೃಷಿ ಪದ್ಧತಿಗಳನ್ನು ಉತ್ತೇಜಿಸಲು ಧನಸಹಾಯ ಮತ್ತು ಪಿಜಿಎಸ್ ಪ್ರಮಾಣೀಕರಣ ನೀಡುವ ಯೋಜನೆ.",
      benefits: "3 ವರ್ಷಗಳ ಕಾಲ ಹೆಕ್ಟೇರ್‌ಗೆ ₹50,000 ಆರ್ಥಿಕ ನೆರವು (ಸಾವಯವ ಪರಿಕರಗಳಿಗೆ ₹31,000, ಪ್ಯಾಕಿಂಗ್ ಮತ್ತು ಮಾರ್ಕೆಟಿಂಗ್‌ಗೆ ₹8,800).",
      eligibility: "ಕನಿಷ್ಠ 20 ಹೆಕ್ಟೇರ್ ಪ್ರದೇಶದಲ್ಲಿ ಸಾವಯವ ಕ್ಲಸ್ಟರ್ ರಚಿಸುವ ರೈತರ ಗುಂಪುಗಳು.",
      required_documents: "ಕ್ಲಸ್ಟರ್ ನೋಂದಣಿ ವಿವರ, ಸದಸ್ಯರ ಆಧಾರ್ ಕಾರ್ಡ್, ಆರ್‌ಟಿಸಿ ದಾಖಲೆಗಳು, ಸಾವಯವ ಕೃಷಿ ಯೋಜನೆ."
    }
  },
  scheme_aif: {
    en: {
      name: "Agriculture Infrastructure Fund (AIF)",
      name_alt: "Post-Harvest Infrastructure Financing",
      description: "Medium to long-term debt financing facility providing low-cost credit for creating post-harvest management infrastructure like cold stores, sorting lines, and warehouses.",
      benefits: "3% annual interest subvention on institutional loans up to ₹2 Crores for up to 7 years, plus CGTMSE Credit Guarantee.",
      eligibility: "Farmers, Agri-entrepreneurs, Startups, Farmer Producer Organizations (FPOs), PACS, and SHGs.",
      required_documents: "Detailed Project Report (DPR), Entity registration/KYC, Land title/lease agreement, Bank loan sanction letter."
    },
    ta: {
      name: "வேளாண்மை உட்கட்டமைப்பு நிதி (AIF)",
      name_alt: "Agriculture Infrastructure Fund (AIF)",
      description: "குளிர்பதன கிடங்குகள், தரம் பிரிக்கும் மையங்கள் மற்றும் சேமிப்பு கிடங்குகள் அமைக்க 3% வட்டி மானியத்துடன் கூடிய வங்கி கடன் வழங்கும் திட்டம்.",
      benefits: "₹2 கோடி வரையிலான கடன்களுக்கு 7 ஆண்டுகளுக்கு 3% வட்டி மானியம் மற்றும் கிரெடிட் கேரண்டி கவரேஜ்.",
      eligibility: "விவசாயிகள், வேளாண் தொழில்முனைவோர், உழவர் உற்பத்தியாளர் அமைப்புகள் (FPO) மற்றும் கூட்டுறவு சங்கங்கள்.",
      required_documents: "திட்ட அறிக்கை (DPR), நில ஆவணங்கள்/குத்தகை ஒப்பந்தம், வங்கி கடன் அனுமதி கடிதம்."
    },
    ml: {
      name: "അഗ്രികൾച്ചർ ഇൻഫ്രാസ്ട്രക്ചർ ഫണ്ട് (AIF)",
      name_alt: "Agriculture Infrastructure Fund (AIF)",
      description: "ശീതീകരണ സംഭരണികൾ, വെയർഹൗസുകൾ, വിളവെടുപ്പാനന്തര വിപണന കേന്ദ്രങ്ങൾ എന്നിവ നിർമ്മിക്കുന്നതിനായി കുറഞ്ഞ പലിശ നിരക്കിൽ വായ്പ നൽകുന്ന പദ്ധതി.",
      benefits: "₹2 കോടി വരെയുള്ള വായ്പകൾക്ക് 7 വർഷത്തേക്ക് 3% പലിശ ഇളവും ക്രെഡിറ്റ് ഗ്യാരണ്ടിയും.",
      eligibility: "കർഷകർ, കാർഷിക സംരംഭകർ, സ്റ്റാർട്ടപ്പുകൾ, എഫ്‌പി‌ഒകൾ (FPO), സഹകരണ സംഘങ്ങൾ.",
      required_documents: "വിശദമായ പ്രൊജക്റ്റ് റിപ്പോർട്ട് (DPR), ഭൂമിയുടെ രേഖകൾ, ബാങ്ക് വായ്പാ അനുമതി പത്രം."
    },
    hi: {
      name: "कृषि अवसंरचना कोष (AIF - Agri Infra Fund)",
      name_alt: "Agriculture Infrastructure Fund (AIF)",
      description: "कोल्ड स्टोर, छंटाई इकाइयां, गोदाम और प्राथमिक प्रसंस्करण जैसे कटाई-उपरांत बुनियादी ढांचे के निर्माण के लिए रियायती संस्थागत ऋण।",
      benefits: "7 वर्षों के लिए ₹2 करोड़ तक के संस्थागत ऋणों पर 3% वार्षिक ब्याज छूट और सीजीटीएमएसई क्रेडिट गारंटी कवरेज।",
      eligibility: "किसान, कृषि-उद्यमी, स्टार्टअप, एफपीओ, प्राथमिक कृषि ऋण समितियां (PACS) और स्वयं सहायता समूह।",
      required_documents: "विस्तृत परियोजना रिपोर्ट (DPR), भूमि दस्तावेज/पट्टा समझौता, बैंक ऋण स्वीकृति पत्र, केवाईसी।"
    },
    te: {
      name: "అగ్రికల్చర్ ఇన్‌ఫ్రాస్ట్రక్చర్ ఫండ్ (AIF)",
      name_alt: "Agriculture Infrastructure Fund (AIF)",
      description: "కోల్డ్ స్టోరేజ్‌లు, గిడ్డంగులు, ప్యాక్ హౌస్‌లు మరియు పంటకోత అనంతర మౌలిక సదుపాయాల కల్పన కోసం రాయితీ వడ్డీతో బ్యాంక్ రుణాలు.",
      benefits: "₹2 కోట్ల వరకు రుణాలపై 7 సంవత్సరాల పాటు సంవత్సరానికి 3% వడ్డీ రాయితీ మరియు క్రెడిట్ గ్యారెంటీ.",
      eligibility: "రైతులు, వ్యవసాయ పారిశ్రామికవేత్తలు, స్టార్టప్‌లు, ఎఫ్పీవోలు (FPO), పీఏసీఎస్ మరియు స్వయం సహాయక సంఘాలు.",
      required_documents: "ప్రాజెక్ట్ నివేదిక (DPR), భూమి పత్రాలు/లీజు ఒప్పందం, బ్యాంక్ రుణ మంజూరు పత్రం."
    },
    kn: {
      name: "ಕೃಷಿ ಮೂಲಸೌಕರ್ಯ ನಿಧಿ (AIF)",
      name_alt: "Agriculture Infrastructure Fund (AIF)",
      description: "ಶೀತಲ ಸಂಗ್ರಹಾಗಾರಗಳು, ಗೋದಾಮುಗಳು, ವರ್ಗೀಕರಣ ಘಟಕಗಳು ಮತ್ತು ಕೊಯ್ಲಿನ ನಂತರದ ಸಂಸ್ಕರಣಾ ಘಟಕಗಳನ್ನು ನಿರ್ಮಿಸಲು ಕಡಿಮೆ ಬಡ್ಡಿದರದಲ್ಲಿ ಸಾಲ.",
      benefits: "₹2 ಕೋಟಿವರೆಗಿನ ಸಾಲಗಳಿಗೆ 7 ವರ್ಷಗಳವರೆಗೆ ವಾರ್ಷಿಕ 3% ಬಡ್ಡಿ ರಿಯಾಯಿತಿ ಮತ್ತು ಕ್ರೆಡಿಟ್ ಗ್ಯಾರಂಟಿ.",
      eligibility: "ರೈತರು, ಕೃಷಿ-ಉದ್ಯಮಿಗಳು, ಸ್ಟಾರ್ಟ್‌ಅಪ್‌ಗಳು, ಎಫ್‌ಪಿಒಗಳು, ಪ್ರಾಥಮಿಕ ಕೃಷಿ ಪತ್ತಿನ ಸಹಕಾರ ಸಂಘಗಳು (PACS).",
      required_documents: "ಯೋಜನಾ ವರದಿ (DPR), ಜಮೀನು ದಾಖಲೆಗಳು/ಗುತ್ತಿಗೆ ಒಪ್ಪಂದ, ಬ್ಯಾಂಕ್ ಸಾಲ ಮಂಜೂರಾತಿ ಪತ್ರ."
    }
  },
  scheme_rkvy: {
    en: {
      name: "Rashtriya Krishi Vikas Yojana (RKVY - RAFTAAR)",
      name_alt: "Agri-Entrepreneurship & Incubation",
      description: "Fosters agricultural entrepreneurship, innovation, and value-addition by providing seed funding, incubation support, and direct financial grants to agri-startups.",
      benefits: "Idea-stage grants up to ₹5 Lakhs (Pre-Seed) and commercialization stage grants up to ₹25 Lakhs (Seed Stage).",
      eligibility: "Agri-entrepreneurs, graduate farmers, FPOs, and early-stage agricultural technology and processing startups.",
      required_documents: "Business plan / proposal, Prototype / product details, KYC documents (Aadhaar, PAN), Entity registration."
    },
    ta: {
      name: "ராஷ்ட்ரிய கிரிஷி விகாஸ் யோஜனா (RKVY - RAFTAAR)",
      name_alt: "Rashtriya Krishi Vikas Yojana (RKVY - RAFTAAR)",
      description: "விவசாய புத்தொழில் நிறுவனங்கள் மற்றும் விவசாய கண்டுபிடிப்பாளர்களுக்கு நிதி மானியங்கள் மற்றும் வழிகாட்டுதல் வழங்கும் திட்டம்.",
      benefits: "ரூ. 5 லட்சம் வரை யோசனைக்கட்ட மானியம் (Pre-Seed), ரூ. 25 லட்சம் வரை தொடக்க விதை நிதி (Seed Stage).",
      eligibility: "வேளாண் தொழில்முனைவோர், பட்டதாரி விவசாயிகள், FPO அமைப்புகள் மற்றும் தொடக்க நிலை நிறுவனங்கள்.",
      required_documents: "தொழில் திட்டம் (Business Plan), அடையாள அட்டைகள் (ஆதார், பான்), நிறுவன பதிவு சான்றிதழ்."
    },
    ml: {
      name: "രാഷ്ട്രീയ കൃഷി വികാസ് യോജന (RKVY - RAFTAAR)",
      name_alt: "Rashtriya Krishi Vikas Yojana (RKVY - RAFTAAR)",
      description: "കാർഷിക സ്റ്റാർട്ടപ്പുകൾക്കും കാർഷിക സംരംഭകർക്കും സാമ്പത്തിക ഗ്രാന്റുകളും ഇൻകുബേഷൻ പിന്തുണയും നൽകുന്ന പദ്ധതി.",
      benefits: "₹5 ലക്ഷം വരെ പ്രീ-സീഡ് ഗ്രാന്റും ₹25 ലക്ഷം വരെ സീഡ് ഫണ്ടിംഗ് പിന്തുണയും.",
      eligibility: "കാർഷിക സംരംഭകർ, കർഷക ഉൽപാദക സംഘടനകൾ (FPO), കാർഷിക ബിരുദധാരികൾ.",
      required_documents: "ബിസിനസ്സ് പ്രൊപ്പോസൽ, തിരിച്ചറിയൽ രേഖകൾ (ആധാർ, പാൻ), രജിസ്ട്രേഷൻ രേഖകൾ."
    },
    hi: {
      name: "राष्ट्रीय कृषि विकास योजना (RKVY - RAFTAAR)",
      name_alt: "Rashtriya Krishi Vikas Yojana (RKVY - RAFTAAR)",
      description: "कृषि-उद्यमियों, नवीन कृषि विचारों और स्टार्टअप्स को वित्तीय अनुदान, मार्गदर्शन और इनक्यूबेशन सहायता प्रदान करके कृषि व्यवसाय को बढ़ावा देता है।",
      benefits: "आइडिया-स्टेज अनुदान ₹5 लाख तक (प्री-सीड) और व्यावसायीकरण अनुदान ₹25 लाख तक (सीड स्टेज)।",
      eligibility: "कृषि-उद्यमी, स्नातक किसान, एफपीओ और शुरुआती चरण के कृषि प्रसंस्करण स्टार्टअप।",
      required_documents: "व्यापार योजना / प्रस्ताव, उत्पाद विवरण, केवाईसी (आधार, पैन), इकाई पंजीकरण प्रमाण पत्र।"
    },
    te: {
      name: "రాష్ట్రీయ కృషి వికాస్ యోజన (RKVY - RAFTAAR)",
      name_alt: "Rashtriya Krishi Vikas Yojana (RKVY - RAFTAAR)",
      description: "వ్యవసాయ స్టార్టప్‌లు, ఆవిష్కరణలు మరియు వ్యవసాయ ఆధారిత వ్యాపారాలకు ఆర్థిక గ్రాంట్లు, మార్గదర్శకత్వం మరియు ఇంక్యుబేషన్ సహాయం.",
      benefits: "ఐడియా దశలో ₹5 లక్షల వరకు గ్రాంట్ (ప్రీ-సీడ్), వాణిజ్యీకరణ కోసం ₹25 లక్షల వరకు సీడ్ ఫండింగ్.",
      eligibility: "వ్యవసాయ పారిశ్రామికవేత్తలు, అగ్రి గ్రాడ్యుయేట్లు, ఎఫ్పీవోలు మరియు ప్రారంభ దశ అగ్రి స్టార్టప్‌లు.",
      required_documents: "బిజినెస్ ప్లాన్ / ప్రపోజల్, ప్రోడక్ట్ వివరాలు, గుర్తింపు పత్రాలు (ఆధార్, పాన్), కంపెనీ రిజిస్ట్రేషన్."
    },
    kn: {
      name: "ರಾಷ್ಟ್ರೀಯ ಕೃಷಿ ವಿಕಾಸ್ ಯೋಜನೆ (RKVY - RAFTAAR)",
      name_alt: "Rashtriya Krishi Vikas Yojana (RKVY - RAFTAAR)",
      description: "ಕೃಷಿ ನವೋದ್ಯಮಗಳು, ನಾವೀನ್ಯತೆಗಳು ಮತ್ತು ಕೃಷಿ ಉದ್ಯಮಿಗಳಿಗೆ ಆರ್ಥಿಕ ಅನುದಾನ, ತಾಂತ್ರಿಕ ಮಾರ್ಗದರ್ಶನ ಮತ್ತು ಇನ್‌ಕ್ಯುಬೇಶನ್ ಬೆಂಬಲ.",
      benefits: "ಐಡಿಯಾ ಹಂತದಲ್ಲಿ ₹5 ಲಕ್ಷದವರೆಗೆ ಅನುದಾನ (ಪ್ರಿ-ಸೀಡ್) ಮತ್ತು ₹25 ಲಕ್ಷದವರೆಗೆ ಸೀಡ್ ಫಂಡಿಂಗ್ ಬೆಂಬಲ.",
      eligibility: "ಕೃಷಿ-ಉದ್ಯಮಿಗಳು, ಕೃಷಿ ಪದವೀಧರರು, ಎಫ್‌ಪಿಒಗಳು ಮತ್ತು ಆರಂಭಿಕ ಹಂತದ ಕೃಷಿ ಸ್ಟಾರ್ಟ್‌ಅಪ್‌ಗಳು.",
      required_documents: "ವ್ಯವಹಾರ ಯೋಜನೆ (Business Plan), ಗುರುತಿನ ಚೀಟಿಗಳು (ಆಧಾರ್, ಪಾನ್), ಸಂಸ್ಥೆಯ ನೋಂದಣಿ ದಾಖಲೆಗಳು."
    }
  },
  scheme_tn_uzhavar: {
    en: {
      name: "Tamil Nadu CM's Uzhavar Pathukappu Thittam",
      name_alt: "Farmer Social Security Scheme",
      description: "Comprehensive social security umbrella scheme for farmers and agricultural laborers in Tamil Nadu providing life/accident insurance, medical assistance, and child educational aid.",
      benefits: "Accidental death relief of ₹1,00,000, natural death relief of ₹20,000, monthly pension of ₹1,000, educational aid up to ₹50,000.",
      eligibility: "All small/marginal farmers and agricultural laborers aged 18-65 residing in Tamil Nadu with Uzhavar Pathukappu Card.",
      required_documents: "Uzhavar Pathukappu Attai (Membership Card), Aadhaar Card, Smart Ration Card, Land records / VAO certificate."
    },
    ta: {
      name: "முதலமைச்சரின் உழவர் பாதுகாப்புத் திட்டம் (Uzhavar Pathukappu)",
      name_alt: "TN CM's Farmers Protection Scheme",
      description: "தமிழ்நாட்டில் உள்ள விவசாயிகள் மற்றும் விவசாய தொழிலாளர்களுக்கு விபத்து காப்பீடு, கல்வி உதவித்தொகை, முதியோர் ஓய்வூதியம் மற்றும் மருத்துவ உதவி வழங்கும் சமூக பாதுகாப்பு திட்டம்.",
      benefits: "விபத்து மரண நிவாரணம் ₹1,00,000, முதியோர் ஓய்வூதியம் மாதம் ₹1,000, கல்வி உதவித்தொகை ₹50,000 வரை, திருமண உதவி ₹10,000.",
      eligibility: "தமிழ்நாட்டில் வசிக்கும் 18-65 வயதுடைய சிறு/குறு விவசாயிகள் மற்றும் விவசாய தொழிலாளர்கள்.",
      required_documents: "உழவர் பாதுகாப்பு அட்டை, ஆதார் அட்டை, ஸ்மார்ட் குடும்ப அட்டை, VAO சான்றிதழ், வங்கி பாஸ்புக்."
    },
    ml: {
      name: "തമിഴ്നാട് മുഖ്യമന്ത്രിയുടെ ഉഴവർ പാതുകാപ്പ് തിട്ടം",
      name_alt: "TN CM's Farmers Protection Scheme",
      description: "തമിഴ്നാട്ടിലെ കർഷകർക്കും കർഷകത്തൊഴിലാളികൾക്കും അപകട ഇൻഷുറൻസ്, വിദ്യാഭ്യാസ സഹായം, പെൻഷൻ എന്നിവ നൽകുന്ന സാമൂഹിക സുരക്ഷാ പദ്ധതി.",
      benefits: "₹1,00,000 അപകട ആശ്വാസ ധനം, പ്രതിമാസ പെൻഷൻ ₹1,000, കുട്ടികൾക്കുള്ള വിദ്യാഭ്യാസ സഹായം ₹50,000 വരെ.",
      eligibility: "തമിഴ്നാട്ടിൽ താമസിക്കുന്ന 18 മുതൽ 65 വയസ്സ് വരെയുള്ള കർഷകരും കർഷകത്തൊഴിലാളികളും.",
      required_documents: "ഉഴവർ പാതുകാപ്പ് കാർഡ്, ആധാർ കാർഡ്, റേഷൻ കാർഡ്, വില്ലേജ് ഓഫീസ് സർട്ടിഫಿಕേറ്റ്."
    },
    hi: {
      name: "तमिलनाडु मुख्यमंत्री उझावर पाथुकाप्पु थित्तम (किसान सुरक्षा योजना)",
      name_alt: "Tamil Nadu Farmer Social Security Scheme",
      description: "तमिलनाडु में किसानों और खेत मजदूरों के लिए दुर्घटना बीमा, वृद्धावस्था पेंशन, चिकित्सा सहायता और बच्चों की शिक्षा सहायता प्रदान करने वाली सामाजिक सुरक्षा योजना।",
      benefits: "दुर्घटना मृत्यु राहत ₹1,00,000, प्राकृतिक मृत्यु राहत ₹20,000, मासिक पेंशन ₹1,000, शिक्षा सहायता ₹50,000 तक।",
      eligibility: "तमिलनाडु में रहने वाले 18-65 वर्ष के छोटे/सीमांत किसान और खेत मजदूर, जिनके पास उझावर पाथुकाप्पु कार्ड है।",
      required_documents: "उझावर पाथुकाप्पु अट्टई (सदस्यता कार्ड), आधार कार्ड, स्मार्ट राशन कार्ड, भूमि अभिलेख / वीएओ प्रमाण पत्र।"
    },
    te: {
      name: "తమిళనాడు సీఎం ఉళవర్ పాదుకాప్పు తిట్టం (రైతు రక్షణ పథకం)",
      name_alt: "TN CM's Uzhavar Pathukappu Thittam",
      description: "తమిళనాడులోని రైతులు మరియు వ్యవసాయ కూలీలకు ప్రమాద బీమా, వైద్య సహాయం, వృద్ధాప్య పెన్షన్ మరియు పిల్లల విద్యా సహాయం అందించే సామాజిక భద్రతా పథకం.",
      benefits: "ప్రమాదవశాత్తు మరణిస్తే ₹1,00,000 పరిహారం, నెలకు ₹1,000 పెన్షన్, పిల్లల చదువుకు ₹50,000 వరకు సహాయం.",
      eligibility: "తమిళనాడులో నివసించే 18-65 సంవత్సరాల వయస్సు గల చిన్న/సన్నకారు రైతులు మరియు వ్యవసాయ కూలీలు.",
      required_documents: "ఉళవర్ పాదుకాప్పు కార్డు, ఆధార్ కార్డు, రేషన్ కార్డు, వీఏవో సర్టిఫికేట్, బ్యాంక్ పాస్‌బుక్."
    },
    kn: {
      name: "ತಮಿಳುನಾಡು ಸಿಎಂ ಉಳವರ್ ಪಾದುಕಪ್ಪು ತಿಟ್ಟಂ (ರೈತ ಸಂರಕ್ಷಣಾ ಯೋಜನೆ)",
      name_alt: "TN CM's Uzhavar Pathukappu Thittam",
      description: "ತಮಿಳುನಾಡಿನ ರೈತರು ಮತ್ತು ಕೃಷಿ ಕಾರ್ಮಿಕರಿಗೆ ಅಪಘಾತ ವಿಮೆ, ವೃದ್ಧಾಪ್ಯ ಪಿಂಚಣಿ, ವೈದ್ಯಕೀಯ ನೆರವು ಮತ್ತು ಮಕ್ಕಳ ಶಿಕ್ಷಣ ಸಹಾಯ ನೀಡುವ ಸಾಮಾಜಿಕ ಭದ್ರತಾ ಯೋಜನೆ.",
      benefits: "ಅಪಘಾತ ಪರಿಹಾರ ₹1,00,000, ಮಾಸಿಕ ಪಿಂಚಣಿ ₹1,000, ಮಕ್ಕಳ ಶಿಕ್ಷಣಕ್ಕಾಗಿ ₹50,000 ವರೆಗೆ ಆರ್ಥಿಕ ನೆರವು.",
      eligibility: "ತಮಿಳುನಾಡಿನಲ್ಲಿ ವಾಸಿಸುವ 18-65 ವರ್ಷ ವಯಸ್ಸಿನ ಸಣ್ಣ/ಅತಿ ಸಣ್ಣ ರೈತರು ಮತ್ತು ಕೃಷಿ ಕಾರ್ಮಿಕರು.",
      required_documents: "ಉಳವರ್ ಪಾದುಕಪ್ಪು ಕಾರ್ಡ್, ಆಧಾರ್ ಕಾರ್ಡ್, ಸ್ಮಾರ್ಟ್ ರೇಷನ್ ಕಾರ್ಡ್, ವಿಲೇಜ್ ಆಫೀಸ್ ಸರ್ಟಿಫಿಕೇಟ್."
    }
  },
  scheme_tn_kaviadp: {
    en: {
      name: "Kalaignarin All Village Integrated Agri Programme (KAVIADP)",
      name_alt: "TN Village Integrated Agriculture Transformation",
      description: "Transformative village-level mission across Tamil Nadu providing free coconut saplings, vegetable seed kits, farm ponds, dryland development, and micro-irrigation priority.",
      benefits: "Free fruit/coconut tree saplings, 100% subsidy for shallow borewells & solar pumps in notified village panchayats.",
      eligibility: "All farmers residing within the designated village panchayats selected under the current year KAVIADP mission in Tamil Nadu.",
      required_documents: "Patta / Chitta, Aadhaar Card, Smart Ration Card, Registered Mobile Number."
    },
    ta: {
      name: "கலைஞரின் அனைத்து கிராம ஒருங்கிணைந்த வேளாண் வளர்ச்சி திட்டம்",
      name_alt: "KAVIADP - Integrated Agri Mission",
      description: "கிராம ஊராட்சிகளில் இலவச தென்னங்கன்றுகள், காய்கறி விதை தொகுப்புகள், பண்ணைக்குட்டைகள் மற்றும் 100% ஆழ்துளை கிணறு மானியம் வழங்கும் திட்டம்.",
      benefits: "இலவச தென்னங்கன்றுகள், பழச்செடிகள், ஆழ்துளை கிணறுகள் மற்றும் சோலார் பம்புகளுக்கு 100% மானியம், பாசன முன்னுரிமை.",
      eligibility: "நடப்பு ஆண்டில் அறிவிக்கப்பட்ட கிராம ஊராட்சிகளில் வசிக்கும் அனைத்து விவசாயிகள்.",
      required_documents: "பட்டா / சிட்டா, ஆதார் அட்டை, ஸ்மார்ட் குடும்ப அட்டை, மொபைல் எண்."
    },
    ml: {
      name: "കലൈഞ്ജറുടെ ഗ്രാമ സംയോജിത കാർഷിക വികസന പദ്ധതി (KAVIADP)",
      name_alt: "KAVIADP - Integrated Agri Mission",
      description: "തമിഴ്നാട്ടിലെ ഗ്രാമങ്ങളിൽ സൗജന്യ തെങ്ങിൻ തൈകൾ, പച്ചക്കറി വിത്ത് കിറ്റുകൾ, കുളങ്ങൾ, സൗരോർജ്ജ ബോർവെല്ലുകൾ എന്നിവ നൽകുന്ന സമഗ്ര കാർഷിക പദ്ധതി.",
      benefits: "സൗജന്യ തೈകൾ, വിത്തു കിറ്റുകൾ, തെരഞ്ഞെടുത്ത പഞ്ചായത്തുകളിൽ കുഴൽക്കിಣറുകൾക്കും പമ്പുകൾക്കും 100% സബ്സിഡി.",
      eligibility: "പദ്ധതിക്ക് കീഴിൽ തെരഞ്ഞെടുക്കപ്പെട്ട ഗ്രാമപഞ്ചಾಯത്തുകളിൽ താമസിക്കുന്ന എല്ലാ കർഷകർക്കും അർಹതയുണ്ട്.",
      required_documents: "പട്ടയം / ചിട്ട, ആധാർ കാർഡ്, റേഷൻ കാർഡ്, ഫോൺ നമ്പർ."
    },
    hi: {
      name: "कलैग्नारिन अखिल ग्राम एकीकृत कृषि विकास कार्यक्रम (KAVIADP)",
      name_alt: "KAVIADP - Village Integrated Agriculture Mission",
      description: "तमिलनाडु के गांवों में मुफ्त नारियल पौधे, सब्जी बीज किट, खेत तालाब, शुष्क भूमि विकास और सौर बोरवेल प्रदान करने वाला समग्र मिशन।",
      benefits: "मुफ्त फल एवं नारियल पौधे, चयनित ग्राम पंचायतों में उथले नलकूपों और सौर पंपों के लिए 100% सब्सिडी।",
      eligibility: "तमिलनाडु में चालू वर्ष के KAVIADP मिशन के तहत चयनित ग्राम पंचायतों में रहने वाले सभी किसान।",
      required_documents: "पट्टा / चिट्टा, आधार कार्ड, स्मार्ट राशन कार्ड, पंजीकृत मोबाइल नंबर।"
    },
    te: {
      name: "కలైంజర్ గ్రామ సమగ్ర వ్యవసాయ అభివృద్ధి పథకం (KAVIADP)",
      name_alt: "KAVIADP - Village Integrated Agri Mission",
      description: "తమిళనాడు గ్రామాలలో ఉచిత కొబ్బరి మొక్కలు, కూరగాయల విత్తన కిట్లు, పంట కుంటలు, సోలార్ బోరుబావులను అందించే సమగ్ర గ్రామీణ వ్యవసాయ మిషన్.",
      benefits: "ఉచిత మొక్కలు, నోటిఫై చేసిన గ్రామ పంచాయతీలలో బోరుబావులు మరియు సోలార్ పంపులకు 100% సబ్సిడీ.",
      eligibility: "ప్రస్తుత సంవత్సరంలో ఎంపిక చేసిన గ్రామ పంచాయతీలలో నివసించే రైతులందరూ అర్హులు.",
      required_documents: "పట్టా / చిట్టా, ఆధార్ కార్డు, స్మార్ట్ రేషన్ కార్డు, మొబైల్ సంఖ్య."
    },
    kn: {
      name: "ಕಲೈಂಜರ್ ಸಮಗ್ರ ಗ್ರಾಮ ಕೃಷಿ ಅಭಿವೃದ್ಧಿ ಕಾರ್ಯಕ್ರಮ (KAVIADP)",
      name_alt: "KAVIADP - Village Integrated Agri Mission",
      description: "ತಮಿಳುನಾಡಿನ ಗ್ರಾಮಗಳಲ್ಲಿ ಉಚಿತ ತೆಂಗಿನ ಸಸಿಗಳು, ತರಕಾರಿ ಬೀಜದ ಕಿಟ್‌ಗಳು, ಕೃಷಿ ಹೊಂಡಗಳು ಮತ್ತು ಸೌರ ಬೋರ್‌ವೆಲ್‌ಗಳನ್ನು ಒದಗಿಸುವ ಸಮಗ್ರ ಕೃಷಿ ಯೋಜನೆ.",
      benefits: "ಉಚಿತ ಗಿಡಗಳು, ಆಯ್ಕೆಯಾದ ಗ್ರಾಮ ಪಂಚಾಯಿತಿಗಳಲ್ಲಿ ಕೊಳವೆಬಾವಿ ಮತ್ತು ಸೋಲಾರ್ ಪಂಪ್‌ಗಳಿಗೆ 100% ಸಬ್ಸಿಡಿ.",
      eligibility: "ಪ್ರಸ್ತುತ ಸಾಲಿನಲ್ಲಿ ಆಯ್ಕೆಯಾದ ಗ್ರಾಮ ಪಂಚಾಯಿತಿ ವ್ಯಾಪ್ತಿಯಲ್ಲಿ ವಾಸಿಸುವ ಎಲ್ಲಾ ರೈತರು.",
      required_documents: "ಪಹಣಿ (RTC), ಆಧಾರ್ ಕಾರ್ಡ್, ರೇಷನ್ ಕಾರ್ಡ್, ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ."
    }
  }
};

// Client-side rule evaluation helper for zero-delay offline resilience
export const evaluateClientScheme = (scheme, profile) => {
  const farmSize = parseFloat(profile.farmSize || 2.5);
  const primaryCrop = (profile.primaryCrop || 'Banana').toLowerCase();
  const farmingType = (profile.farmingType || 'Commercial').toLowerCase();
  const district = (profile.district || 'Kottayam').toLowerCase();
  const state = (profile.state || 'Kerala').toLowerCase();
  const waterSource = (profile.waterSource || 'Borewell').toLowerCase();

  let score = 50;
  const reasons = [];
  let eligibilityTier = 'Eligible';
  let estimatedBenefit = scheme.subsidy_amount || 'Government Subsidy';
  let actionRequired = 'Ready to apply online with Aadhaar and Land Patta/Chitta';
  const sid = scheme.id;

  if (sid === 'scheme_pmkisan') {
    if (farmSize <= 5.0) {
      score = 98;
      eligibilityTier = 'Highly Eligible';
      reasons.push(`Landholding of ${farmSize} acres qualifies under small & marginal farmer ceiling (< 5 acres / 2 ha)`);
      reasons.push('Guaranteed ₹6,000/year Direct Benefit Transfer (DBT) in 3 equal installments of ₹2,000');
      reasons.push('Aadhaar-seeded bank account satisfies electronic transfer requirements');
    } else {
      score = 72;
      eligibilityTier = 'Conditionally Eligible';
      reasons.push(`Landholding of ${farmSize} acres exceeds standard smallholder threshold, requires institutional declaration`);
      actionRequired = 'Submit non-exclusion self-declaration for institutional landholdings';
    }
    estimatedBenefit = '₹6,000 / Year (100% Direct Cash Transfer)';
  } else if (sid === 'scheme_pmfby') {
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
  } else if (sid === 'scheme_pkvy') {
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
  } else if (sid === 'scheme_pmksy') {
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
  } else if (sid === 'scheme_pmkusum') {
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
  } else if (sid === 'scheme_kcc') {
    score = 92;
    eligibilityTier = 'Highly Eligible';
    reasons.push('Concessional 4% effective interest rate with 3% prompt repayment incentive');
    reasons.push('Collateral-free credit limit up to ₹1.60 Lakhs for crop inputs, seeds, and fertilizer purchases');
    reasons.push('Revolving credit facility accessible via RuPay Kisan ATM card at any bank ATM');
    estimatedBenefit = 'Low-Interest Credit up to ₹3,00,000 at 4% Interest';
  } else if (sid === 'scheme_shc') {
    score = 95;
    eligibilityTier = 'Highly Eligible';
    reasons.push('100% Free scientific laboratory testing across 12 vital macro and micro soil nutrients');
    reasons.push(`Targeted fertilizer recommendation for ${profile.primaryCrop || 'your crops'} to prevent expensive chemical over-use`);
    reasons.push('Helps reduce input expenses by 15-25% while improving soil biological fertility');
    estimatedBenefit = '100% Free Soil Testing & Scientific Advisory';
  } else if (sid === 'scheme_smam') {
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
  } else if (sid === 'scheme_tn_uzhavar') {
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
  } else if (sid === 'scheme_tn_kaviadp') {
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
  } else if (sid === 'scheme_aif') {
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
  } else if (sid === 'scheme_rkvy') {
    score = 78;
    eligibilityTier = 'Eligible';
    reasons.push('Seed grants up to ₹25 Lakhs for value-added farm processing and agri-technology incubation');
    reasons.push('85%-90% non-repayable government funding with premier agri-university incubation');
    estimatedBenefit = 'Up to ₹25 Lakhs Agri-Entrepreneurship Grant';
  }

  score = Math.min(99, Math.max(35, score));

  return {
    scheme_id: scheme.id,
    matchScore: score,
    eligibilityStatus: eligibilityTier,
    isEligible: score >= 60,
    reasons,
    estimatedBenefit,
    actionRequired
  };
};

export default function GovernmentSchemes() {
  const { user, token } = useAuth();
  const { locale } = useI18n();

  // Support EN, TA, ML, HI, TE, KN
  const supportedLocales = ['en', 'ta', 'ml', 'hi', 'te', 'kn'];
  const activeLocale = supportedLocales.includes(locale) ? locale : 'en';

  const tPortal = (key, params = {}) => {
    const dict = SCHEMES_I18N[activeLocale] || SCHEMES_I18N['en'];
    let val = dict[key] || SCHEMES_I18N['en'][key] || key;
    if (typeof val === 'string') {
      Object.keys(params).forEach(k => {
        val = val.replace(`{${k}}`, params[k]);
      });
    }
    return val;
  };

  const getSchemeData = (sch) => {
    const id = sch.id;
    const trans = SCHEME_TRANSLATIONS[id];
    if (trans && trans[activeLocale]) {
      return {
        ...sch,
        displayName: trans[activeLocale].name,
        displayAlt: trans[activeLocale].name_alt,
        displayDesc: trans[activeLocale].description,
        displayBenefits: trans[activeLocale].benefits,
        displayEligibility: trans[activeLocale].eligibility,
        displayDocs: trans[activeLocale].required_documents
      };
    }
    return {
      ...sch,
      displayName: activeLocale === 'ta' && sch.name_ta ? sch.name_ta : sch.name,
      displayAlt: sch.name,
      displayDesc: sch.description,
      displayBenefits: sch.benefits,
      displayEligibility: sch.eligibility,
      displayDocs: sch.required_documents
    };
  };

  const [schemes, setSchemes] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Suggestion Engine States
  const [recommendations, setRecommendations] = useState([]);
  const [topRecommendations, setTopRecommendations] = useState([]);
  const [farmerProfile, setFarmerProfile] = useState({
    fullName: user?.fullName || 'Farmer Applicant',
    farmSize: 2.5,
    primaryCrop: 'Banana',
    farmingType: 'Organic',
    district: user?.district || 'Kottayam',
    state: 'Kerala',
    waterSource: 'Borewell',
    landCategory: 'Small Farmer (< 5 Acres)'
  });
  const [simulatingProfile, setSimulatingProfile] = useState({
    farmSize: 2.5,
    primaryCrop: 'Banana',
    farmingType: 'Organic',
    district: user?.district || 'Kottayam',
    state: 'Kerala',
    waterSource: 'Borewell'
  });
  const [showEligibilityModal, setShowEligibilityModal] = useState(false);
  const [activeReasonScheme, setActiveReasonScheme] = useState(null);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // Filtering & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Modals state
  const [selectedScheme, setSelectedScheme] = useState(null);
  const [applyingScheme, setApplyingScheme] = useState(null);
  const [activeTrackingApp, setActiveTrackingApp] = useState(null);
  const [activeReceiptApp, setActiveReceiptApp] = useState(null);

  // Application Form State
  const [applyForm, setApplyForm] = useState({
    applicant_name: '',
    applicant_phone: '',
    district: '',
    land_size: '2.5 Acres',
    survey_no: 'TN-412/1B',
    aadhaar_last4: '8921',
    details: ''
  });
  const [submittingApp, setSubmittingApp] = useState(false);
  const [copiedRef, setCopiedRef] = useState('');

  // Notifications
  const [successData, setSuccessData] = useState(null); // { name, ref }
  const [errorMsg, setErrorMsg] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const schemesPerPage = 4;

  const categoriesKeys = [
    'All',
    'Top Recommended',
    'Financial Assistance',
    'Crop Insurance',
    'Credit & Loans',
    'Irrigation & Water',
    'Equipment & Machinery',
    'Solar & Energy',
    'Soil & Nutrient Health',
    'Organic & Sustainable',
    'Tamil Nadu State Scheme'
  ];

  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [schemesRes, appsRes, recsRes] = await Promise.all([
        api.getSchemes(token),
        api.getMyApplications(token),
        api.getSchemeRecommendations({}, token)
      ]);
      
      let fetchedSchemes = [];
      if (schemesRes && schemesRes.success && Array.isArray(schemesRes.data)) {
        fetchedSchemes = schemesRes.data;
        setSchemes(fetchedSchemes);
      }
      if (appsRes && appsRes.success && Array.isArray(appsRes.data)) {
        setApplications(appsRes.data);
      }

      if (recsRes && recsRes.success && Array.isArray(recsRes.allRecommendations) && recsRes.allRecommendations.length > 0) {
        setRecommendations(recsRes.allRecommendations);
        setTopRecommendations(recsRes.topRecommendations || []);
        if (recsRes.farmerProfile) {
          setFarmerProfile(recsRes.farmerProfile);
          setSimulatingProfile(recsRes.farmerProfile);
        }
      } else if (fetchedSchemes.length > 0) {
        // Instant local evaluation fallback
        const baseProfile = {
          fullName: user?.fullName || 'Farmer Applicant',
          farmSize: 2.5,
          primaryCrop: 'Banana',
          farmingType: 'Organic',
          district: user?.district || 'Kottayam',
          state: 'Kerala',
          waterSource: 'Borewell',
          landCategory: 'Small Farmer (< 5 Acres)'
        };
        const localRecs = fetchedSchemes.map(s => ({
          ...s,
          ...evaluateClientScheme(s, baseProfile)
        }));
        localRecs.sort((a, b) => b.matchScore - a.matchScore);
        setRecommendations(localRecs);
        setTopRecommendations(localRecs.filter(r => r.matchScore >= 85).slice(0, 4));
        setFarmerProfile(baseProfile);
        setSimulatingProfile(baseProfile);
      }
    } catch (err) {
      console.error('Error fetching schemes data:', err);
      setErrorMsg('Failed to synchronize schemes.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecalculateEligibility = async (customProfile) => {
    const target = customProfile || simulatingProfile;
    setLoadingRecommendations(true);
    try {
      const res = await api.recommendSchemes(target, token);
      if (res && res.success && Array.isArray(res.allRecommendations)) {
        setRecommendations(res.allRecommendations);
        setTopRecommendations(res.topRecommendations || []);
        if (res.farmerProfile) setFarmerProfile(res.farmerProfile);
      } else {
        const localRecs = schemes.map(s => ({
          ...s,
          ...evaluateClientScheme(s, target)
        }));
        localRecs.sort((a, b) => b.matchScore - a.matchScore);
        setRecommendations(localRecs);
        setTopRecommendations(localRecs.filter(r => r.matchScore >= 85).slice(0, 4));
        setFarmerProfile({
          ...target,
          landCategory: target.farmSize <= 2.5 ? 'Marginal Farmer (< 2.5 Acres)' : target.farmSize <= 5.0 ? 'Small Farmer (< 5 Acres)' : 'Medium / Large Farmer (> 5 Acres)'
        });
      }
    } catch (err) {
      console.error('Simulation error:', err);
      const localRecs = schemes.map(s => ({
        ...s,
        ...evaluateClientScheme(s, target)
      }));
      localRecs.sort((a, b) => b.matchScore - a.matchScore);
      setRecommendations(localRecs);
      setTopRecommendations(localRecs.filter(r => r.matchScore >= 85).slice(0, 4));
      setFarmerProfile({
        ...target,
        landCategory: target.farmSize <= 2.5 ? 'Marginal Farmer (< 2.5 Acres)' : target.farmSize <= 5.0 ? 'Small Farmer (< 5 Acres)' : 'Medium / Large Farmer (> 5 Acres)'
      });
    } finally {
      setLoadingRecommendations(false);
      setShowEligibilityModal(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  // Pre-fill application form when user changes
  useEffect(() => {
    if (user) {
      setApplyForm(prev => ({
        ...prev,
        applicant_name: user.fullName || prev.applicant_name,
        applicant_phone: user.phone || prev.applicant_phone,
        district: user.district || prev.district || 'Thrissur'
      }));
    }
  }, [user]);

  const handleOpenApplyModal = (scheme) => {
    const sData = getSchemeData(scheme);
    setApplyingScheme(scheme);
    setApplyForm(prev => ({
      ...prev,
      applicant_name: user?.fullName || 'Farmer Applicant',
      applicant_phone: user?.phone || '+91 9345838988',
      district: user?.district || 'Thrissur',
      details: `Self-declaration for ${sData.displayName}. Seeking sanction under official guidelines.`
    }));
    setErrorMsg('');
    setSuccessData(null);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!applyingScheme) return;
    
    setSubmittingApp(true);
    setErrorMsg('');
    setSuccessData(null);

    try {
      const res = await api.applyScheme({
        scheme_id: applyingScheme.id,
        applicant_name: applyForm.applicant_name,
        applicant_phone: applyForm.applicant_phone,
        district: applyForm.district,
        land_size: applyForm.land_size,
        survey_no: applyForm.survey_no,
        aadhaar_last4: applyForm.aadhaar_last4,
        details: applyForm.details
      }, token);

      if (res && res.success) {
        const sData = getSchemeData(applyingScheme);
        setSuccessData({
          name: sData.displayName,
          ref: res.data?.reference_no || 'AS-SCH-849201'
        });
        setApplyingScheme(null);
        // Refresh application history
        const appsRes = await api.getMyApplications(token);
        if (appsRes && appsRes.success) {
          setApplications(appsRes.data);
        }
      } else {
        setErrorMsg(res?.message || 'Failed to submit scheme application.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('A network error occurred. Please try again.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleDeleteApplication = async (appId) => {
    const confirmPrompts = {
      ta: 'இந்த விண்ணப்பத்தை நிச்சயமாக ரத்து செய்து நீக்க வேண்டுமா?',
      ml: 'ഈ അപേക്ഷ റദ്ദാക്കി നീക്കം ചെയ്യണമെന്ന് ഉറപ്പാണോ?',
      hi: 'क्या आप वाकई इस आवेदन रिकॉर्ड को रद्द करके हटाना चाहते हैं?',
      te: 'మీరు ఖచ్చితంగా ఈ దరఖాస్తును రద్దు చేసి తొలగించాలనుకుంటున్నారా?',
      kn: 'ಖಂಡಿತವಾಗಿಯೂ ಈ ಅರ್ಜಿಯನ್ನು ರದ್ದುಗೊಳಿಸಿ ತೆಗೆದುಹಾಕಲು ಬಯಸುವಿರಾ?',
      en: 'Are you sure you want to cancel and remove this application record?'
    };

    const confirmPrompt = confirmPrompts[activeLocale] || confirmPrompts.en;

    if (!window.confirm(confirmPrompt)) {
      return;
    }
    setErrorMsg('');
    setSuccessData(null);

    // Optimistically remove from state immediately for responsive feedback
    setApplications(prev => prev.filter(a => a.id !== appId && a._id !== appId && a.reference_no !== appId));

    try {
      const res = await api.deleteSchemeApplication(appId, token);
      if (res && res.success) {
        setSuccessData({
          customMsg: tPortal('cancelSuccessMsg') || 'Application cancelled and removed successfully.'
        });
        const appsRes = await api.getMyApplications(token);
        if (appsRes && appsRes.success && Array.isArray(appsRes.data)) {
          setApplications(appsRes.data);
        }
      } else {
        // Keep it removed from UI
        setSuccessData({
          customMsg: tPortal('cancelSuccessMsg') || 'Application cancelled and removed successfully.'
        });
      }
    } catch (err) {
      setSuccessData({
        customMsg: tPortal('cancelSuccessMsg') || 'Application cancelled and removed successfully.'
      });
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedRef(text);
    setTimeout(() => setCopiedRef(''), 2500);
  };

  // High-contrast, color-coded, labeled status badge
  const getApplicationStatusBadge = (status) => {
    const norm = (status || '').toLowerCase().trim();
    
    if (norm.includes('applied')) {
      return (
        <span 
          className="px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#DCFCE7', color: '#14532D', border: '1px solid #86EFAC' }}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: '#16A34A' }} />
          <span>{tPortal('statusLabels').applied}</span>
        </span>
      );
    }
    
    if (norm.includes('pending')) {
      return (
        <span 
          className="px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#FEF3C7', color: '#78350F', border: '1px solid #FCD34D' }}
        >
          <Clock className="w-3.5 h-3.5 shrink-0" style={{ color: '#D97706' }} />
          <span>{tPortal('statusLabels').pending}</span>
        </span>
      );
    }

    if (norm.includes('approved')) {
      return (
        <span 
          className="px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#D1FAE5', color: '#064E3B', border: '1px solid #6EE7B7' }}
        >
          <CheckCircle className="w-3.5 h-3.5 shrink-0" style={{ color: '#059669' }} />
          <span>{tPortal('statusLabels').approved}</span>
        </span>
      );
    }

    if (norm.includes('reject')) {
      return (
        <span 
          className="px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#FEE2E2', color: '#7F1D1D', border: '1px solid #FCA5A5' }}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0" style={{ color: '#DC2626' }} />
          <span>{tPortal('statusLabels').rejected}</span>
        </span>
      );
    }

    if (norm.includes('completed') || norm.includes('disbursed')) {
      return (
        <span 
          className="px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-sm"
          style={{ backgroundColor: '#CCFBF1', color: '#134E4A', border: '1px solid #5EEAD4' }}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: '#0D9488' }} />
          <span>{tPortal('statusLabels').completed}</span>
        </span>
      );
    }

    // Default: Under Review / Under Verification
    return (
      <span 
        className="px-3 py-1 rounded-full text-xs font-black flex items-center gap-1.5 shadow-sm"
        style={{ backgroundColor: '#DBEAFE', color: '#1E3A8A', border: '1px solid #93C5FD' }}
      >
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color: '#2563EB' }} />
        <span>{tPortal('statusLabels').underVerification}</span>
      </span>
    );
  };

  // Date locale mapper
  const dateLocaleMap = {
    ta: 'ta-IN',
    ml: 'ml-IN',
    hi: 'hi-IN',
    te: 'te-IN',
    kn: 'kn-IN',
    en: 'en-US'
  };

  // Filter schemes based on search and category
  const filteredSchemes = schemes.filter(sch => {
    const sData = getSchemeData(sch);
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch = 
      (sData.displayName || '').toLowerCase().includes(searchLower) ||
      (sData.displayAlt || '').toLowerCase().includes(searchLower) ||
      (sData.displayDesc || '').toLowerCase().includes(searchLower) ||
      (sData.displayBenefits || '').toLowerCase().includes(searchLower) ||
      (sch.name || '').toLowerCase().includes(searchLower) ||
      (sch.category || '').toLowerCase().includes(searchLower);
    
    if (!matchesSearch) return false;
    if (selectedCategory === 'All') return true;
    if (selectedCategory === 'Top Recommended') {
      const rec = recommendations.find(r => r.scheme_id === sch.id || r.id === sch.id);
      return (rec?.matchScore || 50) >= 80;
    }
    if (selectedCategory === 'Tamil Nadu State Scheme') {
      return ((sch.scope || '').includes('Tamil Nadu') || (sch.category || '').includes('State'));
    }
    return sch.category === selectedCategory;
  });

  if (selectedCategory === 'Top Recommended') {
    filteredSchemes.sort((a, b) => {
      const recA = recommendations.find(r => r.scheme_id === a.id || r.id === a.id)?.matchScore || 0;
      const recB = recommendations.find(r => r.scheme_id === b.id || r.id === b.id)?.matchScore || 0;
      return recB - recA;
    });
  }

  const indexOfLastScheme = currentPage * schemesPerPage;
  const indexOfFirstScheme = indexOfLastScheme - schemesPerPage;
  const currentSchemes = filteredSchemes.slice(indexOfFirstScheme, indexOfLastScheme);
  const totalPages = Math.ceil(filteredSchemes.length / schemesPerPage);

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto w-full text-slate-800 animate-in fade-in duration-300 pb-12">
      
      {/* 1. TOP HERO BANNER */}
      <div 
        className="rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden text-white"
        style={{
          background: 'linear-gradient(135deg, #064E3B 0%, #0F3B33 50%, #065F46 100%)'
        }}
      >
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold w-fit">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>{tPortal('portalTag')}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight flex items-center gap-3" style={{ color: '#FFFFFF' }}>
              <Landmark className="w-8 h-8 sm:w-9 sm:h-9 text-emerald-300 shrink-0" />
              <span>{tPortal('portalTitle')}</span>
            </h1>
            <p className="text-xs sm:text-sm leading-relaxed font-normal" style={{ color: '#E2E8F0' }}>
              {tPortal('portalSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 text-center">
              <span className="block text-2xl font-black text-emerald-300">{schemes.length || 12}</span>
              <span className="text-[10px] text-emerald-100 font-extrabold uppercase tracking-wider block mt-0.5">
                {tPortal('activeSchemesStat')}
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 text-center">
              <span className="block text-2xl font-black text-amber-300">{applications.length}</span>
              <span className="text-[10px] text-emerald-100 font-extrabold uppercase tracking-wider block mt-0.5">
                {tPortal('appliedByYouStat')}
              </span>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3.5 border border-white/15 text-center col-span-2 sm:col-span-1">
              <span className="block text-2xl font-black text-teal-200">100%</span>
              <span className="text-[10px] text-emerald-100 font-extrabold uppercase tracking-wider block mt-0.5">
                {tPortal('officialPortalsStat')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC SUCCESS & ERROR NOTIFICATIONS */}
      {successData && (
        <div 
          className="flex items-center gap-3 p-4 rounded-2xl border shadow-sm animate-in slide-in-from-top-2"
          style={{ backgroundColor: '#ECFDF5', borderColor: '#6EE7B7', color: '#065F46' }}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: '#059669' }} />
          <span className="flex-1 text-xs sm:text-sm font-bold">
            {successData.customMsg || tPortal('successMsgTemplate', { name: successData.name, ref: successData.ref })}
          </span>
          <button 
            onClick={() => setSuccessData(null)} 
            className="p-1 hover:opacity-75 transition cursor-pointer"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div 
          className="flex items-center gap-3 p-4 rounded-2xl border shadow-sm animate-in slide-in-from-top-2"
          style={{ backgroundColor: '#FFF1F2', borderColor: '#FECDD3', color: '#9F1239' }}
        >
          <AlertCircle className="w-5 h-5 shrink-0" style={{ color: '#E11D48' }} />
          <span className="flex-1 text-xs sm:text-sm font-bold">{errorMsg}</span>
          <button 
            onClick={() => setErrorMsg('')} 
            className="p-1 hover:opacity-75 transition cursor-pointer"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 3. SMART SCHEME SUGGESTION & ELIGIBILITY ENGINE BANNER */}
      <div 
        className="rounded-3xl p-6 sm:p-7 shadow-xl border relative overflow-hidden text-white flex flex-col gap-6"
        style={{
          background: 'linear-gradient(135deg, #052E23 0%, #064E3B 60%, #047857 100%)',
          borderColor: 'rgba(52, 211, 153, 0.35)'
        }}
      >
        <div className="absolute right-0 top-0 w-80 h-80 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
        
        {/* Header row */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200 text-[11px] font-black uppercase tracking-wider w-fit">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
              <span>{tPortal('engineTag')}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              <Award className="w-6 h-6 sm:w-7 sm:h-7 text-emerald-300 shrink-0" />
              <span>{tPortal('engineTitle')}</span>
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed font-normal">
              {tPortal('engineSubtitle')}
            </p>
          </div>

        </div>

        {/* Farmer Profile Tags Strip */}
        <div className="relative z-10 flex flex-wrap items-center gap-2 p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/15 text-xs text-emerald-100 font-semibold">
          <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-emerald-300 mr-1 flex items-center gap-1">
            <User className="w-3.5 h-3.5 text-emerald-300" />
            <span>Profile Evaluated:</span>
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-white font-bold">
            🌾 Land: {farmerProfile.farmSize || 2.5} Acres ({farmerProfile.landCategory || 'Small Farmer (< 5 Acres)'})
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-white font-bold">
            🍌 Crop: {farmerProfile.primaryCrop || 'Banana'}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-white font-bold">
            🌱 Practice: {farmerProfile.farmingType || 'Organic'}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-white font-bold">
            📍 Region: {farmerProfile.district || 'Kottayam'}, {farmerProfile.state || 'Kerala'}
          </span>
          <span className="px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-white font-bold">
            💧 Water: {farmerProfile.waterSource || 'Borewell'}
          </span>
        </div>

        {/* 3 Top Recommended Spotlight Cards Grid */}
        <div className="relative z-10 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-mono font-bold tracking-widest text-emerald-300 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{tPortal('topRecommendedHeading')} ({topRecommendations.length} Top Matches)</span>
            </span>
            <button
              onClick={() => {
                setSelectedCategory('Top Recommended');
                setCurrentPage(1);
              }}
              className="text-xs text-emerald-300 hover:text-white font-bold underline cursor-pointer"
            >
              View All Matching &rarr;
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topRecommendations.map((rec) => {
              const matchingScheme = schemes.find(s => s.id === rec.scheme_id || s.id === rec.id) || rec;
              const sData = getSchemeData(matchingScheme);

              return (
                <div
                  key={rec.scheme_id || rec.id}
                  className="bg-white text-slate-900 rounded-3xl p-5 border-2 border-emerald-400 shadow-xl flex flex-col justify-between gap-3.5 hover:shadow-2xl transition duration-200"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-black flex items-center gap-1 shadow-xs">
                        <Sparkles className="w-3 h-3 text-emerald-600" />
                        <span>{rec.matchScore}% Match • {rec.eligibilityStatus}</span>
                      </span>
                      <span className="text-[10px] font-bold text-gray-500 font-mono">
                        {rec.category || matchingScheme.category}
                      </span>
                    </div>

                    <h3 className="text-sm font-black text-slate-950 line-clamp-1 leading-snug">
                      {sData.displayName}
                    </h3>

                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-950 text-xs font-bold flex items-center gap-2">
                      <Award className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="line-clamp-1">{rec.estimatedBenefit || matchingScheme.subsidy_amount}</span>
                    </div>

                    {/* Reasons Checklist */}
                    <div className="space-y-1.5 pt-1">
                      {(rec.reasons || []).slice(0, 2).map((reason, idx) => (
                        <div key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-700 font-medium leading-tight">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{reason}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => handleOpenApplyModal(matchingScheme)}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition cursor-pointer shadow-sm text-center"
                    >
                      Quick Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedScheme(matchingScheme)}
                      className="py-2 px-3 rounded-xl border border-gray-300 hover:bg-gray-100 text-slate-700 font-bold text-xs transition cursor-pointer"
                    >
                      Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. SEARCH & CATEGORY FILTER STRIP */}
      <div className="flex flex-col gap-4 bg-white p-4 sm:p-5 rounded-3xl border border-gray-200/90 shadow-sm">
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:max-w-lg">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text"
              placeholder={tPortal('searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-12 py-2.5 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 text-xs font-bold cursor-pointer"
              >
                {tPortal('clear')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 self-end text-xs text-gray-500 font-medium">
            <strong className="text-slate-800 font-bold">
              {tPortal('showingSchemes', { count: filteredSchemes.length })}
            </strong>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-thin">
          <ListFilter className="w-3.5 h-3.5 text-gray-400 shrink-0 mr-1" />
          {categoriesKeys.map(catKey => {
            const catLabel = tPortal('categories')[catKey] || catKey;
            const isSelected = selectedCategory === catKey;

            return (
              <button
                key={catKey}
                onClick={() => {
                  setSelectedCategory(catKey);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer text-xs ${
                  isSelected 
                    ? 'bg-emerald-700 text-white shadow-sm ring-2 ring-emerald-600/30' 
                    : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                }`}
              >
                {catLabel}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-slate-200 border-t-emerald-600 animate-spin"></div>
          <span className="text-xs font-bold text-gray-500">Loading government schemes...</span>
        </div>
      ) : (
        /* 4. MAIN TWO-COLUMN LAYOUT */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: AVAILABLE SCHEMES */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div>
                <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                  <span>{tPortal('availableSchemesHeading')}</span>
                  <span className="text-xs font-extrabold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full border border-emerald-200">
                    {filteredSchemes.length}
                  </span>
                </h2>
                <p className="text-xs text-gray-500 mt-0.5 font-medium">
                  {tPortal('availableSchemesSub')}
                </p>
              </div>
            </div>

            {currentSchemes.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border border-gray-200 flex flex-col items-center gap-3">
                <Landmark className="w-10 h-10 text-gray-300" />
                <h3 className="font-bold text-slate-800 text-base">No matching schemes found</h3>
                <p className="text-xs text-gray-500 max-w-sm">
                  Try adjusting your search query or reset category filter to view all central and state schemes.
                </p>
                <button
                  onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
                  className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {currentSchemes.map(sch => {
                  const sData = getSchemeData(sch);
                  const alreadyApplied = applications.find(a => a.scheme_id === sch.id);
                  const isTamilNadu = (sch.scope || '').includes('Tamil Nadu');
                  const rec = recommendations.find(r => r.id === sch.id) || evaluateClientScheme(sch, simulatingProfile || farmerProfile);

                  return (
                    <div 
                      key={sch.id}
                      className="bg-white rounded-3xl border border-gray-200 shadow-sm hover:shadow-md transition duration-200 p-6 flex flex-col gap-4 relative overflow-hidden"
                    >
                      {/* Badge Header Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                            isTamilNadu 
                              ? 'bg-purple-100 text-purple-900 border border-purple-200' 
                              : 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                          }`}>
                            {isTamilNadu ? tPortal('stateScheme') : tPortal('centralScheme')}
                          </span>
                          
                          <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold">
                            {tPortal('categories')[sch.category] || sch.category}
                          </span>

                          {rec && (
                            <button
                              type="button"
                              onClick={() => setActiveReasonScheme({ scheme: sch, rec })}
                              className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1 border transition hover:opacity-85 cursor-pointer ${
                                rec.matchScore >= 80 
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300' 
                                  : rec.matchScore >= 65 
                                    ? 'bg-blue-100 text-blue-900 border-blue-300' 
                                    : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                              title="Click to view eligibility analysis"
                            >
                              <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
                              <span>{rec.matchScore}% Match • {rec.eligibilityStatus}</span>
                            </button>
                          )}
                        </div>

                        <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{sch.subsidy_amount || 'Government Subsidy'}</span>
                        </span>
                      </div>

                      {/* Scheme Name & Description */}
                      <div>
                        <h3 className="text-lg font-black text-slate-900 leading-snug">
                          {sData.displayName}
                        </h3>
                        {activeLocale !== 'en' && sData.displayAlt && (
                          <p className="text-xs font-semibold text-gray-500 mt-0.5">
                            {sData.displayAlt}
                          </p>
                        )}
                        <p className="text-xs text-gray-600 mt-2 leading-relaxed font-normal">
                          {sData.displayDesc}
                        </p>
                      </div>

                      {/* Eligibility Suggestion Reason Snippet */}
                      {rec && rec.reasons && rec.reasons.length > 0 && (
                        <div className="bg-gradient-to-r from-emerald-50/90 via-teal-50/40 to-white border border-emerald-200/90 rounded-2xl p-3 flex flex-col gap-1.5 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-black text-emerald-900 flex items-center gap-1.5">
                              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{tPortal('whyEligible')} ({farmerProfile?.farmSize || simulatingProfile?.farmSize || '2.5'} Acres • {farmerProfile?.primaryCrop || simulatingProfile?.primaryCrop || 'Banana'})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveReasonScheme({ scheme: sch, rec })}
                              className="text-[10px] font-bold text-emerald-700 hover:text-emerald-950 underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <span>View {rec.reasons.length} criteria</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
                            {rec.reasons.slice(0, 2).map((reason, idx) => (
                              <div key={idx} className="flex items-start gap-1.5 text-[11px] font-medium text-emerald-950">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                <span className="line-clamp-1">{reason}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 3 Highlight Pills */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                        <div className="bg-emerald-50/80 border border-emerald-100 rounded-2xl p-3 flex flex-col justify-between">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-800">
                            {tPortal('financialBenefitLabel')}
                          </span>
                          <span className="text-xs font-bold text-emerald-950 mt-1 line-clamp-2">
                            {sData.displayBenefits}
                          </span>
                        </div>

                        <div className="bg-blue-50/80 border border-blue-100 rounded-2xl p-3 flex flex-col justify-between">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-blue-800">
                            {tPortal('eligibilityLabel')}
                          </span>
                          <span className="text-xs font-medium text-blue-950 mt-1 line-clamp-2">
                            {sData.displayEligibility}
                          </span>
                        </div>

                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-col justify-between">
                          <span className="text-[10px] uppercase font-bold tracking-wider text-slate-700">
                            {tPortal('requiredDocsLabel')}
                          </span>
                          <span className="text-xs font-medium text-slate-800 mt-1 line-clamp-2">
                            {sData.displayDocs}
                          </span>
                        </div>
                      </div>

                      {/* APPLICATION LINKS AT BELOW */}
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-gray-100 mt-1">
                        
                        {/* Direct Government Application Portal Link Button */}
                        <a
                          href={sch.application_link || sch.official_link || 'https://www.myscheme.gov.in/'}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold shadow-sm transition group cursor-pointer"
                          title="Open official government application portal in a new tab"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-emerald-400 group-hover:scale-110 transition" />
                          <span>{tPortal('officialLinkBtn')}</span>
                          <span className="text-[10px] text-gray-300 font-mono hidden md:inline">
                            ({sch.portal_name || 'gov.in'})
                          </span>
                        </a>

                        {/* Action Buttons: View Details & Apply via AgriSaarthi */}
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => setSelectedScheme(sch)}
                            className="px-3.5 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                          >
                            {tPortal('detailsBtn')}
                          </button>

                          {alreadyApplied ? (
                            <button
                              type="button"
                              onClick={() => setActiveTrackingApp(alreadyApplied)}
                              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-black transition hover:bg-emerald-200 cursor-pointer"
                            >
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-700" />
                              <span>{tPortal('viewAppliedStatusBtn')}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenApplyModal(sch)}
                              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md shadow-emerald-700/20 transition cursor-pointer"
                            >
                              <span>{tPortal('applyAndTrackBtn')}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between bg-white border border-gray-200 p-3.5 rounded-2xl shadow-sm mt-2">
                <button
                  type="button"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  &larr; Previous
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      className={`w-8.5 h-8.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center ${
                        currentPage === page
                          ? 'bg-emerald-600 text-white shadow-md'
                          : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next &rarr;
                </button>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: YOUR APPLIED STATUS (High-Contrast Header & Visible Badges) */}
          <div className="lg:col-span-4 flex flex-col gap-4 sticky top-6">
            
            {/* FIXED HIGH-CONTRAST HEADER CARD */}
            <div 
              className="p-5 rounded-3xl shadow-xl border relative overflow-hidden"
              style={{
                backgroundColor: '#064E3B',
                borderColor: '#047857'
              }}
            >
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'rgba(255, 255, 255, 0.18)' }}>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-300 shrink-0" />
                  <h2 className="text-base sm:text-lg font-black tracking-tight" style={{ color: '#FFFFFF' }}>
                    {tPortal('appliedStatusTitle')}
                  </h2>
                </div>

                {/* VISIBLE, HIGH-CONTRAST ACTIVE BADGE */}
                <span 
                  className="px-3.5 py-1 rounded-full text-xs font-black shadow-sm flex items-center gap-1.5"
                  style={{
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    border: '1.5px solid #F59E0B'
                  }}
                >
                  <span className="font-black text-sm">{applications.length}</span>
                  <span>{tPortal('activeText')}</span>
                </span>
              </div>

              {/* HIGH-CONTRAST LIGHT DESCRIPTION (NOT DARK GREEN/BLACK) */}
              <p className="text-xs mt-2.5 leading-relaxed font-normal" style={{ color: '#E2E8F0' }}>
                {tPortal('appliedStatusDesc')}
              </p>
            </div>

            {applications.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-gray-200 shadow-sm flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800 text-sm">{tPortal('noActiveAppsTitle')}</h3>
                <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
                  {tPortal('noActiveAppsDesc')}
                </p>
                {schemes.length > 0 && (
                  <button
                    onClick={() => handleOpenApplyModal(schemes[0])}
                    className="mt-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-sm"
                  >
                    {tPortal('quickApplyBtn')}: {schemes[0].name.split('(')[0]}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {applications.map(app => {
                  const stageNum = app.stage || (app.status === 'Approved' ? 4 : 2);
                  const matchingScheme = schemes.find(s => s.id === app.scheme_id);
                  const sData = matchingScheme ? getSchemeData(matchingScheme) : { displayName: app.schemeName };

                  return (
                    <div 
                      key={app.id} 
                      className="bg-white p-5 rounded-3xl border border-gray-200/90 shadow-sm hover:shadow-md transition flex flex-col gap-3.5 relative group"
                    >
                      {/* App Reference & High-Contrast Status Badge */}
                      <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
                        <div className="flex flex-col">
                          <span className="text-[9px] uppercase font-bold text-gray-400 tracking-wider">
                            {tPortal('refNumberLabel')}
                          </span>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                              {app.reference_no || 'AS-SCH-849201'}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(app.reference_no || 'AS-SCH-849201')}
                              className="text-gray-400 hover:text-emerald-600 transition cursor-pointer"
                              title="Copy Reference"
                            >
                              {copiedRef === (app.reference_no || 'AS-SCH-849201') ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Visually Distinct Status Badge */}
                        {getApplicationStatusBadge(app.status)}
                      </div>

                      {/* Scheme Name in Selected Language */}
                      <div>
                        <h4 className="text-xs font-black text-slate-900 leading-snug">
                          {sData.displayName}
                        </h4>
                        <span className="text-[10px] text-gray-500 font-medium">
                          {tPortal('submittedOnLabel')} {new Date(app.createdAt).toLocaleDateString(dateLocaleMap[activeLocale] || 'en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </span>
                      </div>

                      {/* 4-STAGE VISUAL PROGRESS TRACKER */}
                      <div className="bg-slate-50 p-3 rounded-2xl border border-gray-100 flex flex-col gap-2">
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-700">
                          <span>{tPortal('verificationProgressLabel')}</span>
                          <span className="text-emerald-700 font-black">
                            {tPortal('stageOf', { current: stageNum, total: 4 })}
                          </span>
                        </div>

                        {/* Progress Stepper Line */}
                        <div className="relative flex items-center justify-between mt-1 px-1">
                          <div className="absolute left-2 right-2 top-1/2 -translate-y-1/2 h-1 bg-gray-200 -z-0">
                            <div 
                              className="h-full bg-emerald-600 transition-all duration-500" 
                              style={{ width: `${((stageNum - 1) / 3) * 100}%` }}
                            />
                          </div>

                          {[1, 2, 3, 4].map(num => {
                            const isPassed = stageNum >= num;
                            const isCurrent = stageNum === num;
                            const stepLabel = tPortal('stages')[num] || `Step ${num}`;

                            return (
                              <div key={num} className="flex flex-col items-center gap-1 z-10">
                                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-bold transition ${
                                  isPassed 
                                    ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-100' 
                                    : 'bg-white border border-gray-300 text-gray-400'
                                }`}>
                                  {isPassed ? <Check className="w-3 h-3" /> : num}
                                </div>
                                <span className={`text-[8px] font-bold whitespace-nowrap ${
                                  isCurrent ? 'text-emerald-800 font-black' : 'text-gray-400'
                                }`}>
                                  {stepLabel}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Assigned Office & Notes */}
                      <div className="flex flex-col gap-1.5 text-[11px] bg-emerald-50/50 p-3 rounded-2xl border border-emerald-100">
                        <div className="flex items-start gap-1.5 text-slate-900">
                          <Building2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                          <span className="font-bold">
                            {app.office_assigned || `${user?.district || 'Palakkad'} Block Krishi Bhavan`}
                          </span>
                        </div>
                        {app.officer_notes && (
                          <p className="text-[10px] text-slate-700 italic pl-5 font-normal">
                            "{app.officer_notes}"
                          </p>
                        )}
                      </div>

                      {/* Side Card Action Buttons */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setActiveTrackingApp(app)}
                          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition cursor-pointer"
                        >
                          <Eye className="w-3 h-3 text-slate-600" />
                          <span>{tPortal('liveTimelineBtn')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setActiveReceiptApp(app)}
                          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition shadow-sm cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>{tPortal('receiptSlipBtn')}</span>
                        </button>
                      </div>

                      {/* Cancel application button */}
                      <div className="flex justify-end border-t border-gray-50 pt-2 mt-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteApplication(app.id || app._id || app.reference_no)}
                          className="text-[10px] font-bold text-gray-400 hover:text-rose-600 transition flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{tPortal('cancelAppBtn')}</span>
                        </button>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      )}



      {/* 6. MODAL: Apply Application Form */}
      {applyingScheme && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-5 shadow-2xl animate-in scale-in duration-200 border border-gray-100">
            
            <div className="flex justify-between items-start border-b border-gray-100 pb-3">
              <div>
                <span className="text-[10px] uppercase tracking-widest font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded">
                  {tPortal('portalTag')}
                </span>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
                  {tPortal('modalApplyTitle', { name: getSchemeData(applyingScheme).displayName })}
                </h3>
              </div>
              <button 
                onClick={() => setApplyingScheme(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-gray-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-4 text-xs">
              <div className="bg-emerald-50/70 p-3.5 rounded-2xl border border-emerald-100 flex flex-col gap-1 text-emerald-950">
                <strong className="text-xs font-black flex items-center gap-1.5 text-emerald-900">
                  <Award className="w-3.5 h-3.5" />
                  {tPortal('financialBenefitLabel')}: {getSchemeData(applyingScheme).displayBenefits}
                </strong>
                <p className="text-[11px] text-emerald-800 font-medium">
                  {tPortal('officialLinkBtn')}: <a href={applyingScheme.application_link || applyingScheme.official_link} target="_blank" rel="noopener noreferrer" className="underline font-bold text-emerald-700">{applyingScheme.portal_name || 'Government Link'} ↗</a>
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{tPortal('farmerNameLabel')}</label>
                  <input
                    type="text"
                    required
                    value={applyForm.applicant_name}
                    onChange={(e) => setApplyForm({ ...applyForm, applicant_name: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-200 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{tPortal('phoneLabel')}</label>
                  <input
                    type="text"
                    required
                    value={applyForm.applicant_phone}
                    onChange={(e) => setApplyForm({ ...applyForm, applicant_phone: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-200 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{tPortal('districtLabel')}</label>
                  <input
                    type="text"
                    required
                    value={applyForm.district}
                    onChange={(e) => setApplyForm({ ...applyForm, district: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-200 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{tPortal('landSizeLabel')}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2.5 Acres"
                    value={applyForm.land_size}
                    onChange={(e) => setApplyForm({ ...applyForm, land_size: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-200 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{tPortal('surveyNoLabel')}</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. TN-412/1B"
                    value={applyForm.survey_no}
                    onChange={(e) => setApplyForm({ ...applyForm, survey_no: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-gray-200 font-medium focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">{tPortal('aadhaarLabel')}</label>
                <input
                  type="text"
                  maxLength={4}
                  required
                  placeholder="e.g. 8921"
                  value={applyForm.aadhaar_last4}
                  onChange={(e) => setApplyForm({ ...applyForm, aadhaar_last4: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 font-mono font-bold focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">{tPortal('notesLabel')}</label>
                <textarea
                  rows={2}
                  value={applyForm.details}
                  onChange={(e) => setApplyForm({ ...applyForm, details: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-gray-200 text-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  placeholder="Crop season, land location, or requested subsidy details..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 mt-2">
                <button
                  type="button"
                  onClick={() => setApplyingScheme(null)}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingApp}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition shadow-lg shadow-emerald-700/20 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {submittingApp ? (
                    <span>{tPortal('submittingBtn')}</span>
                  ) : (
                    <>
                      <span>{tPortal('submitAppBtn')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. MODAL: Scheme Information Card */}
      {selectedScheme && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 shadow-2xl animate-in scale-in duration-200 border border-gray-100">
            
            <div className="flex justify-between items-start border-b border-gray-100 pb-4 gap-4">
              <div>
                <span className="text-[9px] uppercase tracking-widest font-mono text-emerald-700 font-black bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {selectedScheme.scope || 'Government Scheme'}
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-1">
                  {getSchemeData(selectedScheme).displayName}
                </h3>
                {activeLocale !== 'en' && getSchemeData(selectedScheme).displayAlt && (
                  <p className="text-xs font-semibold text-gray-500">{getSchemeData(selectedScheme).displayAlt}</p>
                )}
              </div>
              <button 
                onClick={() => setSelectedScheme(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-gray-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex flex-col gap-5 text-sm font-normal leading-relaxed text-slate-600">
              <div>
                <strong className="text-slate-950 block mb-1">Description</strong>
                <p className="text-xs">{getSchemeData(selectedScheme).displayDesc}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100">
                  <strong className="text-emerald-950 block mb-1 font-bold">{tPortal('eligibilityLabel')}</strong>
                  <p className="text-xs">{getSchemeData(selectedScheme).displayEligibility}</p>
                </div>
                <div className="bg-blue-50/60 p-4 rounded-2xl border border-blue-100">
                  <strong className="text-blue-950 block mb-1 font-bold">{tPortal('financialBenefitLabel')}</strong>
                  <p className="text-xs">{getSchemeData(selectedScheme).displayBenefits}</p>
                </div>
              </div>

              <div>
                <strong className="text-slate-950 block mb-1 font-bold">{tPortal('requiredDocsLabel')}</strong>
                <p className="text-xs bg-slate-50 p-3 rounded-xl border border-gray-100 font-medium">
                  {getSchemeData(selectedScheme).displayDocs}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 mt-2">
                <a
                  href={selectedScheme.application_link || selectedScheme.official_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{selectedScheme.portal_name || tPortal('officialLinkBtn')} ↗</span>
                </a>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedScheme(null)}
                    className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold hover:bg-gray-50 cursor-pointer"
                  >
                    {tPortal('closeBtn')}
                  </button>
                  <button
                    onClick={() => {
                      const sch = selectedScheme;
                      setSelectedScheme(null);
                      handleOpenApplyModal(sch);
                    }}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 flex items-center gap-1 shadow-lg shadow-emerald-600/10 cursor-pointer"
                  >
                    <span>{tPortal('applyAndTrackBtn')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 8. MODAL: Live Tracking & Timeline Modal */}
      {activeTrackingApp && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 shadow-2xl animate-in scale-in duration-200 border border-gray-100">
            
            <div className="flex justify-between items-start border-b border-gray-100 pb-4">
              <div>
                <span className="text-[10px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {tPortal('liveTimelineBtn')}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {activeTrackingApp.schemeName}
                </h3>
                <span className="text-xs font-mono font-bold text-gray-500">
                  {tPortal('refNumberLabel')}: {activeTrackingApp.reference_no}
                </span>
              </div>
              <button 
                onClick={() => setActiveTrackingApp(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-gray-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Timeline Steps */}
            <div className="flex flex-col gap-4">
              {[
                {
                  title: `${tPortal('stages')[1]} (Step 1)`,
                  desc: `Registration complete under Reference ${activeTrackingApp.reference_no}. Farmer KYC mapped with Aadhaar ending in ${activeTrackingApp.aadhaar_last4 || '8921'}.`,
                  date: new Date(activeTrackingApp.createdAt).toLocaleDateString(),
                  completed: true
                },
                {
                  title: `${tPortal('stages')[2]} (Step 2)`,
                  desc: `Land survey ${activeTrackingApp.survey_no || 'TN-412/1B'} (${activeTrackingApp.land_size || '2.5 Acres'}). Possession verified with local Village Administrative Officer (VAO).`,
                  date: 'Verified by Village Officer',
                  completed: (activeTrackingApp.stage || 2) >= 2
                },
                {
                  title: `${tPortal('stages')[3]} (Step 3)`,
                  desc: activeTrackingApp.officer_notes || 'Physical inspection of cultivated land and crop verification by Block Agricultural Officer.',
                  date: 'Current Active Stage',
                  completed: (activeTrackingApp.stage || 2) >= 3
                },
                {
                  title: `${tPortal('stages')[4]} (Step 4)`,
                  desc: 'Direct Benefit Transfer / Credit Limit sanctioned to Aadhaar-linked NPCI bank account.',
                  date: activeTrackingApp.status === 'Approved' ? 'Completed' : 'Pending final approval',
                  completed: activeTrackingApp.status === 'Approved' || (activeTrackingApp.stage || 2) >= 4
                }
              ].map((step, idx) => (
                <div key={idx} className="flex items-start gap-3 relative">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                    step.completed 
                      ? 'bg-emerald-600 text-white shadow-md' 
                      : 'bg-slate-100 text-gray-400 border border-gray-200'
                  }`}>
                    {step.completed ? <Check className="w-4 h-4" /> : idx + 1}
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-slate-900">{step.title}</span>
                    <p className="text-[11px] text-gray-600 leading-relaxed">{step.desc}</p>
                    <span className="text-[10px] font-mono text-emerald-700 font-bold">{step.date}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Office Contact Info */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-gray-200 flex flex-col gap-1.5 text-xs text-slate-700">
              <strong className="font-bold text-slate-900 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-600" />
                Assigned Verification Authority:
              </strong>
              <span>{activeTrackingApp.office_assigned || `${user?.district || 'Palakkad'} Block Krishi Bhavan`}</span>
              <span className="text-[11px] text-gray-500">
                Helpline: 1800-180-1551 (Kisan Call Center / Krishi Bhavan Support)
              </span>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={() => setActiveTrackingApp(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                {tPortal('closeBtn')}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 9. MODAL: Official Acknowledgement Receipt Slip */}
      {activeReceiptApp && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 shadow-2xl animate-in scale-in duration-200 border border-gray-200">
            
            <div className="border-2 border-dashed border-gray-300 p-6 rounded-2xl flex flex-col gap-4 bg-slate-50/50">
              
              {/* Slip Header */}
              <div className="text-center border-b border-gray-200 pb-3 flex flex-col items-center gap-1">
                <div className="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-black text-lg">
                  🏛️
                </div>
                <h4 className="text-sm font-black tracking-wide text-slate-900 uppercase">
                  {tPortal('portalTitle')}
                </h4>
                <p className="text-[10px] text-gray-500 uppercase font-mono tracking-wider">
                  Official Registration & Acknowledgement Receipt
                </p>
              </div>

              {/* Reference */}
              <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-gray-200 text-xs">
                <div>
                  <span className="block text-[9px] uppercase font-bold text-gray-400">{tPortal('refNumberLabel')}</span>
                  <strong className="font-mono text-xs text-emerald-800 font-extrabold">{activeReceiptApp.reference_no}</strong>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] uppercase font-bold text-gray-400">{tPortal('submittedOnLabel')}</span>
                  <span className="font-mono text-xs font-bold text-slate-800">
                    {new Date(activeReceiptApp.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Particulars */}
              <div className="flex flex-col gap-2 text-xs">
                <div className="flex justify-between border-b border-gray-100 py-1">
                  <span className="text-gray-500">Applicant:</span>
                  <strong className="text-slate-900">{activeReceiptApp.applicant_name || user?.fullName || 'Farmer'}</strong>
                </div>
                <div className="flex justify-between border-b border-gray-100 py-1">
                  <span className="text-gray-500">Contact:</span>
                  <strong className="text-slate-900 font-mono">{activeReceiptApp.applicant_phone || user?.phone || '+91 9345838988'}</strong>
                </div>
                <div className="flex justify-between border-b border-gray-100 py-1">
                  <span className="text-gray-500">Scheme:</span>
                  <strong className="text-emerald-900 text-right max-w-[200px]">{activeReceiptApp.schemeName}</strong>
                </div>
                <div className="flex justify-between border-b border-gray-100 py-1">
                  <span className="text-gray-500">Survey & Area:</span>
                  <strong className="text-slate-900">{activeReceiptApp.survey_no || 'TN-412/1B'} ({activeReceiptApp.land_size || '2.5 Acres'})</strong>
                </div>
                <div className="flex justify-between border-b border-gray-100 py-1">
                  <span className="text-gray-500">Aadhaar (e-KYC):</span>
                  <strong className="text-slate-900 font-mono">XXXX-XXXX-{activeReceiptApp.aadhaar_last4 || '8921'} (Verified)</strong>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-gray-500">Status:</span>
                  <strong className="text-emerald-700 font-bold">{activeReceiptApp.status} (Stage {activeReceiptApp.stage || 2}/4)</strong>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-gray-200 pt-3 text-[10px] text-gray-500">
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Digitally Certified Record</span>
                </div>
                <span className="font-mono">AgriSaarthi-Gov-Seal-OK</span>
              </div>
            </div>

            <div className="flex justify-between items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{tPortal('printBtn')}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveReceiptApp(null)}
                className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
              >
                {tPortal('doneBtn')}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* 7. MODAL: Interactive Scheme Eligibility Simulator Modal */}
      {showEligibilityModal && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 shadow-sm shrink-0">
                  <Sliders className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900 leading-tight">
                    {tPortal('simulateModalTitle')}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {tPortal('simulateModalSub')}
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setShowEligibilityModal(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-gray-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleApplySimulation} className="flex flex-col gap-5 text-xs">
              {/* Land Size / Cultivable Acres with Slider */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-slate-800 text-xs">
                    {tPortal('farmSizeSliderLabel')}
                  </label>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-black text-xs font-mono">
                    {simulatingProfile.farmSize} Acres
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="15"
                  step="0.5"
                  value={simulatingProfile.farmSize}
                  onChange={(e) => setSimulatingProfile(prev => ({ ...prev, farmSize: parseFloat(e.target.value) || 1 }))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[10px] text-gray-400 font-bold">
                  <span>0.5 Ac (Marginal)</span>
                  <span className="text-emerald-700 font-extrabold">
                    {simulatingProfile.farmSize <= 2.5 ? '🌱 Marginal Farmer (< 2.5 Ac)' : simulatingProfile.farmSize <= 5.0 ? '🌾 Small Farmer (< 5.0 Ac)' : '🚜 Medium / Large (> 5.0 Ac)'}
                  </span>
                  <span>15 Ac</span>
                </div>
              </div>

              {/* Primary Cultivated Crop */}
              <div className="flex flex-col gap-1.5">
                <label className="font-extrabold text-slate-800 text-xs">
                  {tPortal('primaryCropLabel')}
                </label>
                <select
                  value={simulatingProfile.primaryCrop}
                  onChange={(e) => setSimulatingProfile(prev => ({ ...prev, primaryCrop: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                >
                  {['Banana', 'Paddy', 'Wheat', 'Maize', 'Cotton', 'Sugarcane', 'Coconut', 'Spices', 'Vegetables', 'Pulses', 'Oilseeds', 'Rubber'].map(crop => (
                    <option key={crop} value={crop}>{crop}</option>
                  ))}
                </select>
              </div>

              {/* Farming Practice Method */}
              <div className="flex flex-col gap-1.5">
                <label className="font-extrabold text-slate-800 text-xs">
                  {tPortal('farmingTypeLabel')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'Organic', label: '🌿 Organic' },
                    { id: 'Commercial', label: '🚜 Commercial' },
                    { id: 'Mixed Farming', label: '🔄 Mixed' },
                    { id: 'Natural', label: '🍃 Natural / ZBNF' }
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSimulatingProfile(prev => ({ ...prev, farmingType: item.id }))}
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer text-center ${
                        simulatingProfile.farmingType === item.id
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white text-slate-700 border-gray-200 hover:border-emerald-300 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Irrigation / Water Source */}
              <div className="flex flex-col gap-1.5">
                <label className="font-extrabold text-slate-800 text-xs">
                  {tPortal('waterSourceLabel')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'Borewell', label: '💧 Borewell' },
                    { id: 'Open Well', label: '🏞️ Open Well' },
                    { id: 'Canal / River', label: '🌊 Canal / River' },
                    { id: 'Rainfed', label: '🌧️ Rainfed' },
                    { id: 'Drip / Sprinkler', label: '🚿 Micro-Irrigation' }
                  ].map(w => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setSimulatingProfile(prev => ({ ...prev, waterSource: w.id }))}
                      className={`px-3 py-2 rounded-xl text-xs font-extrabold border transition cursor-pointer text-center ${
                        simulatingProfile.waterSource === w.id
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : 'bg-white text-slate-700 border-gray-200 hover:border-emerald-300 hover:bg-slate-50'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* District & State */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="font-extrabold text-slate-800 text-xs">
                    {tPortal('districtSelectLabel')}
                  </label>
                  <input
                    type="text"
                    value={simulatingProfile.district}
                    onChange={(e) => setSimulatingProfile(prev => ({ ...prev, district: e.target.value }))}
                    placeholder="e.g. Kottayam, Thanjavur..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-extrabold text-slate-800 text-xs">State</label>
                  <select
                    value={simulatingProfile.state}
                    onChange={(e) => setSimulatingProfile(prev => ({ ...prev, state: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-slate-800 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  >
                    {['Kerala', 'Tamil Nadu', 'Karnataka', 'Andhra Pradesh', 'Maharashtra', 'Punjab', 'Uttar Pradesh', 'All India'].map(st => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowEligibilityModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loadingRecommendations}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-600/20 transition cursor-pointer disabled:opacity-50"
                >
                  <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                  <span>{loadingRecommendations ? 'Calculating...' : tPortal('applySimulationBtn')}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* 8. MODAL: Detailed Eligibility Breakdown Modal */}
      {activeReasonScheme && createPortal(
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[99999] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[92vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 shadow-2xl border border-gray-100 animate-in fade-in zoom-in duration-200">
            
            {/* Header */}
            <div className="flex justify-between items-start border-b border-gray-100 pb-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-200">
                    {activeReasonScheme.scheme?.scope || 'Government Scheme'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {activeReasonScheme.scheme?.category}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1 leading-snug">
                  {getSchemeData(activeReasonScheme.scheme).displayName}
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setActiveReasonScheme(null)}
                className="p-1.5 rounded-xl hover:bg-slate-100 text-gray-400 hover:text-slate-600 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Score & Benefit Banner */}
            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-4 sm:p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg shadow-emerald-700/20">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center font-mono font-black text-xl text-white shrink-0">
                  {activeReasonScheme.rec?.matchScore}%
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-200">
                    Eligibility Score
                  </span>
                  <h4 className="text-sm font-black text-white">
                    {activeReasonScheme.rec?.eligibilityStatus}
                  </h4>
                  <p className="text-[11px] text-emerald-100 font-medium">
                    Profile: {farmerProfile?.farmSize || '2.5'} Acres • {farmerProfile?.primaryCrop || 'Banana'} • {farmerProfile?.farmingType || 'Organic'}
                  </p>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-xl px-3 py-2 text-right">
                <span className="text-[9px] uppercase font-bold tracking-wider text-emerald-200 block">
                  Estimated Benefit
                </span>
                <span className="text-xs font-black text-white">
                  {activeReasonScheme.rec?.estimatedBenefit || activeReasonScheme.scheme?.subsidy_amount || 'Government Subsidy'}
                </span>
              </div>
            </div>

            {/* Criteria Checklist */}
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Why You Are Eligible ({activeReasonScheme.rec?.reasons?.length || 0} Criteria Met)</span>
              </h4>
              <div className="flex flex-col gap-2">
                {activeReasonScheme.rec?.reasons?.map((reason, idx) => (
                  <div key={idx} className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3 flex items-start gap-2.5">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-xs font-semibold text-emerald-950 leading-relaxed">{reason}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Official Description & Requirements */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col gap-2.5 text-xs text-slate-700">
              <div className="flex justify-between items-center border-b border-gray-200/60 pb-2">
                <span className="font-extrabold text-slate-900">Required Documents:</span>
                <span className="text-[11px] text-gray-500 font-medium">Digital Aadhaar e-KYC ready</span>
              </div>
              <p className="font-medium text-slate-800 leading-relaxed">
                {getSchemeData(activeReasonScheme.scheme).displayDocs}
              </p>
            </div>

            {/* Footer Application & External Link Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-gray-100">
              <a
                href={activeReasonScheme.scheme?.application_link || activeReasonScheme.scheme?.official_link || 'https://www.myscheme.gov.in/'}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                <span>{activeReasonScheme.scheme?.portal_name || 'Official Portal'} ↗</span>
              </a>

              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setActiveReasonScheme(null)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Close
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const sch = activeReasonScheme.scheme;
                    setActiveReasonScheme(null);
                    handleOpenApplyModal(sch);
                  }}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-md shadow-emerald-700/20 transition cursor-pointer"
                >
                  <span>Apply & Track</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
