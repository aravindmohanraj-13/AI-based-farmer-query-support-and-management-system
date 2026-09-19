/**
 * PlantRemedyEngine.js
 * High-Precision Botanical Diagnostic & Remedy Generation Engine.
 * Matches symptoms, issues, and crop contexts to generate actionable remedies in en, ta, hi, te, ml, kn.
 */

import { PLANT_KNOWLEDGE_BASE } from './PlantKnowledgeBase.js';

class PlantRemedyEngine {
  constructor() {
    this.kb = PLANT_KNOWLEDGE_BASE;
  }

  /**
   * Match disease or plant problem based on crop, symptoms, or query text
   */
  matchProblem(queryText = '', cropHint = '', symptomsHint = []) {
    const textLower = (queryText || '').toLowerCase();
    const cropLower = (cropHint || '').toLowerCase();

    // 0. Organic Fertilizer / Compost Preparation queries
    if (textLower.includes('organic fertilizer') || textLower.includes('compost') || textLower.includes('vermicompost') || textLower.includes('manure')) {
      const isCropExplicit = cropHint && !['auto-detect crop', 'general crop', 'crop', 'all crops', 'not specified'].includes(cropHint.toLowerCase());
      return {
        id: 'organic_fertilizer_prep',
        issueName: 'Organic Fertilizer & Compost Preparation',
        crop: isCropExplicit ? cropHint : 'Not specified',
        category: 'ORGANIC_FARMING',
        symptoms: ['Guidance requested for preparing organic fertilizer/compost at home'],
        remedySteps: [
          'Collect green nitrogen-rich organic waste (vegetable peels, fresh green leaves) and brown carbon-rich matter (dry leaves, straw).',
          'Build alternate 6-inch layers in a compost bin or pit, maintaining 50-60% moisture.',
          'Turn the compost pile every 15-20 days for proper aeration and uniform decomposition.',
          'Allow 45-60 days for complete decomposition until dark, crumbly compost is formed.'
        ],
        organicRemedies: [
          'Ensure pile is kept moist (not waterlogged) and sheltered from excessive monsoon rains.'
        ],
        preventionSteps: [
          'Protect compost pit from heavy direct rainfall to prevent nutrient leaching.'
        ],
        followUpQuestions: [
          'What specific crop or growth stage do you plan to apply this compost to?'
        ],
        translations: {
          ml: {
            issueName: 'വീട്ടിൽ ജൈവവളം നിർമ്മിക്കുന്ന രീതി',
            responseText: 'പച്ചക്കറി അവശിഷ്ടങ്ങൾ, ഉണക്കയിലകൾ എന്നിവ പാളികളായി ഇട്ട് ഈർപ്പം നിലനിർത്തുക. 15 ദിവസത്തിലൊരിക്കൽ ഇളക്കിക്കൊടുക്കുക. 45-60 ദിവസത്തിനകം നല്ല ജൈവവളം തയ്യാറാകും.'
          },
          ta: {
            issueName: 'இயற்கை உரம் தயாரிக்கும் முறை',
            responseText: 'காய்கறி கழிவுகள், காய்ந்த இலைகளை அடுக்குகளாக வைத்து ஈரப்பதம் பராமரிக்கவும். 15 நாட்களுக்கு ஒருமுறை கிளறி விடவும்.'
          },
          hi: {
            issueName: 'जैविक खाद बनाने की विधि',
            responseText: 'सब्जियों के छिलके और सूखी पत्तियों की परतें बनाकर नमी बनाए रखें। हर 15 दिन में पलटाव करें।'
          }
        }
      };
    }

    // 1. Healthy status
    if (textLower.includes('lush green') || textLower.includes('healthy') || textLower.includes('no spots') || textLower.includes('no disease')) {
      const healthy = this.kb.find(e => e.id === 'healthy_plant_status');
      if (healthy) return healthy;
    }

    // 2. Direct Knowledge Base Search by Crop & Symptom keywords
    for (let entry of this.kb) {
      const entryCrop = entry.crop.toLowerCase();
      const isCropMatch = cropLower && (entryCrop.includes(cropLower) || cropLower.includes(entryCrop));

      if (textLower.includes(entry.issueName.toLowerCase())) {
        return entry;
      }

      let matchCount = 0;
      for (let symptom of entry.symptoms) {
        const symWords = symptom.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/);
        for (let word of symWords) {
          if (word.length > 3 && textLower.includes(word)) {
            matchCount++;
          }
        }
      }

      if (isCropMatch && matchCount >= 1) {
        return entry;
      }
    }

    // 3. Crop Specific Matches
    if (cropLower.includes('banana') || textLower.includes('banana') || textLower.includes('വാഴ') || textLower.includes('வாழை') || textLower.includes('केला')) {
      return this.kb.find(e => e.id === 'banana_sigatoka') || this.kb[0];
    }

    if (cropLower.includes('tomato') || textLower.includes('tomato') || textLower.includes('തക്കാളി') || textLower.includes('தக்காளி') || textLower.includes('टमाटर')) {
      return this.kb.find(e => e.id === 'tomato_early_blight') || this.kb[0];
    }

    if (cropLower.includes('chilli') || textLower.includes('chilli') || textLower.includes('mulaku') || textLower.includes('மிளகாய்') || textLower.includes('मिर्च') || textLower.includes('aphid')) {
      return this.kb.find(e => e.id === 'chilli_leaf_curl') || this.kb[0];
    }

    if (cropLower.includes('paddy') || cropLower.includes('rice') || textLower.includes('paddy') || textLower.includes('rice') || textLower.includes('നെല്ല്') || textLower.includes('நெல்')) {
      return this.kb.find(e => e.id === 'paddy_blast') || this.kb[0];
    }

    // 4. Default General Agronomic Entry (NOT Nutrient Deficiency / Chlorosis)
    return {
      id: 'general_agronomic_advice',
      issueName: 'General Agronomic Advisory',
      crop: cropHint || 'Crop',
      category: 'GENERAL_AGRICULTURE',
      symptoms: ['Agronomic inquiry for crop management'],
      remedySteps: [
        'Maintain balanced NPK fertilization based on soil testing recommendations.',
        'Ensure proper irrigation scheduling avoiding water stagnation.',
        'Scout fields weekly for early detection of pests or foliar symptoms.'
      ],
      organicRemedies: [
        'Apply well-rotted farmyard manure @ 5 tons/acre.'
      ],
      preventionSteps: [
        'Practice crop rotation and field sanitation after harvest.'
      ],
      followUpQuestions: [
        'What specific aspect of cultivation would you like advice on?'
      ],
      translations: {
        ml: {
          issueName: 'പൊതു കാർഷിക നിർദ്ദേശങ്ങൾ',
          responseText: 'മണ്ണ് പരിശോധന അടിസ്ഥാനമാക്കി ആവശ്യത്തിന് വളം നൽകുക. ക്രമമായ നനയും ഇലകളിൽ കീടനിരീക്ഷണവും നടത്തുക.'
        },
        ta: {
          issueName: 'பொது விவசாய ஆலோசனைகள்',
          responseText: 'மண் பரிசோதனைக்கு ஏற்ப உரம் இடவும். சரியான நீர் பாசனம் மற்றும் வாராந்திர பூச்சி கண்காணிப்பு மேற்கொள்ளவும்.'
        },
        hi: {
          issueName: 'सामान्य कृषि परामर्श',
          responseText: 'मिट्टी की जांच के अनुसार संतुलित खाद डालें। नियमित सिंचाई करें और फसल का निरीक्षण करें।'
        }
      }
    };
  }

  generateRemedy(matchedEntry, targetLang = 'en', customParams = {}) {
    if (!matchedEntry) {
      matchedEntry = this.kb[0];
    }

    const lang = ['ml', 'ta', 'hi', 'te', 'kn', 'en'].includes(targetLang) ? targetLang : 'en';
    const translation = matchedEntry.translations && matchedEntry.translations[lang];

    let responseText = '';
    if (translation && translation.responseText) {
      responseText = translation.responseText;
    } else {
      const hasCrop = matchedEntry.crop && !['not specified', 'auto-detect crop', 'general crop', 'crop', 'all crops'].includes(matchedEntry.crop.toLowerCase());
      const cropPrefix = hasCrop ? ` on ${matchedEntry.crop}` : '';
      responseText = `Guidance for ${matchedEntry.issueName}${cropPrefix}:\n\n` +
        `Recommended steps:\n- ${matchedEntry.remedySteps ? matchedEntry.remedySteps.join('\n- ') : 'Follow standard practices'}`;
    }

    return {
      issueDetected: matchedEntry.issueName,
      crop: matchedEntry.crop,
      plantPart: matchedEntry.plantPart || 'General',
      category: matchedEntry.category || 'GENERAL_AGRICULTURE',
      severity: matchedEntry.severity || 'Low',
      confidence: matchedEntry.confidence || 88,
      symptoms: matchedEntry.symptoms,
      remedySteps: matchedEntry.remedySteps,
      organicRemedies: matchedEntry.organicRemedies,
      preventionSteps: matchedEntry.preventionSteps,
      followUpQuestions: matchedEntry.followUpQuestions,
      responseText,
      responseLanguage: lang
    };
  }
}

export default new PlantRemedyEngine();
