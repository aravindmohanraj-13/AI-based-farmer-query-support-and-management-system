/**
 * LanguageService.js
 * Multi-Language Detection, Transliteration (Manglish, Tanglish, Tenglish, Kanglish, Hinglish),
 * and Agricultural Spell-Correction Layer.
 * Supports: Malayalam (ml), Tamil (ta), Hindi (hi), Telugu (te), Kannada (kn), English (en).
 */

class LanguageService {
  constructor() {
    // Unicode ranges for Indic scripts
    this.unicodeRanges = {
      ml: /[\u0D00-\u0D7F]/, // Malayalam
      ta: /[\u0B80-\u0BFF]/, // Tamil
      hi: /[\u0900-\u097F]/, // Hindi (Devanagari)
      te: /[\u0C00-\u0C7F]/, // Telugu
      kn: /[\u0C80-\u0CFF]/  // Kannada
    };

    // Phonetic & Transliteration Agricultural Keyword Dictionaries
    this.transliterationDict = {
      ml: {
        "thengu": { en: "coconut", native: "തെങ്ങ്" },
        "theenga": { en: "coconut", native: "തേങ്ങ" },
        "thenga": { en: "coconut", native: "തേങ്ങ" },
        "keram": { en: "coconut", native: "കേരം" },
        "vazha": { en: "banana", native: "വാഴ" },
        "vaazha": { en: "banana", native: "വാഴ" },
        "nendran": { en: "nendran banana", native: "നേന്ത്രൻ" },
        "nellu": { en: "paddy", native: "നെല്ല്" },
        "nel": { en: "paddy", native: "നെല്ല്" },
        "ari": { en: "rice", native: "അരി" },
        "mulaku": { en: "chilli", native: "മുളക്" },
        "mulagu": { en: "chilli", native: "മുളക്" },
        "thakkali": { en: "tomato", native: "തക്കാളി" },
        "kurumulaku": { en: "black pepper", native: "കുരുമുളക്" },
        "elam": { en: "cardamom", native: "ഏലം" },
        "rubber": { en: "rubber", native: "റബ്ബർ" },
        "inji": { en: "ginger", native: "ഇഞ്ചി" },
        "manjal": { en: "turmeric", native: "മഞ്ഞൾ" },
        "adakka": { en: "arecanut", native: "അടയ്ക്ക" },
        "kavungu": { en: "arecanut tree", native: "കവുങ്ങ്" },
        "maracheeni": { en: "tapioca", native: "മരച്ചീനി" },
        "kappa": { en: "tapioca", native: "കപ്പ" },
        "vazhuthana": { en: "brinjal", native: "വഴുതന" },
        "venda": { en: "okra", native: "വെണ്ട" },
        "manja": { en: "yellow", native: "മഞ്ഞ" },
        "manjappu": { en: "yellowing", native: "മഞ്ഞപ്പ്" },
        "ila": { en: "leaf", native: "ഇല" },
        "ilakal": { en: "leaves", native: "ഇലകൾ" },
        "ola": { en: "coconut frond/leaf", native: "ഓല" },
        "karuppu": { en: "black", native: "കറുപ്പ്" },
        "pulli": { en: "spot", native: "പുള്ളി" },
        "padukal": { en: "patches/spots", native: "പാടുകൾ" },
        "cheeyal": { en: "rot", native: "ചീയൽ" },
        "azhukal": { en: "decay/rot", native: "അഴുകൽ" },
        "keedam": { en: "pest", native: "കീടം" },
        "puzhu": { en: "caterpillar/worm", native: "പുഴു" },
        "vandum": { en: "beetle", native: "വണ്ട്" },
        "rogam": { en: "disease", native: "രോഗം" },
        "unanguka": { en: "drying up", native: "ഉണങ്ങുക" },
        "vaattam": { en: "wilting", native: "വാട്ടം" },
        "vellam": { en: "water", native: "വെള്ളം" },
        "nana": { en: "irrigation", native: "നന" },
        "valam": { en: "fertilizer", native: "വളം" },
        "keedanashini": { en: "pesticide", native: "കീടനാശിനി" },
        "chuvappu": { en: "red", native: "ചുവപ്പ്" }
      },
      ta: {
        "thennai": { en: "coconut", native: "தென்னை" },
        "thendu": { en: "coconut", native: "தென்னை" },
        "vazhai": { en: "banana", native: "வாழை" },
        "nel": { en: "paddy", native: "நெல்" },
        "thakkali": { en: "tomato", native: "தக்காளி" },
        "milagai": { en: "chilli", native: "மிளகாய்" },
        "kathiri": { en: "brinjal", native: "கத்தரி" },
        "vendakkai": { en: "okra", native: "வெண்டைக்காய்" },
        "elai": { en: "leaf", native: "இலை" },
        "ilaigal": { en: "leaves", native: "இலைகள்" },
        "manjal": { en: "yellowing", native: "மஞ்சள்" },
        "pulli": { en: "spot", native: "புள்ளி" },
        "azhukal": { en: "rot", native: "அழுகல்" },
        "vaadal": { en: "wilting", native: "வாடல்" },
        "poochi": { en: "pest/insect", native: "பூச்சி" },
        "puzhu": { en: "caterpillar", native: "புழு" },
        "nooi": { en: "disease", native: "நோய்" },
        "rogam": { en: "disease", native: "நோய்" },
        "marunthu": { en: "medicine/spray", native: "மருந்து" },
        "thanni": { en: "water", native: "தண்ணீர்" },
        "suruttu": { en: "curling", native: "சுருட்டு" }
      },
      hi: {
        "tamatar": { en: "tomato", native: "टमाटर" },
        "mirch": { en: "chilli", native: "मिर्च" },
        "kela": { en: "banana", native: "केला" },
        "dhan": { en: "paddy", native: "धान" },
        "chawal": { en: "rice", native: "चावल" },
        "nariyal": { en: "coconut", native: "नारियल" },
        "gehun": { en: "wheat", native: "गेहूं" },
        "baingan": { en: "brinjal", native: "बैंगन" },
        "bhindi": { en: "okra", native: "भिंडी" },
        "aalu": { en: "potato", native: "आलू" },
        "patte": { en: "leaves", native: "पत्ते" },
        "patta": { en: "leaf", native: "पत्ता" },
        "peela": { en: "yellow", native: "पीला" },
        "peele": { en: "yellowing", native: "पीले" },
        "dhabbe": { en: "spots", native: "धब्बे" },
        "keeda": { en: "pest/insect", native: "कीड़ा" },
        "keede": { en: "pests", native: "कीड़े" },
        "sukh": { en: "drying", native: "सूख" },
        "sukha": { en: "drying", native: "सूखा" },
        "murna": { en: "curling", native: "मुड़ना" },
        "rog": { en: "disease", native: "रोग" },
        "bimari": { en: "disease", native: "बीमारी" },
        "khad": { en: "fertilizer", native: "खाद" },
        "dawa": { en: "pesticide/medicine", native: "दवा" },
        "pani": { en: "water", native: "पानी" }
      },
      te: {
        "kobbari": { en: "coconut", native: "కొబ్బరి" },
        "arati": { en: "banana", native: "అరటి" },
        "vari": { en: "paddy", native: "వరి" },
        "tamata": { en: "tomato", native: "టమాట" },
        "mirapa": { en: "chilli", native: "మిరప" },
        "vankaya": { en: "brinjal", native: "వంకాయ" },
        "benda": { en: "okra", native: "బెండ" },
        "aaku": { en: "leaf", native: "ఆకు" },
        "aakulu": { en: "leaves", native: "ఆకులు" },
        "pasupu": { en: "yellowing", native: "పసుపు" },
        "macha": { en: "spot", native: "మచ్చ" },
        "machalu": { en: "spots", native: "మచ్చలు" },
        "kullu": { en: "rot", native: "కుళ్ళు" },
        "endu": { en: "wilting", native: "ఎండు" },
        "purugu": { en: "pest/worm", native: "పురుగు" },
        "tegulu": { en: "disease", native: "తెగులు" },
        "mandu": { en: "medicine/spray", native: "మందు" },
        "neeru": { en: "water", native: "నీరు" },
        "mudatha": { en: "curling", native: "ముడత" }
      },
      kn: {
        "tengu": { en: "coconut", native: "ತೆಂಗು" },
        "tenginamara": { en: "coconut tree", native: "ತೆಂಗಿನಮರ" },
        "baale": { en: "banana", native: "ಬಾಳೆ" },
        "bhatta": { en: "paddy", native: "ಭತ್ತ" },
        "tometo": { en: "tomato", native: "ಟೊಮೆಟೊ" },
        "menasinakai": { en: "chilli", native: "ಮೆಣಸಿನಕಾಯಿ" },
        "badane": { en: "brinjal", native: "ಬದನೆ" },
        "bende": { en: "okra", native: "ಬೆಂಡೆ" },
        "yele": { en: "leaf", native: "ಎಲೆ" },
        "yelegalu": { en: "leaves", native: "ಎಲೆಗಳು" },
        "haladi": { en: "yellowing", native: "ಹಳದಿ" },
        "chukke": { en: "spot", native: "ಚುಕ್ಕೆ" },
        "kole": { en: "rot", native: "ಕೊಳೆ" },
        "soragu": { en: "wilting", native: "ಸೊರಗು" },
        "keeta": { en: "pest", native: "ಕೀಟ" },
        "hula": { en: "caterpillar/insect", native: "ಹುಳು" },
        "roga": { en: "disease", native: "ರೋಗ" },
        "oushadha": { en: "medicine/spray", native: "ಔಷಧ" },
        "neeru": { en: "water", native: "ನೀರು" },
        "muduru": { en: "curling", native: "ಮುದುರು" }
      }
    };

    // Common agricultural typo autocorrection map
    this.typoCorrectionMap = {
      "bananna": "banana",
      "tometo": "tomato",
      "tamatto": "tomato",
      "thakkali": "tomato",
      "chillies": "chilli",
      "chilli": "chilli",
      "pestiside": "pesticide",
      "pestisides": "pesticide",
      "fertilser": "fertilizer",
      "fertalizer": "fertilizer",
      "fertlizer": "fertilizer",
      "fungus": "fungus",
      "fungel": "fungal",
      "fungul": "fungal",
      "blite": "blight",
      "bligt": "blight",
      "yelo": "yellow",
      "yelow": "yellow",
      "yelowing": "yellowing",
      "yellwoing": "yellowing",
      "spotes": "spots",
      "spoot": "spot",
      "wiltin": "wilting",
      "wilted": "wilting",
      "curlin": "curling",
      "curld": "curling",
      "rotin": "rotting",
      "roten": "rotting",
      "caterpilar": "caterpillar",
      "caterpiller": "caterpillar",
      "insekt": "insect",
      "insicts": "insects",
      "desease": "disease",
      "deseasee": "disease",
      "infestation": "infestation",
      "neem oil": "neem oil",
      "bordeaux": "bordeaux mixture",
      "bordoux": "bordeaux mixture",
      "pseudomonas": "pseudomonas",
      "trichoderma": "trichoderma"
    };
  }

  /**
   * Automatically detect language from text input or OCR
   */
  detectLanguage(text = '') {
    if (!text || typeof text !== 'string') {
      return {
        language: 'en',
        isTransliterated: false,
        confidence: 1.0,
        requiresConfirmation: false,
        candidateLanguages: ['en']
      };
    }

    const trimmed = text.trim();

    // 1. Check Native Unicode Character Ranges
    for (let [lang, regex] of Object.entries(this.unicodeRanges)) {
      if (regex.test(trimmed)) {
        return {
          language: lang,
          isTransliterated: false,
          confidence: 0.98,
          requiresConfirmation: false,
          candidateLanguages: [lang]
        };
      }
    }

    // 2. Romanized / Transliteration Detection (Manglish, Tanglish, Hinglish, Tenglish, Kanglish)
    const lowerText = trimmed.toLowerCase();
    const words = lowerText.replace(/[^\w\s]/gi, '').split(/\s+/).filter(Boolean);

    const scores = { ml: 0, ta: 0, hi: 0, te: 0, kn: 0, en: 0 };

    for (let word of words) {
      if (this.transliterationDict.ml[word]) scores.ml += 2;
      if (this.transliterationDict.ta[word]) scores.ta += 2;
      if (this.transliterationDict.hi[word]) scores.hi += 2;
      if (this.transliterationDict.te[word]) scores.te += 2;
      if (this.transliterationDict.kn[word]) scores.kn += 2;
      
      // Substring phonetic checks
      if (word.includes('theng') || word.includes('vazh') || word.includes('cheey') || word.includes('puzhu') || word.includes('nendr') || word.includes('ilakal')) scores.ml += 1.5;
      if (word.includes('thenn') || word.includes('pooch') || word.includes('azhuk') || word.includes('vendak') || word.includes('kathir') || word.includes('surutt')) scores.ta += 1.5;
      if (word.includes('tamatar') || word.includes('peele') || word.includes('keede') || word.includes('patte') || word.includes('bimari') || word.includes('dhabbe')) scores.hi += 1.5;
      if (word.includes('kobbar') || word.includes('aakul') || word.includes('tegul') || word.includes('purug') || word.includes('arat') || word.includes('mudath')) scores.te += 1.5;
      if (word.includes('bhatt') || word.includes('menasin') || word.includes('tengin') || word.includes('halad') || word.includes('gobb') || word.includes('mudur')) scores.kn += 1.5;
    }

    // Count pure English keywords
    const englishAgriWords = ['coconut', 'banana', 'paddy', 'rice', 'plant', 'tree', 'leaf', 'leaves', 'yellow', 'brown', 'black', 'spot', 'rot', 'pest', 'disease', 'fertilizer', 'water', 'yield', 'spray', 'neem', 'soil', 'fungus', 'root', 'fruit', 'stem', 'flower'];
    for (let word of words) {
      if (englishAgriWords.includes(word)) scores.en += 2;
    }

    // Find highest scoring language
    let maxLang = 'en';
    let maxScore = scores.en;

    for (let lang of ['ml', 'ta', 'hi', 'te', 'kn']) {
      if (scores[lang] > maxScore) {
        maxScore = scores[lang];
        maxLang = lang;
      }
    }

    if (maxScore >= 2 && maxLang !== 'en') {
      return {
        language: maxLang,
        isTransliterated: true,
        confidence: Math.min(0.95, 0.65 + maxScore * 0.1),
        requiresConfirmation: maxScore < 3,
        candidateLanguages: [maxLang, 'en']
      };
    }

    // Default to English if no strong regional markers detected
    return {
      language: 'en',
      isTransliterated: false,
      confidence: 0.90,
      requiresConfirmation: false,
      candidateLanguages: ['en', 'ta', 'hi', 'te', 'ml', 'kn']
    };
  }

  /**
   * Autocorrect and normalize text for agricultural pipeline
   */
  autocorrectAndNormalize(text = '', detectedLang = 'en') {
    if (!text) {
      return { normalizedText: '', correctedTerms: [], englishSemanticSummary: '', identifiedCrop: '', identifiedSymptoms: [] };
    }

    let cleaned = text.trim();
    let lower = cleaned.toLowerCase();
    let correctedTerms = [];
    let detectedConcepts = [];
    let identifiedCrop = '';
    let identifiedSymptoms = [];

    // 1. Apply multi-word phrase fixes
    for (let [typo, replacement] of Object.entries(this.typoCorrectionMap)) {
      if (lower.includes(typo)) {
        lower = lower.replace(new RegExp(typo, 'g'), replacement);
        correctedTerms.push(`${typo} -> ${replacement}`);
      }
    }

    // 2. Token-by-token spell correction & transliteration extraction
    const words = lower.replace(/[?,.!/\\;:]/g, ' ').split(/\s+/).filter(Boolean);
    const normalizedWords = [];

    const dict = this.transliterationDict[detectedLang] || {};

    for (let word of words) {
      if (this.typoCorrectionMap[word]) {
        normalizedWords.push(this.typoCorrectionMap[word]);
        correctedTerms.push(`${word} -> ${this.typoCorrectionMap[word]}`);
      } else if (dict[word]) {
        normalizedWords.push(dict[word].en);
        detectedConcepts.push(dict[word].en);
      } else {
        normalizedWords.push(word);
      }
    }

    const normalizedText = normalizedWords.join(' ');

    // 3. Extract Crops from normalized concepts
    const crops = ['banana', 'coconut', 'paddy', 'rice', 'tomato', 'chilli', 'black pepper', 'cardamom', 'rubber', 'ginger', 'turmeric', 'arecanut', 'tapioca', 'brinjal', 'okra', 'wheat', 'potato', 'cucumber'];
    for (let c of crops) {
      if (normalizedText.includes(c)) {
        identifiedCrop = c.charAt(0).toUpperCase() + c.slice(1);
        break;
      }
    }

    // 4. Extract Symptoms & Organs
    const symptomKeywords = [
      'yellowing', 'yellow', 'brown', 'black', 'spot', 'spots', 'rot', 'rotting',
      'wilting', 'drying', 'pest', 'caterpillar', 'beetle', 'fungus', 'leaf', 'leaves',
      'fruit', 'flower', 'stem', 'root', 'soil', 'curling', 'cracks', 'lesions', 'aphids', 'whiteflies'
    ];
    for (let s of symptomKeywords) {
      if (normalizedText.includes(s)) {
        identifiedSymptoms.push(s);
      }
    }

    return {
      originalText: text,
      normalizedText,
      correctedTerms,
      englishSemanticSummary: detectedConcepts.length > 0 ? detectedConcepts.join(' ') : normalizedText,
      identifiedCrop,
      identifiedSymptoms: [...new Set(identifiedSymptoms)]
    };
  }

  getLanguageInfo(code) {
    const map = {
      ml: { name: 'Malayalam', nativeName: 'മലയാളം', bcp47: 'ml-IN', voiceLang: 'ml-IN' },
      ta: { name: 'Tamil', nativeName: 'தமிழ்', bcp47: 'ta-IN', voiceLang: 'ta-IN' },
      hi: { name: 'Hindi', nativeName: 'हिन्दी', bcp47: 'hi-IN', voiceLang: 'hi-IN' },
      te: { name: 'Telugu', nativeName: 'తెలుగు', bcp47: 'te-IN', voiceLang: 'te-IN' },
      kn: { name: 'Kannada', nativeName: 'ಕನ್ನಡ', bcp47: 'kn-IN', voiceLang: 'kn-IN' },
      en: { name: 'English', nativeName: 'English', bcp47: 'en-US', voiceLang: 'en-US' }
    };
    return map[code] || map.en;
  }
}

export default new LanguageService();
