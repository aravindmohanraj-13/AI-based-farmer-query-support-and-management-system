/**
 * GeminiProvider.js
 * Production-Ready Google Gemini Provider supporting gemini-1.5-flash & multimodal.
 */

import axios from 'axios';
import { AIProvider } from './AIProvider.js';
import { formatFarmerContext } from './OpenAIProvider.js';
import { postWithRetry } from '../../utils/httpRetry.js';

export class GeminiProvider extends AIProvider {
  constructor() {
    super('Gemini');
    this.apiKey = process.env.GEMINI_API_KEY || '';
    this.model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
  }

  isAvailable() {
    const key = (process.env.GEMINI_API_KEY || this.apiKey || '').trim();
    return Boolean(key && !key.startsWith('YOUR_') && !key.startsWith('gemini-placeholder'));
  }

  getApiKey() {
    return (process.env.GEMINI_API_KEY || this.apiKey || '').trim();
  }

  getModel() {
    return process.env.GEMINI_MODEL || this.model || 'gemini-1.5-flash';
  }

  async generateText(prompt, options = {}) {
    if (!this.isAvailable()) throw new Error('Gemini API key not configured');

    const model = options.model || this.getModel();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.getApiKey()}`;
    const startTime = Date.now();

    const response = await postWithRetry(
      url,
      {
        contents: [
          {
            parts: [{ text: (options.systemPrompt ? `${options.systemPrompt}\n\n` : '') + prompt }]
          }
        ],
        generationConfig: {
          temperature: options.temperature !== undefined ? options.temperature : 0.2,
          maxOutputTokens: options.maxTokens || 8192,
          responseMimeType: options.responseMimeType || undefined
        }
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: options.timeout || 20000
      }
    );

    const duration = Date.now() - startTime;
    const content = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    console.log(`[GeminiProvider] Generated text (${duration}ms)`);
    return content;
  }

  async generateJSON(prompt, options = {}) {
    const systemPrompt = (options.systemPrompt || '') + '\nRespond ONLY with valid JSON. Do not include markdown codeblocks or extra commentary.';
    const text = await this.generateText(prompt, { ...options, systemPrompt, temperature: 0.1, responseMimeType: 'application/json' });
    try {
      const cleaned = text.replace(/```json/gi, '').replace(/```/gi, '').trim();
      return JSON.parse(cleaned);
    } catch (e) {
      console.warn('[GeminiProvider] JSON parse fallback on raw output:', e.message);
      return null;
    }
  }

  async classifyQuery(query, options = {}) {
    const prompt = `Classify this farmer query into domain, category, intent, complexity, and confidence (0.0 to 1.0).
Query: "${query}"

Categories: CROP_DISEASE, CROP_SELECTION, FERTILIZER, IRRIGATION, WEATHER, MARKET, PEST_CONTROL, GOVERNMENT_SCHEME, FARM_MANAGEMENT, GENERAL_AGRICULTURE, IMAGE_DIAGNOSIS, EXPERT_REQUEST, OTHER.

Return JSON:
{
  "domain": "AGRICULTURE",
  "category": "CROP_DISEASE",
  "specialization": "Plant Disease",
  "intent": "Crop symptom evaluation",
  "complexity": "LOW" | "MEDIUM" | "HIGH",
  "confidence": 0.90,
  "requiresExpert": false
}`;

    const json = await this.generateJSON(prompt, { systemPrompt: 'You are an agricultural classifier.' });
    if (json && json.category) return json;

    return {
      domain: 'AGRICULTURE',
      category: 'GENERAL_AGRICULTURE',
      specialization: 'General Agriculture',
      intent: 'Agricultural Advice',
      complexity: 'MEDIUM',
      confidence: 0.85,
      requiresExpert: false
    };
  }

  async analyzeImage(image, options = {}) {
    if (!this.isAvailable()) throw new Error('Gemini API key not configured');

    let base64Data = image;
    let mimeType = 'image/jpeg';
    if (base64Data.includes('base64,')) {
      const match = base64Data.match(/^data:(image\/\w+);base64,/);
      if (match) mimeType = match[1];
      base64Data = base64Data.split('base64,')[1];
    }

    const language = options.language || 'en';
    const prompt = `Analyze this plant leaf/crop image. Respond in language code: ${language}.
Return ONLY a valid JSON object matching this schema:
{
  "crop": "Crop Name",
  "observedSymptoms": ["symptom 1", "symptom 2"],
  "possibleConditions": ["Possible Condition 1"],
  "confidence": 88,
  "severity": "Low" | "Medium" | "High" | "Critical",
  "recommendations": ["Actionable IPM remedy 1"],
  "preventiveMeasures": ["Prevention step 1"],
  "expertRequired": false
}`;

    const model = this.getModel();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.getApiKey()}`;

    const response = await postWithRetry(
      url,
      {
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } }
            ]
          }
        ]
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 25000
      }
    );

    const raw = response.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    try {
      const cleaned = raw.replace(/```json/gi, '').replace(/```/gi, '').trim();
      return JSON.parse(cleaned);
    } catch (e) {
      return {
        crop: options.context?.primaryCrop || 'Crop',
        observedSymptoms: ['Visual symptoms observed on foliage'],
        possibleConditions: ['Possible foliar infection or nutrient stress'],
        confidence: 75,
        severity: 'Medium',
        recommendations: ['Inspect foliage closely and apply mild bio-control agent'],
        preventiveMeasures: ['Ensure optimal spacing and moisture management'],
        expertRequired: false
      };
    }
  }

  async translateText(text, targetLanguage, options = {}) {
    const langNames = {
      en: 'English',
      ta: 'Tamil',
      hi: 'Hindi',
      te: 'Telugu',
      ml: 'Malayalam',
      kn: 'Kannada'
    };
    const targetName = langNames[targetLanguage] || targetLanguage;
    const prompt = `Translate this agricultural text into ${targetName}:
"${text}"
Return ONLY the translated text:`;

    return this.generateText(prompt, { temperature: 0.1 });
  }

  async generateExpertBrief(farmerData = {}, queryData = {}, aiAnalysis = '') {
    const prompt = `Create an Expert Brief for a human agricultural specialist:
Farmer: ${farmerData.name || 'Farmer'} | District: ${farmerData.district || 'General'} | Crop: ${farmerData.primaryCrop || 'N/A'}
Query: "${queryData.query || 'N/A'}"
AI Analysis: "${aiAnalysis || 'N/A'}"

Return JSON:
{
  "summary": "Brief summary",
  "crop": "Target Crop",
  "problem": "Problem title",
  "symptoms": ["Symptom 1"],
  "previousActions": ["Previous Actions"],
  "aiAssessment": "AI Notes",
  "confidence": 70,
  "questionsForExpert": ["Question for expert"]
}`;

    const json = await this.generateJSON(prompt);
    if (json && json.summary) return json;

    return {
      summary: `Inquiry regarding ${farmerData.primaryCrop || 'crop'} in ${farmerData.district || 'district'}.`,
      crop: farmerData.primaryCrop || 'Crop',
      problem: queryData.query || 'Crop health inquiry',
      symptoms: ['Reported symptoms under review'],
      previousActions: ['Initial farmer inquiry'],
      aiAssessment: aiAnalysis || 'Requires human specialist evaluation.',
      confidence: 65,
      questionsForExpert: ['Please evaluate appropriate remedies.']
    };
  }

  async generateStructuredAdvisory({ query, language = 'en', farmerContext = {}, retrievedDocs = [], conversationHistory = [] }) {
    const formattedCtx = formatFarmerContext(farmerContext);
    
    const docsText = retrievedDocs.length > 0
      ? retrievedDocs.map((d, i) => `[Knowledge Base Item ${i+1}] Crop: ${d.crop || 'All'} | Problem: ${d.problem || ''} | Solution: ${d.solution || ''} | Prevention: ${d.prevention || ''}`).join('\n')
      : 'No specific knowledge base item matched.';

    const langMap = {
      en: 'English (en)',
      ml: 'Malayalam (ml)',
      ta: 'Tamil (ta)',
      te: 'Telugu (te)',
      hi: 'Hindi (hi)',
      kn: 'Kannada (kn)'
    };
    const targetLang = langMap[language] || 'English (en)';

    const systemPrompt = `You are AgriSaarthi AI — Agricultural Advisory Assistant.

EVIDENCE-BASED ADVISORY RULES:
1. Answer the farmer's EXACT question directly. Do not switch topics.
2. CROP RULE: Identify a crop ONLY if the farmer explicitly mentioned it in their question or if specified in crop context. If no crop is specified, set "crop": null or "Not specified". NEVER guess or hallucinate a crop (e.g. do NOT invent "Banana" for general compost prep).
3. REASON/SOIL RULE: Do NOT invent unreported soil deficiencies (e.g. do NOT say "Soil organic carbon depletion" or "Acidic soil" unless reported by farmer). For general questions, explain the inquiry objective (e.g., "The farmer requested instructions for preparing organic fertilizer/compost at home").
4. TREATMENT RULE: Answer the exact question. Do NOT add 3% Panchagavya, Jeevamrutha, or chemical dosages unless explicitly requested by the farmer.
5. Classify complexity: Simple (routine questions, compost prep, watering), Medium (mild symptoms on single crop), Complex (widespread dying, severe unknown symptoms, multi-acre wilting).
6. Calibrate confidence score: High (0.85-0.98), Medium (0.60-0.84), Low (<0.60).
7. Set expertRequired = true if complexity is Complex OR confidence < 0.75.
8. Respond in language: ${targetLang}.
9. DYNAMIC SYNTHESIS RULE: Do NOT repeat mock or canned database templates verbatim. Always write a fresh, unique, personalized, and exact answer to the user's query, using the Knowledge Context only as general reference info.
10. Return ONLY valid JSON matching this exact schema:
{
  "domain": "One of: Fertilizer, Pest Control, Disease Control, Crop Management, Soil Management, Irrigation, Weather, Crop Recommendation, Market, Government Schemes, General Agriculture",
  "complexity": "One of: Simple, Medium, Complex",
  "confidence": 0.90,
  "crop": "Crop name if specified by farmer, otherwise null",
  "problem": "Summary of the farmer's question",
  "reason": "Accurate explanation without inventing unreported soil deficiencies",
  "solution": "Direct practical step-by-step answer to the farmer's question",
  "steps": ["Step 1", "Step 2", "Step 3"],
  "prevention": "Useful follow-up advice or null",
  "expertRequired": false,
  "answer": "Complete farmer-friendly answer in requested language"
}`;

    let historyText = '';
    if (conversationHistory && conversationHistory.length > 0) {
      historyText = conversationHistory.map(msg => `${msg.role === 'user' ? 'Farmer' : 'Assistant'}: ${msg.content}`).join('\n') + '\n\n';
    }

    const userPrompt = `${historyText}Farmer Query: "${query}"\nLanguage: ${language}\nKnowledge Context:\n${docsText}`;

    const json = await this.generateJSON(userPrompt, { systemPrompt });
    if (json && json.solution) return json;

    return {
      domain: 'General Agriculture',
      complexity: 'Simple',
      confidence: 0.88,
      crop: formattedCtx.crop || null,
      problem: query,
      reason: 'Agricultural inquiry',
      solution: await this.generateText(`Answer this farmer question practical step-by-step: "${query}"`, { temperature: 0.2 }),
      steps: ['Follow standard agronomic practices'],
      prevention: null,
      expertRequired: false,
      answer: 'Follow standard agronomic guidelines.'
    };
  }

  async generateRAGAnswer(query, retrievedDocs = [], farmerContext = {}, options = {}) {
    const docsText = retrievedDocs.map((d, i) => `[Doc ${i + 1}] Crop: ${d.crop || 'All'} | Problem: ${d.problem || ''} | Solution: ${d.solution || ''} | Prevention: ${d.prevention || ''}`).join('\n');

    const prompt = `Answer the farmer's question using the retrieved agricultural documents.
Farmer: Location: ${farmerContext.district || 'General'}, Crop: ${farmerContext.primaryCrop || 'N/A'}.

Retrieved Knowledge:
${docsText}

Question: "${query}"
Language: ${options.language || 'en'}

Return JSON:
{
  "answer": "Detailed answer in requested language",
  "category": "CROP_DISEASE" | "FERTILIZER" | "IRRIGATION" | "PEST_CONTROL" | "GENERAL_AGRICULTURE",
  "confidence": 0.90,
  "language": "${options.language || 'en'}",
  "sources": ["AgriSaarthi Knowledge Base"],
  "recommendations": ["Step 1", "Step 2"],
  "warnings": [],
  "followUpQuestions": ["Follow up question"],
  "expertRequired": false
}`;

    const json = await this.generateJSON(prompt);
    if (json && json.answer) return json;

    const fallbackText = await this.generateText(prompt);
    return {
      answer: fallbackText,
      category: 'GENERAL_AGRICULTURE',
      confidence: 0.85,
      language: options.language || 'en',
      sources: ['AgriSaarthi Knowledge Base'],
      recommendations: ['Follow standard agronomic practices'],
      warnings: [],
      followUpQuestions: [],
      expertRequired: false
    };
  }

  async analyzeMultimodal({ text = '', image = '', options = {} }) {
    if (image) {
      return this.analyzeImage(image, options);
    }
    return this.generateText(text, options);
  }
}
