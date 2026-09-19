/**
 * PlantKnowledgeBase.js
 * Comprehensive Botanical Pathology, Pest & Nutrient Deficiency Database
 * Supports 6 Languages: English (en), Tamil (ta), Hindi (hi), Telugu (te), Malayalam (ml), Kannada (kn).
 * Covers Organs: Leaves, Flowers, Fruits, Stems, Roots, Whole Plant, Soil, Pests.
 */

export const PLANT_KNOWLEDGE_BASE = [
  // 1. BANANA SIGATOKA
  {
    id: "banana_sigatoka",
    crop: "Banana",
    plantPart: "Leaf",
    issueName: "Sigatoka Leaf Spot (Yellow / Black Sigatoka)",
    category: "Fungal Disease",
    pathogen: "Mycosphaerella musicola / Mycosphaerella fijiensis",
    symptoms: [
      "Small yellowish-green streaks parallel to leaf veins.",
      "Streaks enlarge into oval brown/black spots with sunken greyish centers and yellow halos.",
      "Premature leaf drying leading to stunted bunch growth and poor fruit filling."
    ],
    severity: "High",
    confidence: 94,
    remedySteps: [
      "Cut and destroy heavily infected lower leaves outside the plantation to reduce spore count.",
      "Spray Propiconazole 25 EC @ 1 ml/L or Carbendazim 50 WP @ 1 g/L.",
      "Alternative spray: Copper Oxychloride 50 WP @ 2.5 g/L during active monsoon intervals.",
      "Ensure optimal plant spacing (2.5m x 2.5m) to allow canopy sunlight penetration."
    ],
    organicRemedies: [
      "Foliar spray of Pseudomonas fluorescens (bio-fungicide) @ 20 g/L at 15-day intervals.",
      "Spray 2% Neem oil emulsion mixed with soap water at early streak appearance."
    ],
    preventionSteps: [
      "Maintain effective drainage channels in the field basin to prevent water stagnation.",
      "Avoid overhead sprinkler irrigation; prefer drip irrigation to keep foliage dry."
    ],
    followUpQuestions: [
      "How widespread are the spots across the lower and upper banana canopy?",
      "When did you first notice the yellow halos appearing?"
    ],
    translations: {
      ml: {
        issueName: "വാഴയിലെ ഇലപ്പുള്ളി രോഗം (സിഗാട്ടോക്ക)",
        responseText: "വാഴയിലെ ഇലപ്പുള്ളി രോഗം (സിഗാട്ടോക്ക) കണ്ടെത്തപ്പെട്ടു. ബാധിച്ച ഉണങ്ങിയ ഇലകൾ വെട്ടിമാറ്റി നശിപ്പിക്കുക. 1% ബോർഡോ മിശ്രിതം അല്ലെങ്കിൽ പ്രൊപ്പിക്കൊണസോൾ (1 മില്ലി / ലിറ്റർ) തളിക്കുക. സ്യൂഡോമോണസ് (20 ഗ്രാം / ലിറ്റർ) തളിക്കുന്നത് ജൈവനിയന്ത്രണത്തിന് ഫലപ്രദമാണ്."
      },
      ta: {
        issueName: "வாழை இலைப்புள்ளி நோய் (சிகாடோகா)",
        responseText: "வாழை இலைப்புள்ளி நோய் கண்டறியப்பட்டது. பாதிக்கப்பட்ட இலைகளை வெட்டி எரிக்கவும். புரோபிகோனசோல் (1 மி.லி / லிட்டர்) அல்லது 1% போர்டோ கலவை தெளிக்கவும். சூடோமோனாஸ் (20 கிராம்/லிட்டர்) தெளிப்பது இயற்கை கட்டுப்பாட்டிற்கு உதவும்."
      },
      hi: {
        issueName: "केले का सिगाटोका पत्ती धब्बा रोग",
        responseText: "केले में सिगाटोका पत्ती धब्बा रोग के लक्षण देखे गए हैं। प्रभावित सूखी पत्तियों को काटकर खेत से दूर नष्ट करें। प्रोपिकोनाज़ोल (1 मिली/लीटर) या 1% बोर्डो मिश्रण का छिड़काव करें। स्यूडोमोनास (20 ग्राम/लीटर) का छिड़काव जैविक नियंत्रण के लिए उत्तम है।"
      },
      te: {
        issueName: "అరటి సిగటోకా ఆకు మచ్చ తెగులు",
        responseText: "అరటి సిగటోకా ఆకు మచ్చ తెగులు గుర్తించబడింది. తెగులు సోకిన ఆకులను కత్తిరించి నాశనం చేయండి. ప్రొపికోనజోల్ (1 మి.లీ / లీటర్) లేదా 1% బోర్డో మిశ్రమాన్ని పిచికారీ చేయండి. సూడోమోనాస్ (20 గ్రా/లీ) పిచికారీ చేయడం వల్ల జీవ నియంత్రణ లభిస్తుంది."
      },
      kn: {
        issueName: "ಬಾಳೆ ಎಲೆ ಚುಕ್ಕೆ ರೋಗ (ಸಿಗಾಟೋಕಾ)",
        responseText: "ಬಾಳೆ ಎಲೆ ಚುಕ್ಕೆ ರೋಗ ಪತ್ತೆಯಾಗಿದೆ. ರೋಗಪೀಡಿತ ಎಲೆಗಳನ್ನು ಕತ್ತರಿಸಿ ನಾಶಪಡಿಸಿ. ಪ್ರೊಪಿಕೊನಾಜೋಲ್ (1 ಮಿ.ಲೀ / ಲೀಟರ್) ಅಥವಾ 1% ಬೋರ್ಡೋ ದ್ರಾವಣವನ್ನು ಸಿಂಪಡಿಸಿ. ಸ್ಯೂಡೋಮೊನಾಸ್ (20 ಗ್ರಾಂ / ಲೀಟರ್) ಸಿಂಪಡಿಸುವುದು ಜೈವಿಕ ನಿಯಂತ್ರಣಕ್ಕೆ ಸಹಕಾರಿ."
      }
    }
  },

  // 1B. COCONUT BUD ROT
  {
    id: "coconut_bud_rot",
    crop: "Coconut",
    plantPart: "Leaf",
    issueName: "Coconut Bud Rot (Phytophthora palmivora)",
    category: "Fungal Disease",
    pathogen: "Phytophthora palmivora",
    symptoms: [
      "Yellowing and withering of the central spear / spindle leaf.",
      "Soft rot of tender crown tissues with foul decay odor.",
      "Spindle leaf bends over, dries up, and falls off."
    ],
    severity: "Critical",
    confidence: 93,
    remedySteps: [
      "In early stages, clean the rotting crown tissue thoroughly and apply 1% Bordeaux paste or Copper Oxychloride paste.",
      "Spray 1% Bordeaux mixture on the crown and surrounding palms before monsoon season.",
      "If palm is completely dead, cut down and burn the crown outside the plantation."
    ],
    organicRemedies: [
      "Place Mancozeb sachets or Trichoderma harzianum @ 50 g in crown axils."
    ],
    preventionSteps: [
      "Place salt and sand mixture in leaf axils to deter pests and fungal spores."
    ],
    followUpQuestions: [
      "Has the central spindle leaf completely wilted or detached?",
      "Is there a foul rotting smell from the crown?"
    ],
    translations: {
      ml: {
        issueName: "തെങ്ങിലെ കൂമ്പുചീയൽ രോഗം",
        responseText: "തെങ്ങിൽ കൂമ്പുചീയൽ രോഗലക്ഷണങ്ങൾ കാണുന്നു. അഴുകിയ ഭാഗങ്ങൾ ചെത്തിമാറ്റി ബോർഡോ കുഴമ്പ് പുരട്ടുക. സമീപമുള്ള തെങ്ങുകളിൽ 1% ബോർഡോ മിശ്രിതം തളിക്കുക."
      },
      ta: {
        issueName: "தென்னை குருத்து அழுகல் நோய்",
        responseText: "தென்னையில் குருத்து அழுகல் நோய் கண்டறியப்பட்டது. அழுகிய பாகங்களை நீக்கி போர்டோ பசை தடவவும். 1% போர்டோ கலவை தெளிக்கவும்."
      },
      hi: {
        issueName: "नारियल का कली सड़न रोग (बड रॉट)",
        responseText: "नारियल में बड रॉट (कली सड़न) के लक्षण देखे गए हैं। सड़े हुए हिस्से को साफ करके 1% बोर्डो पेस्ट लगाएं और आसपास के पेड़ों पर बोर्डो मिश्रण का छिड़काव करें।"
      },
      te: {
        issueName: "కొబ్బరి మొవ్వు కుళ్ళు తెగులు",
        responseText: "కొబ్బరిలో మొవ్వు కుళ్ళు తెగులు గుర్తించబడింది. కుళ్ళిన భాగాన్ని శుభ్రం చేసి బోర్డో పేస్ట్ పూయండి."
      },
      kn: {
        issueName: "ತೆಂಗಿನ ಸುಳಿ ಕೊಳೆ ರೋಗ",
        responseText: "ತೆಂಗಿನ ಸುಳಿ ಕೊಳೆ ರೋಗ ನಿರ್ವಹಣೆಗೆ ಕೊಳೆತ ಭಾಗವನ್ನು ಸ್ವಚ್ಛಗೊಳಿಸಿ ಬೋರ್ಡೋ ಪೇಸ್ಟ್ ಹಚ್ಚಿ."
      }
    }
  },

  // 2. TOMATO EARLY BLIGHT & LEAF SPOT
  {
    id: "tomato_early_blight",
    crop: "Tomato",
    plantPart: "Leaf",
    issueName: "Tomato Early Blight (Alternaria Solani)",
    category: "Fungal Disease",
    pathogen: "Alternaria solani",
    symptoms: [
      "Concentric circular brown target-board spots on older lower leaves.",
      "Yellow chlorotic halos surrounding lesions.",
      "Stem lesions and dark sunken spots near the fruit calyx."
    ],
    severity: "High",
    confidence: 93,
    remedySteps: [
      "Remove and discard severely spotted lower leaves touching the soil.",
      "Spray Mancozeb 75 WP @ 2 g/L or Azoxystrobin 23 SC @ 1 ml/L.",
      "Apply protective Copper Oxychloride @ 2.5 g/L.",
      "Stake tomato vines to keep foliage off wet ground."
    ],
    organicRemedies: [
      "Foliar spray of Trichoderma viride @ 10 g/L or 1% Bordeaux mixture.",
      "Mulch soil around the base with dry straw to prevent soil-splash pathogen transmission."
    ],
    preventionSteps: [
      "Avoid overhead irrigation; water directly into the root zone.",
      "Rotate crops with non-solanaceous plants like beans or maize."
    ],
    followUpQuestions: [
      "Are concentric target-like rings visible inside the brown spots?",
      "Are the fruits also showing dark sunken rot near the stem?"
    ],
    translations: {
      ml: {
        issueName: "തക്കാളിയിലെ നേരിയ ബ്ലൈറ്റ് (ഇലക്കരിപ്പൻ)",
        responseText: "തക്കാളിയിലെ നേരിയ ബ്ലൈറ്റ് (Early Blight) രോഗലക്ഷണങ്ങൾ കാണുന്നു. അടിയിലെ ബാധിച്ച ഇലകൾ നശിപ്പിക്കുക. മാങ്കോസെബ് (2 ഗ്രാം/ലിറ്റർ) അല്ലെങ്കിൽ കോപ്പർ ഓക്സിക്ലോറൈഡ് തളിക്കുക. ട്രൈക്കോഡെർമ പ്രയോഗം ജൈവരീതിയിൽ ഫലപ്രദമാണ്."
      },
      ta: {
        issueName: "தக்காளி ஆரம்பகால கருகல் நோய் (Early Blight)",
        responseText: "தக்காளியில் ஆரம்பகால இலை கருகல் நோய் கண்டறியப்பட்டுள்ளது. அடிப்பகுதி பாதிக்கப்பட்ட இலைகளை அகற்றவும். மேன்கோசெப் (2 கிராம்/லிட்டர்) தெளிக்கவும். செடிகளை முட்டுக் கொடுத்து நேராக நிறுத்தவும்."
      },
      hi: {
        issueName: "टमाटर का अगेती झुलसा रोग (Early Blight)",
        responseText: "टमाटर में अगेती झुलसा रोग (अर्ली ब्लाइट) के लक्षण दिखाई दे रहे हैं। निचली संक्रमित पत्तियों को हटा दें। मैंकोजेब (2 ग्राम/लीटर) या कॉपर ऑक्सीक्लोराइड का छिड़काव करें। पौधों को सहारा देकर जमीन से ऊपर रखें।"
      },
      te: {
        issueName: "టమాట ముందస్తు ఎండు తెగులు (Early Blight)",
        responseText: "టమాట ముందస్తు ఎండు తెగులు గుర్తించబడింది. తెగులు సోకిన కింది ఆకులను తొలగించండి. మాంకోజెబ్ (2 గ్రా/లీ) లేదా కాపర్ ఆక్సిక్లోరైడ్ పిచికారీ చేయండి."
      },
      kn: {
        issueName: "ಟೊಮೆಟೊ ಮುಂಚಿನ ಅಂಗಮಾರಿ ರೋಗ (Early Blight)",
        responseText: "ಟೊಮೆಟೊ ಮುಂಚಿನ ಅಂಗಮಾರಿ ರೋಗ ಪತ್ತೆಯಾಗಿದೆ. ಕೆಳಗಿನ ರೋಗಪೀಡಿತ ಎಲೆಗಳನ್ನು ತೆಗೆದುಹಾಕಿ. ಮ್ಯಾಂಕೋಜೆಬ್ (2 ಗ್ರಾಂ/ಲೀಟರ್) ಸಿಂಪಡಿಸಿ."
      }
    }
  },

  // 3. TOMATO BLOSSOM END ROT (CALCIUM DEFICIENCY)
  {
    id: "tomato_blossom_end_rot",
    crop: "Tomato",
    plantPart: "Fruit",
    issueName: "Blossom End Rot (Calcium Deficiency / Moisture Stress)",
    category: "Nutrient Deficiency",
    pathogen: "Calcium deficiency aggravated by fluctuating soil moisture",
    symptoms: [
      "Water-soaked spot at the blossom end of green or ripening tomato fruit.",
      "Spot enlarges, darkens, and becomes sunken, leathery, and black.",
      "Fruit ripens prematurely with dry flattened bottom."
    ],
    severity: "Medium",
    confidence: 91,
    remedySteps: [
      "Apply Calcium Nitrate foliar spray @ 5 g/L during active fruit development.",
      "Maintain consistent soil moisture; avoid cycles of severe drought followed by over-irrigation.",
      "Apply agricultural lime or gypsum to root zones if soil testing shows low calcium."
    ],
    organicRemedies: [
      "Apply eggshell tea or bone meal into the soil and mulch heavily to regulate root moisture."
    ],
    preventionSteps: [
      "Avoid excessive nitrogen fertilizer which causes rapid vegetative growth outstripping calcium uptake."
    ],
    followUpQuestions: [
      "Is the dark sunken spot located specifically at the bottom tip of the fruit?",
      "Has there been irregular watering or sudden dry spells recently?"
    ],
    translations: {
      ml: {
        issueName: "തക്കാളിയിലെ പൂവഗ്ര ചീയൽ (കാൽസ്യം കുറവ്)",
        responseText: "തക്കാളി കായകളുടെ അടിഭാഗത്ത് കറുത്ത പാടുകൾ ഉണ്ടാകുന്നത് കാൽസ്യത്തിന്റെ കുറവും ക്രമരഹിതമായ നനയും മൂലമാണ്. കാൽസ്യം നൈട്രേറ്റ് (5 ഗ്രാം/ലിറ്റർ) തളിക്കുക. മണ്ണിൽ ഈർപ്പം നിലനിർത്തുക."
      },
      ta: {
        issueName: "தக்காளி பூ முனை அழுகல் (கால்சியம் குறைபாடு)",
        responseText: "தக்காளி பழத்தின் அடிப்பகுதி கறுப்பாக மாறுவது கால்சியம் குறைபாட்டால் ஏற்படுகிறது. கால்சியம் நைட்ரேட் (5 கிராம்/லிட்டர்) தெளிக்கவும். சீரான நீர் பாசனம் செய்யவும்."
      },
      hi: {
        issueName: "टमाटर का पुष्प-सिरा सड़न (कैल्शियम की कमी)",
        responseText: "टमाटर के फल के निचले हिस्से में काला धब्बा कैल्शियम की कमी और अनियमित सिंचाई के कारण होता है। कैल्शियम नाइट्रेट (5 ग्राम/लीटर) का छिड़काव करें और मिट्टी में नमी का संतुलन बनाए रखें।"
      },
      te: {
        issueName: "టమాట పూత కొన కుళ్ళు (క్యాల్షియం లోపం)",
        responseText: "టమాట కాయల అడుగు భాగం నల్లబడటం క్యాల్షియం లోపం వల్ల జరుగుతుంది. క్యాల్షియం నైట్రేట్ (5 గ్రా/లీ) పిచికారీ చేయండి."
      },
      kn: {
        issueName: "ಟೊಮೆಟೊ ಹೂವಿನ ತುದಿಯ ಕೊಳೆತ (ಕ್ಯಾಲ್ಸಿಯಂ ಕೊರತೆ)",
        responseText: "ಟೊಮೆಟೊ ಹಣ್ಣಿನ ತಳಭಾಗ ಕಪ್ಪಾಗುವುದು ಕ್ಯಾಲ್ಸಿಯಂ ಕೊರತೆಯಿಂದ ಉಂಟಾಗುತ್ತದೆ. ಕ್ಯಾಲ್ಸಿಯಂ ನೈಟ್ರೇಟ್ (5 ಗ್ರಾಂ/ಲೀಟರ್) ಸಿಂಪಡಿಸಿ."
      }
    }
  },

  // 4. CHILLI LEAF CURL VIRUS & THRIPS
  {
    id: "chilli_leaf_curl",
    crop: "Chilli",
    plantPart: "Leaf",
    issueName: "Chilli Leaf Curl Virus & Thrips Infestation",
    category: "Viral Disease / Pest Vector",
    pathogen: "Begomovirus transmitted by Whiteflies (Bemisia tabaci) and Thrips",
    symptoms: [
      "Upward curling of leaves (Thrips) or downward boat-shaped puckering (Mites).",
      "Stunted bushy growth with shortened internodes.",
      "Flower drop and small deformed wrinkled chilli pods."
    ],
    severity: "High",
    confidence: 92,
    remedySteps: [
      "Eradicate sap-sucking vector insects (whiteflies & thrips).",
      "Spray Imidacloprid 17.8 SL @ 0.5 ml/L or Thiamethoxam 25 WG @ 0.3 g/L.",
      "For mites: Spray Spiromesifen 22.9 SC @ 1 ml/L or Wettable Sulphur @ 3 g/L.",
      "Uproot and burn virus-stunted plants to prevent spread across the field."
    ],
    organicRemedies: [
      "Install yellow and blue sticky traps @ 15 per acre to trap whiteflies and thrips.",
      "Foliar spray of 5% Neem Seed Kernel Extract (NSKE) or Verticillium lecanii @ 5 g/L."
    ],
    preventionSteps: [
      "Grow border crops like maize, sorghum, or marigold to act as vector barrier."
    ],
    followUpQuestions: [
      "Are the leaves curling upwards like a cup or downwards?",
      "Do you see tiny yellow/black moving insects under the young leaves?"
    ],
    translations: {
      ml: {
        issueName: "മുളകിലെ ഇലച്ചുരുൾ രോഗവും ഇലപ്പേനും",
        responseText: "മുളകിലെ ഇലച്ചുരുൾ വെള്ളീച്ചകളും ഇലപ്പേനുകളും മൂലമുണ്ടാകുന്നതാണ്. മഞ്ഞക്കെണികൾ സ്ഥാപിക്കുക. വേപ്പെണ്ണ എമൽഷൻ അല്ലെങ്കിൽ ഇമിഡാക്ലോപ്രിഡ് (0.5 മില്ലി/ലിറ്റർ) തളിക്കുക. ബാധിച്ച ചെടികൾ നശിപ്പിക്കുക."
      },
      ta: {
        issueName: "மிளகாய் இலை சுருட்டு நோய் & இலைப்பேன்",
        responseText: "மிளகாய் இலை சுருட்டு வெள்ளையீக்கள் மற்றும் இலைப்பேன் மூலம் பரவுகிறது. மஞ்சள் நிற ஒட்டும் பொறிகளை அமைக்கவும். வேப்ப எண்ணெய் கரைசல் அல்லது இமிடாக்குளோபிரிட் (0.5 மி.லி/லிட்டர்) தெளிக்கவும்."
      },
      hi: {
        issueName: "मिर्च का पर्ण कुंचन रोग (लीफ कर्ल) एवं थ्रिप्स",
        responseText: "मिर्च में पत्ती मुड़ने की समस्या सफेद मक्खी और थ्रिप्स कीटों के कारण होती है। खेत में पीले चिपचिपे ट्रैप लगाएं। नीम का तेल या इमिडाक्लोप्रिड (0.5 मिली/लीटर) का छिड़काव करें। गंभीर रूप से ग्रसित पौधों को उखाड़कर नष्ट करें।"
      },
      te: {
        issueName: "మిరప ఆకు ముడత తెగులు & తామర పురుగులు",
        responseText: "మిరపలో ఆకు ముడత తెల్లదోమలు మరియు తామర పురుగుల ద్వారా వ్యాపిస్తుంది. పసుపు రంగు జిగురు బోర్డులు ఏర్పాటు చేయండి. ఇమిడాక్లోప్రిడ్ (0.5 మి.లీ/లీ) పిచికారీ చేయండి."
      },
      kn: {
        issueName: "ಮೆಣಸಿನಕಾಯಿ ಎಲೆ ಮುದುರು ರೋಗ ಮತ್ತು ಥ್ರಿಪ್ಸ್",
        responseText: "ಮೆಣಸಿನಕಾಯಿ ಎಲೆ ಮುದುರುವಿಕೆ ಬಿಳಿ ನೊಣ ಮತ್ತು ನುಸಿಗಳಿಂದ ಉಂಟಾಗುತ್ತದೆ. ಹಳದಿ ಜಿಗುಟು ಬಲೆಗಳನ್ನು ಇರಿಸಿ. ಬೇವಿನ ಎಣ್ಣೆ ಅಥವಾ ಇಮಿಡಾಕ್ಲೋಪ್ರಿಡ್ (0.5 ಮಿ.ಲೀ/ಲೀಟರ್) ಸಿಂಪಡಿಸಿ."
      }
    }
  },

  // 5. PADDY RICE BLAST & STEM BORER
  {
    id: "paddy_blast",
    crop: "Paddy",
    plantPart: "Leaf",
    issueName: "Paddy Blast Disease (Leaf / Neck Blast)",
    category: "Fungal Disease",
    pathogen: "Magnaporthe oryzae (Pyricularia oryzae)",
    symptoms: [
      "Spindle-shaped / diamond-shaped lesions with ash-grey centers and dark brown margins.",
      "Lesions coalesce, causing leaf drying and burnt appearance (Blast).",
      "Neck rot causing broken hanging panicles and empty chaffy grains."
    ],
    severity: "Critical",
    confidence: 95,
    remedySteps: [
      "Spray Tricyclazole 75 WP @ 0.6 g/L or Isoprothiolane 40 EC @ 1.5 ml/L.",
      "Alternative spray: Kasugamycin 3 SL @ 2.5 ml/L.",
      "Avoid excessive top-dressing with nitrogen fertilizer (Urea)."
    ],
    organicRemedies: [
      "Foliar spray of Pseudomonas fluorescens @ 20 g/L or 10% cow urine extract."
    ],
    preventionSteps: [
      "Treat seeds with Pseudomonas fluorescens @ 10 g/kg seed before sowing.",
      "Maintain 5 cm water level in the field during panicle initiation."
    ],
    followUpQuestions: [
      "Are spindle-shaped diamond lesions visible on the leaf blades?",
      "Has excessive urea fertilizer been applied recently?"
    ],
    translations: {
      ml: {
        issueName: "നെല്ലിലെ കുലവാട്ടം / പോളരോഗം (ബ്ലാസ്റ്റ്)",
        responseText: "നെല്ലിലെ ബ്ലാസ്റ്റ് രോഗലക്ഷണങ്ങൾ കാണുന്നു. ട്രൈസൈക്ലാസോൾ (0.6 ഗ്രാം/ലിറ്റർ) അല്ലെങ്കിൽ കാസുഗാമിസിൻ തളിക്കുക. യൂറിയയുടെ അമിത ഉപയോഗം ഒഴിവാക്കുക. സ്യൂഡോമോണസ് തളിക്കുക."
      },
      ta: {
        issueName: "நெல் குலை நோய் (Blast)",
        responseText: "நெல்லில் குலை நோய் (Blast) கண்டறியப்பட்டுள்ளது. ட்ரைசைக்ளசோல் (0.6 கிராம்/லிட்டர்) தெளிக்கவும். அதிகப்படியான யூரியா இடுவதைத் தவிர்க்கவும். சூடோமோனாஸ் தெளிக்கவும்."
      },
      hi: {
        issueName: "धान का झोंका रोग (ब्लास्ट)",
        responseText: "धान में झोंका (ब्लास्ट) रोग के लक्षण दिखाई दे रहे हैं। ट्राइसाइक्लाजोल (0.6 ग्राम/लीटर) या कासुगामाइसिन का छिड़काव करें। यूरिया का अत्यधिक उपयोग न करें।"
      },
      te: {
        issueName: "వరి అగ్గి తెగులు (బ్లాస్ట్)",
        responseText: "వరిలో అగ్గి తెగులు (బ్లాస్ట్) గుర్తించబడింది. ట్రైసైక్లాజోల్ (0.6 గ్రా/లీ) పిచికారీ చేయండి. యూరియా వాడకాన్ని తగ్గించండి."
      },
      kn: {
        issueName: "ಭತ್ತದ ಬೆಂಕಿ ರೋಗ (ಬ್ಲಾಸ್ಟ್)",
        responseText: "ಭತ್ತದ ಬೆಂಕಿ ರೋಗ ಪತ್ತೆಯಾಗಿದೆ. ಟ್ರೈಸೈಕ್ಲಾಜೋಲ್ (0.6 ಗ್ರಾಂ/ಲೀಟರ್) ಸಿಂಪಡಿಸಿ. ಯೂರಿಯಾ ಗೊಬ್ಬರದ ಅತಿಯಾದ ಬಳಕೆಯನ್ನು ತಪ್ಪಿಸಿ."
      }
    }
  },

  // 6. APHIDS & SAP SUCKING PESTS
  {
    id: "pest_aphids",
    crop: "General / Multi-crop",
    plantPart: "Pest",
    issueName: "Aphids / Whitefly Infestation",
    category: "Insect Pest",
    pathogen: "Aphis gossypii / Bemisia tabaci",
    symptoms: [
      "Clusters of tiny pear-shaped soft-bodied green, yellow, or black insects under young shoots.",
      "Sticky shiny honeydew secretion on leaves followed by black sooty mold growth.",
      "Leaf stunting, curling, and yellow chlorotic speckling."
    ],
    severity: "Medium",
    confidence: 92,
    remedySteps: [
      "Wash off heavy colonies using strong targeted water spray on lower leaf surfaces.",
      "Spray Insecticidal soap solution or Neem oil 3000 ppm @ 5 ml/L.",
      "For severe colonies: Spray Acetamiprid 20 SP @ 0.5 g/L or Dimethoate 30 EC @ 1.5 ml/L."
    ],
    organicRemedies: [
      "Release natural predators like Ladybird beetles and Chrysoperla (Green lacewing) larvae.",
      "Foliar spray of Lecanicillium lecanii @ 5 g/L."
    ],
    preventionSteps: [
      "Install yellow sticky cards near crop canopies to monitor early pest arrival."
    ],
    followUpQuestions: [
      "Are you seeing sticky honeydew or black powdery coating on the leaves?",
      "Are ants actively crawling along the stems?"
    ],
    translations: {
      ml: {
        issueName: "ഇലപ്പേനുകളും മുഞ്ഞയും (കീടബാധ)",
        responseText: "ചെടികളിൽ മുഞ്ഞ / ഇലപ്പേൻ കീടബാധ കാണുന്നു. വേപ്പെണ്ണ വെളുത്തുള്ളി മിശ്രിതം അല്ലെങ്കിൽ അസറ്റാമിപ്രിഡ് (0.5 ഗ്രാം/ലിറ്റർ) തളിക്കുക. മഞ്ഞക്കെണികൾ സ്ഥാപിക്കുക."
      },
      ta: {
        issueName: "அசுவினி மற்றும் மாவுப்பூச்சி தாக்குதல்",
        responseText: "பயிரில் அசுவினி/வெள்ளையீ பூச்சி தாக்குதல் உள்ளது. வேப்ப எண்ணெய் கரைசல் அல்லது அசிடமிபிரிட் (0.5 கிராம்/லிட்டர்) தெளிக்கவும். மஞ்சள் ஒட்டும் பொறிகளைப் பயன்படுத்தவும்."
      },
      hi: {
        issueName: "माहू (एफिड्स) एवं सफेद मक्खी का प्रकोप",
        responseText: "पौधों पर माहू (एफिड्स) एवं सफेद मक्खी के कीट दिखाई दे रहे हैं। नीम का तेल (5 मिली/लीटर) या एसीटामिप्रिड (0.5 ग्राम/लीटर) का छिड़काव करें। पीले चिपचिपे ट्रैप लगाएं।"
      },
      te: {
        issueName: "పేనుబంక మరియు తెల్లదోమల దాడి",
        responseText: "మొక్కలపై పేనుబంక లేదా తెల్లదోమల ఉధృతి కనిపిస్తోంది. వేప నూనె లేదా ఎసిటామిప్రిడ్ (0.5 గ్రా/లీ) పిచికారీ చేయండి."
      },
      kn: {
        issueName: "ಹೇನು ಮತ್ತು ಬಿಳಿ ನೊಣಗಳ ಬಾಧೆ",
        responseText: "ಗಿಡಗಳ ಮೇಲೆ ಹೇನು ಮತ್ತು ಬಿಳಿ ನೊಣಗಳ ಬಾಧೆ ಕಂಡುಬಂದಿದೆ. ಬೇವಿನ ಎಣ್ಣೆ ಅಥವಾ ಅಸಿಟಾಮಿಪ್ರಿಡ್ (0.5 ಗ್ರಾಂ/ಲೀಟರ್) ಸಿಂಪಡಿಸಿ."
      }
    }
  },

  // 7. NUTRIENT DEFICIENCIES (NITROGEN, POTASSIUM, IRON)
  {
    id: "nutrient_deficiency_general",
    crop: "General / Multi-crop",
    plantPart: "Leaf",
    issueName: "Nutrient Deficiency (Nitrogen, Potassium or Iron Chlorosis)",
    category: "Nutrient Deficiency",
    pathogen: "Soil nutrient depletion / pH imbalance",
    symptoms: [
      "Nitrogen: Uniform light green to yellow coloring across older lower leaves.",
      "Potassium: Scorching and yellow/brown browning along outer leaf margins.",
      "Iron: Bright yellowing between veins of youngest tender top leaves with veins staying green."
    ],
    severity: "Medium",
    confidence: 88,
    remedySteps: [
      "Apply balanced 19:19:19 (NPK) foliar spray @ 5 g per liter of water.",
      "For Iron deficiency: Spray Ferrous Sulphate (FeSO4) @ 2.5 g/L mixed with 0.5 g Citric Acid.",
      "Top-dress with well-decomposed organic manure or vermicompost."
    ],
    organicRemedies: [
      "Apply 3% Panchagavya, Jeevamrutha, or seaweed extract to enhance micronutrient absorption."
    ],
    preventionSteps: [
      "Test soil pH; apply lime for acidic soils (<6.0) or gypsum for alkaline soils (>7.5)."
    ],
    followUpQuestions: [
      "Are the yellow symptoms appearing on the oldest lower leaves or the newest top leaves?",
      "When was organic manure or fertilizer last applied to this field?"
    ],
    translations: {
      ml: {
        issueName: "പോഷകക്കുറവ് (നൈട്രജൻ / പൊട്ടാഷ് / ഇരുമ്പ് അപര്യാപ്തത)",
        responseText: "ഇലകളിലെ മഞ്ഞപ്പ് പോഷകക്കുറവ് മൂലമാകാം. 19:19:19 വളം (5 ഗ്രാം/ലിറ്റർ) ഇലകളിൽ തളിക്കുക. തടത്തിൽ ആവശ്യത്തിന് ജൈവവളവും ചേർക്കുക. മണ്ണിന്റെ പി.എച്ച് പരിശോധിക്കുക."
      },
      ta: {
        issueName: "ஊட்டச்சத்து குறைபாடு (தழை / சாம்பல் / இரும்புச்சத்து)",
        responseText: "இலைகள் மஞ்சள் நிறமாவது ஊட்டச்சத்து குறைபாட்டால் இருக்கலாம். 19:19:19 உரத்தை (5 கிராம்/லிட்டர்) இலைகளில் தெளிக்கவும். அடியுரமாக மக்கிய இயற்கை எரு இடவும்."
      },
      hi: {
        issueName: "पोषक तत्वों की कमी (नाइट्रोजन / पोटाश / आयरन की कमी)",
        responseText: "पत्तियों का पीलापन पोषक तत्वों की कमी का संकेत हो सकता है। 19:19:19 (एनपीके) घुलनशील खाद (5 ग्राम/लीटर) का छिड़काव करें। खेत में अच्छी सड़ी गोबर की खाद डालें।"
      },
      te: {
        issueName: "పోషక లోపం (నత్రజని / పొటాష్ / ఇనుము లోపం)",
        responseText: "ఆకులు పసుపు రంగులోకి మారడం పోషక లోపం వల్ల కావచ్చు. 19:19:19 ఎరువును (5 గ్రా/లీ) పిచికారీ చేయండి. సేంద్రియ ఎరువులను వాడండి."
      },
      kn: {
        issueName: "ಪೋಷಕಾಂಶಗಳ ಕೊರತೆ (ಸಾರಜನಕ / ಪೊಟ್ಯಾಷ್ / ಕಬ್ಬಿಣಾಂಶ ಕೊರತೆ)",
        responseText: "ಎಲೆಗಳ ಹಳದಿ ಬಣ್ಣ ಪೋಷಕಾಂಶಗಳ ಕೊರತೆಯಿಂದಾಗಿರಬಹುದು. 19:19:19 ಗೊಬ್ಬರವನ್ನು (5 ಗ್ರಾಂ/ಲೀಟರ್) ಸಿಂಪಡಿಸಿ. ಸಾಕಷ್ಟು ಕಾಂಪೋಸ್ಟ್ ಗೊಬ್ಬರ ಒದಗಿಸಿ."
      }
    }
  },

  // 8. HEALTHY PLANT CONDITION
  {
    id: "healthy_plant_status",
    crop: "General",
    plantPart: "Whole Plant",
    issueName: "Healthy Plant Condition",
    category: "Healthy Condition",
    pathogen: "None",
    symptoms: [
      "Vibrant green leaf pigmentation with uniform foliage health.",
      "No visible fungal spots, bacterial lesions, insect bites, or nutrient deficiency chlorosis.",
      "Normal vegetative growth and healthy shoots."
    ],
    severity: "None",
    confidence: 98,
    remedySteps: [
      "Continue regular scheduled watering maintaining optimum soil moisture.",
      "Apply seasonal organic compost or balanced maintenance fertilizer.",
      "Keep weed-free tree basins and monitor periodically for seasonal pests."
    ],
    organicRemedies: [
      "Periodic prophylactic spray of Jeevamrutha or 3% Panchagavya to boost immunity."
    ],
    preventionSteps: [
      "Maintain clean agricultural practices, crop sanitation, and proper field drainage."
    ],
    followUpQuestions: [
      "Are all parts of the plant growing uniformly healthy?"
    ],
    translations: {
      ml: {
        issueName: "ആരോഗ്യമുള്ള സസ്യം",
        responseText: "ചെടി ആരോഗ്യകരമായി വളരുന്നതായി കാണുന്നു. രോഗങ്ങളോ കീടബാധയോ കണ്ടെത്തിയിട്ടില്ല. പതിവ് നനയും കൃത്യസമയത്തുള്ള ജൈവവളപ്രയോഗവും തുടരുക."
      },
      ta: {
        issueName: "ஆரோக்கியமான பயிர்",
        responseText: "பயிர் நல்ல ஆரோக்கியத்துடன் காணப்படுகிறது. எந்த நோயோ பூச்சி தாக்குதலோ இல்லை. வழக்கமான நீர் பாசனம் மற்றும் இயற்கை உரமிடுதலைத் தொடரவும்."
      },
      hi: {
        issueName: "स्वस्थ पौधा",
        responseText: "पौधा पूरी तरह स्वस्थ और हरा-भरा दिखाई दे रहा है। कोई बीमारी या कीट नहीं पाया गया है। नियमित सिंचाई एवं संतुलित जैविक खाद का उपयोग जारी रखें।"
      },
      te: {
        issueName: "ఆరోగ్యకరమైన మొక్క",
        responseText: "మొక్క ఆరోగ్యంగా కనిపిస్తోంది. ఎలాంటి తెగుళ్ళు లేదా పురుగుల దాడి లేదు. క్రమం తప్పకుండా నీరు మరియు సేంద్రియ ఎరువులను అందించండి."
      },
      kn: {
        issueName: "ಆರೋಗ್ಯಕರ ಸಸ್ಯ",
        responseText: "ಸಸ್ಯವು ಉತ್ತಮ ಆರೋಗ್ಯದಲ್ಲಿದೆ. ಯಾವುದೇ ರೋಗ ಅಥವಾ ಕೀಟಬಾಧೆ ಕಂಡುಬಂದಿಲ್ಲ. ನಿಯಮಿತ ನೀರಾವರಿ ಮತ್ತು ಸಾವಯವ ಗೊಬ್ಬರ ಬಳಕೆಯನ್ನು ಮುಂದುವರಿಸಿ."
      }
    }
  }
];

export default PLANT_KNOWLEDGE_BASE;
