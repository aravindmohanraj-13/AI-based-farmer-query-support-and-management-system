/**
 * PlantReasoningService.js
 * Central Core Multimodal Reasoning Pipeline for the AI Plant Health & Farmer Assistant.
 * Coordinates Language Detection, Multi-turn Chat Memory, Pathology Reasoning,
 * LLM Inference, and Actionable Agronomic Response Generation across 6 Languages.
 */

import axios from 'axios';
import LanguageService from './LanguageService.js';
import PlantRemedyEngine from './PlantRemedyEngine.js';

class PlantReasoningService {
  constructor() {
    this.supportedLanguages = ['en', 'ml', 'ta', 'hi', 'te', 'kn'];
  }

  /**
   * Process unified multimodal plant query
   * @param {object} params
   * @param {string} params.text User query string (typed or transcribed)
   * @param {string} [params.detectedLanguage] Explicit language code if pre-detected
   * @param {string} [params.sourceType] 'text' | 'voice' | 'image' | 'multimodal'
   * @param {object} [params.context] Farmer profile/district/soil context
   * @param {Array} [params.conversationHistory] Multi-turn conversation context
   * @param {string} [params.image] Base64 image if attached
   * @returns {Promise<object>}
   */
  async processQuery({
    text = '',
    detectedLanguage = '',
    sourceType = 'text',
    context = {},
    conversationHistory = [],
    image = ''
  }) {
    try {
      const rawText = (text || '').trim();
      if (!rawText && !image) {
        return {
          success: false,
          message: 'Query text, voice transcription, or image is required'
        };
      }

      // 1. Language Detection & Transliteration Normalization
      let langDetection = LanguageService.detectLanguage(rawText);
      let activeLang = (detectedLanguage && this.supportedLanguages.includes(detectedLanguage))
        ? detectedLanguage
        : langDetection.language;

      const normalized = LanguageService.autocorrectAndNormalize(rawText, activeLang);
      
      // 2. Multi-turn Context Resolution (extract recent crop/issue if follow-up)
      let resolvedCrop = normalized.identifiedCrop;
      if (!resolvedCrop && conversationHistory.length > 0) {
        for (let i = conversationHistory.length - 1; i >= 0; i--) {
          const prevMsg = conversationHistory[i];
          if (prevMsg.crop) {
            resolvedCrop = prevMsg.crop;
            break;
          }
        }
      }
      if (!resolvedCrop) {
        resolvedCrop = context.primaryCrop || 'General Crop';
      }

      const identifiedSymptoms = normalized.identifiedSymptoms || [];

      console.log(`[PlantAssistant] Input: "${rawText}" | Detected Lang: ${activeLang} (Transliterated: ${langDetection.isTransliterated}) | Crop: ${resolvedCrop}`);

      // 3. Knowledge Base & Remedy Match
      const matchedProblem = PlantRemedyEngine.matchProblem(
        `${rawText} ${normalized.normalizedText}`,
        resolvedCrop,
        identifiedSymptoms
      );

      // 4. Attempt LLM Multimodal Reasoning (OpenAI / Gemini)
      let llmResult = null;
      const apiKey = process.env.OPENAI_API_KEY;

      if (apiKey && !apiKey.startsWith('YOUR_OPENAI_API_KEY')) {
        llmResult = await this.queryOpenAIReasoning({
          rawText,
          normalizedText: normalized.normalizedText,
          language: activeLang,
          crop: resolvedCrop,
          symptoms: identifiedSymptoms,
          matchedProblem,
          context,
          conversationHistory,
          image
        });
      }

      // 5. Fallback to Local Agronomic Engine if LLMs are offline / rate-limited
      if (!llmResult) {
        console.log(`[PlantAssistant] Using high-precision local botanical remedy engine.`);
        llmResult = this.generateLocalFallbackResponse({
          rawText,
          normalizedText: normalized.normalizedText,
          language: activeLang,
          crop: resolvedCrop,
          symptoms: identifiedSymptoms,
          matchedProblem,
          context,
          image
        });
      }

      return {
        success: true,
        sourceType,
        crop: llmResult.crop || resolvedCrop,
        plantPart: llmResult.plantPart || 'Leaf',
        whatISee: llmResult.whatISee || llmResult.symptoms || identifiedSymptoms,
        possibleProblem: llmResult.possibleProblem || llmResult.issueDetected || matchedProblem.issueName,
        issueDetected: llmResult.issueDetected || matchedProblem.issueName,
        confidence: llmResult.confidence || matchedProblem.confidence || 88,
        confidenceLabel: (llmResult.confidence || 88) >= 90 ? 'High confidence' : 'Moderate confidence',
        severity: llmResult.severity || matchedProblem.severity || 'Medium',
        whatYouCanDo: llmResult.remedySteps || matchedProblem.remedySteps,
        remedySteps: llmResult.remedySteps || matchedProblem.remedySteps,
        organicRemedies: llmResult.organicRemedies || matchedProblem.organicRemedies,
        preventionSteps: llmResult.preventionSteps || matchedProblem.preventionSteps,
        prevention: llmResult.preventionSteps || matchedProblem.preventionSteps,
        followUpQuestions: llmResult.followUpQuestions || matchedProblem.followUpQuestions || [
          'How many plants are currently showing these symptoms?',
          'When was fertilizer or water last applied?'
        ],
        expertGuidance: 'For severe or rapidly spreading crop loss, contact your local agricultural extension officer or Krishi Bhavan.',
        responseText: llmResult.responseText,
        responseLanguage: activeLang,
        languageInfo: LanguageService.getLanguageInfo(activeLang),
        normalizedSummary: normalized.englishSemanticSummary
      };
    } catch (error) {
      console.error('[PlantReasoningService] Error:', error.message);
      return {
        success: false,
        message: error.message
      };
    }
  }

  /**
   * OpenAI Chat & Vision Reasoning
   */
  async queryOpenAIReasoning({ rawText, normalizedText, language, crop, symptoms, matchedProblem, context, conversationHistory = [], image }) {
    try {
      const systemPrompt = `You are a certified agricultural specialist and plant pathologist.
Respond in language code: "${language}".
Format the response strictly as a JSON object:
{
  "crop": "${crop}",
  "plantPart": "Leaf / Flower / Fruit / Stem / Root / Whole Plant",
  "whatISee": ["Observable visual symptom 1", "Symptom 2"],
  "possibleProblem": "Probabilistic diagnosis (e.g. Possible Early Blight / Aphid Infestation)",
  "confidence": 90,
  "severity": "High / Medium / Low",
  "remedySteps": ["Step 1", "Step 2"],
  "organicRemedies": ["Organic remedy 1"],
  "preventionSteps": ["Prevention practice 1"],
  "followUpQuestions": ["Targeted follow-up question 1"],
  "responseText": "Structured farmer-friendly explanation in the target language (${language})"
}`;

      const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.slice(-4).map(m => ({ role: m.role || 'user', content: m.content || m.text || '' }))
      ];

      if (image) {
        const imageUrl = image.startsWith('data:') ? image : `data:image/jpeg;base64,${image}`;
        messages.push({
          role: 'user',
          content: [
            { type: 'text', text: `Farmer query: "${rawText || normalizedText}". Crop: ${crop}. Visual symptoms: ${symptoms.join(', ')}.` },
            { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } }
          ]
        });
      } else {
        messages.push({
          role: 'user',
          content: `Farmer query: "${rawText}". Normalized text: "${normalizedText}". Crop: ${crop}. Symptoms: ${symptoms.join(', ')}.`
        });
      }

      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: process.env.AI_MODEL || 'gpt-4o-mini',
          messages,
          response_format: { type: 'json_object' },
          max_tokens: 800,
          temperature: 0.2
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 12000
        }
      );

      return JSON.parse(response.data.choices[0].message.content);
    } catch (err) {
      console.warn('[PlantAssistant] OpenAI reasoning failed:', err.message);
      return null;
    }
  }

  /**
   * Local Multilingual Agronomic Response Generator
   */
  generateLocalFallbackResponse({ rawText, normalizedText, language, crop, symptoms, matchedProblem, context }) {
    let localizedText = '';
    const trans = matchedProblem.translations && matchedProblem.translations[language];

    if (trans && trans.responseText) {
      localizedText = trans.responseText;
    } else {
      // Clean English default
      localizedText = `Identified possible ${matchedProblem.issueName} on ${crop}. ` +
        `Immediate remedies: ${matchedProblem.remedySteps ? matchedProblem.remedySteps.slice(0, 2).join(' ') : 'Maintain sanitation'}. ` +
        `Bio-control: ${matchedProblem.organicRemedies ? matchedProblem.organicRemedies.slice(0, 1).join(' ') : 'Spray neem oil'}.`;
    }

    return {
      crop: matchedProblem.crop !== 'General' && matchedProblem.crop !== 'General / Multi-crop' ? matchedProblem.crop : crop,
      plantPart: matchedProblem.plantPart || 'Leaf',
      whatISee: matchedProblem.symptoms || symptoms || ['Leaf discoloration and spotting'],
      possibleProblem: matchedProblem.issueName,
      issueDetected: matchedProblem.issueName,
      confidence: matchedProblem.confidence || 88,
      severity: matchedProblem.severity || 'Medium',
      remedySteps: matchedProblem.remedySteps || [],
      organicRemedies: matchedProblem.organicRemedies || [],
      preventionSteps: matchedProblem.preventionSteps || [],
      followUpQuestions: matchedProblem.followUpQuestions || [
        'How many plants in your field are displaying similar symptoms?',
        'Have you noticed any insect activity or webbing under the leaves?'
      ],
      responseText: localizedText
    };
  }
}

export default new PlantReasoningService();
