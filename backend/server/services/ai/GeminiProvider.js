/**
 * GeminiProvider.js
 * Production-Ready Google Gemini Provider (supports Free Tier via Google AI Studio).
 * Sends GEMINI_API_KEY via the `x-goog-api-key` header (never in URL query params).
 * Reuses AgriSaarthi's general-purpose multilingual system instructions and safety rules.
 */

import { AIProvider } from './AIProvider.js';
import { AGRISAARTHI_SYSTEM_INSTRUCTIONS, formatFarmerContext } from './OpenAIProvider.js';
import { postWithRetry } from '../../utils/httpRetry.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const RETIRED_GEMINI_MODELS = new Set([
  'gemini-1.0-pro',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-2.0-flash',
  'gemini-2.0-flash-001',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash'
]);

function sanitizeErrorMessage(msg = '') {
  return String(msg || '')
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]')
    .replace(/sk-[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 200);
}

function stripWrappingQuotes(value = '') {
  const s = String(value || '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim();
  }
  return s;
}

export class GeminiProvider extends AIProvider {
  constructor() {
    super('Gemini');
    this.apiKey = '';
    this.model = DEFAULT_GEMINI_MODEL;
    this._warnedRetiredModels = new Set();
  }

  getApiKey() {
    return stripWrappingQuotes(process.env.GEMINI_API_KEY || this.apiKey || '');
  }

  isAvailable() {
    const key = this.getApiKey();
    return Boolean(key && !key.startsWith('YOUR_') && !key.startsWith('gemini-placeholder') && key.length >= 20);
  }

  getModel() {
    const configured = stripWrappingQuotes(process.env.GEMINI_MODEL || this.model || DEFAULT_GEMINI_MODEL);
    if (!configured) return DEFAULT_GEMINI_MODEL;
    const lower = configured.toLowerCase();
    if (RETIRED_GEMINI_MODELS.has(lower)) {
      if (!this._warnedRetiredModels.has(lower)) {
        this._warnedRetiredModels.add(lower);
        console.warn(
          `[GeminiProvider] GEMINI_MODEL="${configured}" is retired/unavailable on this endpoint; auto-migrating to "${DEFAULT_GEMINI_MODEL}". Update GEMINI_MODEL in your hosting environment when convenient.`
        );
      }
      return DEFAULT_GEMINI_MODEL;
    }
    return configured;
  }

  handleGeminiError(error) {
    if (
      error?.code === 'AI_NOT_CONFIGURED' ||
      error?.code === 'AI_AUTHENTICATION_ERROR' ||
      error?.code === 'AI_QUOTA_EXCEEDED' ||
      error?.code === 'AI_RATE_LIMITED' ||
      error?.code === 'AI_INVALID_REQUEST'
    ) {
      return error;
    }

    const status = error?.response?.status;
    const apiErr = error?.response?.data?.error || {};
    const apiStatus = String(apiErr?.status || '').toUpperCase();
    const rawMsg = String(apiErr?.message || error?.message || '').toLowerCase();

    if (
      status === 401 ||
      status === 403 ||
      apiStatus === 'UNAUTHENTICATED' ||
      apiStatus === 'PERMISSION_DENIED' ||
      rawMsg.includes('api key not valid') ||
      rawMsg.includes('invalid api key')
    ) {
      const err = new Error('AI assistant authentication failed. Please contact the administrator.');
      err.code = 'AI_AUTHENTICATION_ERROR';
      return err;
    }

    if (status === 429 || apiStatus === 'RESOURCE_EXHAUSTED') {
      if (rawMsg.includes('quota') && rawMsg.includes('billing')) {
        const err = new Error('AI Advisory Temporarily Unavailable. Our AI advisory service has reached its usage limit. Please try again later.');
        err.code = 'AI_QUOTA_EXCEEDED';
        return err;
      }
      if (rawMsg.includes('daily') || rawMsg.includes('exceeded your current quota')) {
        const err = new Error('AI Advisory Temporarily Unavailable. Our AI advisory service has reached its usage limit. Please try again later.');
        err.code = 'AI_QUOTA_EXCEEDED';
        return err;
      }
      const err = new Error('Too many AI requests right now. Please wait a moment and try again.');
      err.code = 'AI_RATE_LIMITED';
      return err;
    }

    if (status === 404 || apiStatus === 'NOT_FOUND') {
      const err = new Error('The configured AI model is unavailable. Please contact the administrator.');
      err.code = 'AI_SERVICE_UNAVAILABLE';
      return err;
    }

    if (status === 400 || apiStatus === 'INVALID_ARGUMENT') {
      const err = new Error('Unable to process that request. Please rephrase your question and try again.');
      err.code = 'AI_INVALID_REQUEST';
      return err;
    }

    if (error?.code === 'ECONNABORTED' || rawMsg.includes('timeout')) {
      const err = new Error('The AI assistant took too long to respond. Please try again.');
      err.code = 'AI_SERVICE_UNAVAILABLE';
      return err;
    }

    const err = new Error('AI assistant is temporarily unavailable. Please try again later.');
    err.code = 'AI_SERVICE_UNAVAILABLE';
    return err;
  }

  buildContents({ userText, conversationHistory = [], farmerContext = {}, retrievedDocs = [], inlineImage = null, inlineImages = [] }) {
    const contents = [];

    const recentHistory = Array.isArray(conversationHistory) ? conversationHistory.slice(-10) : [];
    for (const msg of recentHistory) {
      if (!msg || typeof msg.content !== 'string' || !msg.content.trim()) continue;
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content.trim().slice(0, 2000) }]
      });
    }

    const ctx = formatFarmerContext(farmerContext);
    const contextLines = [];
    if (ctx.crop) contextLines.push(`Primary crop: ${ctx.crop}`);
    if (ctx.location) contextLines.push(`Location: ${ctx.location}`);
    if (ctx.soil) contextLines.push(`Soil type: ${ctx.soil}`);
    if (ctx.irrigation) contextLines.push(`Irrigation: ${ctx.irrigation}`);
    if (ctx.farmSize) contextLines.push(`Farm size: ${ctx.farmSize}`);

    const docsText = Array.isArray(retrievedDocs) && retrievedDocs.length > 0
      ? retrievedDocs
          .map((d, i) => `[Reference ${i + 1}] Crop: ${d.crop || 'General'} | Problem: ${d.problem || ''} | Solution: ${d.solution || ''} | Prevention: ${d.prevention || ''}`)
          .join('\n')
      : '';

    const parts = [];
    if (contextLines.length > 0) {
      parts.push(`Farmer profile context (use only if relevant):\n${contextLines.join('\n')}`);
    }
    if (docsText) {
      parts.push(`Optional knowledge base reference (do not copy verbatim; verify relevance):\n${docsText}`);
    }
    parts.push(`Farmer question:\n${userText}`);

    const userParts = [{ text: parts.join('\n\n') }];
    const imageList = Array.isArray(inlineImages) && inlineImages.length > 0
      ? inlineImages
      : (inlineImage ? [inlineImage] : []);
    for (const img of imageList) {
      if (img?.data && img?.mimeType) {
        if (img.part) {
          userParts.push({ text: `[Photo part label: ${img.part}]` });
        }
        userParts.push({
          inline_data: {
            mime_type: img.mimeType,
            data: img.data
          }
        });
      }
    }

    contents.push({ role: 'user', parts: userParts });
    return contents;
  }

  async callGenerateContent({ contents, systemPrompt, temperature = 0.35, maxTokens = 2048, responseMimeType, timeout = 25000, model }) {
    const apiKey = this.getApiKey();
    if (!this.isAvailable() || !apiKey) {
      const err = new Error('AI assistant is temporarily unavailable.');
      err.code = 'AI_NOT_CONFIGURED';
      throw err;
    }

    const activeModel = model || this.getModel();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${activeModel}:generateContent`;
    const startTime = Date.now();

    const body = {
      contents,
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens
      }
    };

    if (systemPrompt) {
      body.system_instruction = { parts: [{ text: systemPrompt }] };
    }
    if (responseMimeType) {
      body.generationConfig.responseMimeType = responseMimeType;
    }

    try {
      const response = await postWithRetry(
        url,
        body,
        {
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          timeout
        }
      );

      const duration = Date.now() - startTime;
      const content = (response.data?.candidates?.[0]?.content?.parts || [])
        .map(p => (typeof p?.text === 'string' ? p.text : ''))
        .join('');
      console.log(`[GeminiProvider] generateContent ok | model=${activeModel} | durationMs=${duration}`);
      return content;
    } catch (error) {
      const status = error?.response?.status || 'n/a';
      const apiStatus = error?.response?.data?.error?.status || error?.code || 'n/a';
      const safeDetail = sanitizeErrorMessage(error?.response?.data?.error?.message || error?.message || '');
      console.error(`[GeminiProvider] generateContent error | model=${activeModel} | status=${status} | code=${apiStatus}${safeDetail ? ` | detail=${safeDetail}` : ''}`);
      throw this.handleGeminiError(error);
    }
  }

  async generateText(prompt, options = {}) {
    const contents = Array.isArray(prompt)
      ? prompt
      : [{ role: 'user', parts: [{ text: String(prompt || '') }] }];
    return this.callGenerateContent({
      contents,
      systemPrompt: options.systemPrompt || AGRISAARTHI_SYSTEM_INSTRUCTIONS,
      temperature: options.temperature !== undefined ? options.temperature : 0.35,
      maxTokens: options.maxTokens || 2048,
      responseMimeType: options.responseMimeType,
      timeout: options.timeout || 25000,
      model: options.model
    });
  }

  async generateJSON(prompt, options = {}) {
    const systemPrompt = `${options.systemPrompt || AGRISAARTHI_SYSTEM_INSTRUCTIONS}\n\nReturn ONLY a single valid JSON object. Do not wrap in markdown code fences or add commentary outside the JSON.`;
    const text = await this.generateText(prompt, {
      ...options,
      systemPrompt,
      temperature: options.temperature !== undefined ? options.temperature : 0.2,
      responseMimeType: 'application/json'
    });
    try {
      const cleaned = String(text || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      return JSON.parse(cleaned);
    } catch (e) {
      console.warn('[GeminiProvider] JSON parse fallback:', e.message);
      return null;
    }
  }

  async classifyQuery(query, options = {}) {
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) {
      return {
        domain: 'AGRICULTURE',
        category: 'GENERAL_AGRICULTURE',
        specialization: 'General Agriculture',
        intent: 'Agricultural Advice',
        complexity: 'LOW',
        confidence: 0.85,
        requiresExpert: false
      };
    }

    const prompt = `Classify this farmer query (supports English, Tamil, Tanglish, Malayalam, Telugu, Hindi, Kannada) into domain, category, intent, complexity, and confidence (0.0 to 1.0).
Query: "${cleanQuery}"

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

    const json = await this.generateJSON(prompt, { systemPrompt: 'You are an agricultural classifier.', maxTokens: 400 });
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
    if (!image) {
      const err = new Error('Image data is required for plant analysis.');
      err.code = 'AI_INVALID_REQUEST';
      throw err;
    }

    let base64Data = image;
    let mimeType = 'image/jpeg';
    if (base64Data.includes('base64,')) {
      const match = base64Data.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
      if (match) mimeType = match[1];
      base64Data = base64Data.split('base64,')[1];
    }

    const language = options.language || 'en';
    const contextCrop = options.context?.primaryCrop ? `Farmer's primary crop context: ${options.context.primaryCrop}.` : '';
    const prompt = `Analyze this plant leaf/crop image carefully. ${contextCrop}
Respond in language code: ${language}.
Never invent guaranteed chemical dosages; include safety precautions and advise consulting a local agricultural expert for confirmation.
Return ONLY a valid JSON object matching this schema:
{
  "crop": "Crop Name or Unknown",
  "observedSymptoms": ["symptom 1", "symptom 2"],
  "possibleConditions": ["Possible Condition 1"],
  "confidence": 85,
  "severity": "Low" | "Medium" | "High" | "Critical",
  "recommendations": ["Actionable IPM remedy with safety precautions"],
  "preventiveMeasures": ["Prevention step 1"],
  "expertRequired": false
}`;

    const contents = this.buildContents({
      userText: prompt,
      conversationHistory: options.conversationHistory || [],
      farmerContext: options.context || {},
      inlineImage: { mimeType, data: base64Data }
    });

    const parsed = await this.generateJSON(contents, {
      systemPrompt: AGRISAARTHI_SYSTEM_INSTRUCTIONS,
      temperature: 0.2,
      maxTokens: 1200,
      timeout: 30000
    });

    if (parsed) {
      return {
        ...parsed,
        diagnostics: {
          provider: 'Gemini',
          model: this.getModel()
        }
      };
    }

    const err = new Error('Unable to analyze the image right now. Please try uploading a clearer photo.');
    err.code = 'AI_SERVICE_UNAVAILABLE';
    throw err;
  }

  async translateText(text, targetLanguage) {
    const langNames = {
      en: 'English',
      ta: 'Tamil',
      hi: 'Hindi',
      te: 'Telugu',
      ml: 'Malayalam',
      kn: 'Kannada'
    };
    const targetName = langNames[targetLanguage] || targetLanguage;
    return this.generateText(
      `Translate the following agricultural text accurately and simply into ${targetName}. Return ONLY the translated text:\n\n${text}`,
      { systemPrompt: 'You are a translator for agricultural advisory text. Preserve all safety warnings accurately.', temperature: 0.1 }
    );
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

    const json = await this.generateJSON(prompt, { maxTokens: 600 });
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
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) {
      const err = new Error('Please enter your agricultural question.');
      err.code = 'AI_INVALID_REQUEST';
      throw err;
    }

    const contents = this.buildContents({
      userText: cleanQuery,
      conversationHistory,
      farmerContext,
      retrievedDocs
    });

    const structuredInstructions = `${AGRISAARTHI_SYSTEM_INSTRUCTIONS}

Language hint from UI (override whenever the farmer's own message uses a different language such as Tamil script or Tanglish): ${language}

Respond ONLY with a valid JSON object matching this exact schema:
{
  "domain": "Short topic label (e.g., Crop Cultivation, Soil Management, Plant Disease, Pest Control, Fertilizer, Irrigation, Seeds, Harvesting & Storage, Organic Farming, Livestock & Dairy, Agricultural Machinery, Government Schemes, Market Prices, Weather & Climate, General Agriculture, or Off-Topic)",
  "complexity": "Simple | Medium | Complex",
  "confidence": 0.85,
  "crop": "Crop name ONLY if mentioned by the farmer, otherwise null",
  "problem": "Short 1-line summary of the farmer's question",
  "reason": "Brief context or underlying cause (do not invent unreported farm facts)",
  "solution": "Complete, practical, step-by-step farmer-friendly answer in the farmer's own language (Tamil script, Tanglish, English, Hindi, Telugu, Kannada, Malayalam, etc.). Include safety precautions for chemicals, state what cannot be verified live, and include 1-3 follow-up questions if details are missing.",
  "steps": ["Clear actionable step 1", "Clear actionable step 2"],
  "prevention": "Preventive or best-practice advice, or null if not applicable",
  "expertRequired": false,
  "answer": "Same complete helpful answer as solution, written naturally in the farmer's language"
}`;

    const json = await this.generateJSON(contents, {
      systemPrompt: structuredInstructions,
      temperature: 0.35,
      maxTokens: 2048
    });

    if (json && (json.answer || json.solution)) {
      const finalAnswer = String(json.answer || json.solution).trim();
      return {
        domain: json.domain || 'General Agriculture',
        complexity: ['Simple', 'Medium', 'Complex'].includes(json.complexity) ? json.complexity : 'Simple',
        confidence: typeof json.confidence === 'number' ? json.confidence : 0.85,
        crop: json.crop || null,
        problem: json.problem || cleanQuery,
        reason: json.reason || 'Farmer agricultural inquiry',
        solution: String(json.solution || finalAnswer).trim(),
        steps: Array.isArray(json.steps) ? json.steps : [],
        prevention: json.prevention || null,
        expertRequired: Boolean(json.expertRequired),
        answer: finalAnswer
      };
    }

    // Safe Gemini text fallback (keeps full system instructions + conversation context)
    const directAnswer = (await this.generateText(contents, {
      systemPrompt: AGRISAARTHI_SYSTEM_INSTRUCTIONS,
      temperature: 0.4,
      maxTokens: 1500
    })).trim();

    if (!directAnswer) {
      const err = new Error('AI assistant could not generate a response. Please try again.');
      err.code = 'AI_SERVICE_UNAVAILABLE';
      throw err;
    }

    return {
      domain: 'General Agriculture',
      complexity: 'Simple',
      confidence: 0.85,
      crop: null,
      problem: cleanQuery,
      reason: 'Farmer agricultural inquiry',
      solution: directAnswer,
      steps: [],
      prevention: null,
      expertRequired: false,
      answer: directAnswer
    };
  }

  async generateRAGAnswer(query, retrievedDocs = [], farmerContext = {}, options = {}) {
    return this.generateStructuredAdvisory({
      query,
      language: options.language || 'en',
      farmerContext,
      retrievedDocs,
      conversationHistory: options.conversationHistory || []
    });
  }

  async identifyPlantImages(photos = [], options = {}) {
    if (!Array.isArray(photos) || photos.length === 0) {
      const err = new Error('At least one plant or flower photograph is required.');
      err.code = 'AI_INVALID_REQUEST';
      throw err;
    }

    const language = options.language || 'en';
    const notes = String(options.notes || '').trim().slice(0, 500);
    const langLabels = {
      en: 'English',
      ta: 'Tamil (தமிழ்)',
      te: 'Telugu (తెలుగు)',
      kn: 'Kannada (ಕನ್ನಡ)',
      ml: 'Malayalam (മലയാളം)',
      hi: 'Hindi (हिन्दी)',
      tanglish: 'Tanglish (Tamil written in English letters)'
    };
    const langLabel = langLabels[language] || 'English';

    const prompt = `You are a careful South Indian botanical & floriculture identification assistant.
Analyze the provided ${photos.length} photograph(s) of the SAME plant/flower.
${notes ? `Farmer note: "${notes}"` : ''}

Strict scientific honesty rules:
1. Identify the flower/plant common name and scientific name if visually supported.
2. NEVER confidently claim a specific variety (e.g., Madurai Malli vs Gundumalli, or Arka Prajwal vs another tuberose) unless the photographs clearly show distinguishing variety-level traits. If uncertain, set "varietyDistinguishable": false, "varietyGuess": null, and "varietyConfidence": 0.
3. Give honest calibrated confidence scores (0-100). If blurry, dark, distant, occluded, or not a plant, give low confidence (<60) and set "needsMorePhotos": true.
4. Provide 1-3 alternative possible identifications when applicable.
5. Write "explanation", "followUpPrompt", and "requestedPhotos" in simple farmer-friendly language using: ${langLabel}.
6. Never claim 100% laboratory certainty.

Return ONLY a valid JSON object matching this exact schema:
{
  "isPlant": true,
  "imageQuality": "Good" | "Poor" | "Blurry" | "Dark" | "NotAPlant",
  "flowerName": "Common flower/plant name or Unknown",
  "plantName": "Plant name or Unknown",
  "scientificName": "Latin binomial or Unknown",
  "plantFamily": "Botanical family name or Unknown",
  "plantCategory": "jasmine | rose | marigold | loose_flower | cut_flower | aquatic | ornamental | other | unknown",
  "speciesConfidence": 0,
  "varietyDistinguishable": false,
  "varietyGuess": null,
  "varietyConfidence": 0,
  "alternatives": [
    { "name": "Alternative name", "scientificName": "Latin name or null", "reason": "Why it could match" }
  ],
  "observedParts": ["flower", "leaf"],
  "explanation": "Simple farmer-friendly explanation in ${langLabel}",
  "needsMorePhotos": false,
  "requestedPhotos": ["Open flower close-up in daylight"],
  "followUpPrompt": "Polite request for additional photos or null"
}`;

    const inlineImages = photos.map(p => ({
      mimeType: p.mimeType,
      data: p.data,
      part: p.part || 'unknown'
    }));

    const contents = this.buildContents({
      userText: prompt,
      inlineImages
    });

    const parsed = await this.generateJSON(contents, {
      systemPrompt: AGRISAARTHI_SYSTEM_INSTRUCTIONS,
      temperature: 0.2,
      maxTokens: 1400,
      timeout: 35000
    });

    if (parsed && typeof parsed === 'object') {
      return {
        ...parsed,
        diagnostics: {
          provider: 'Gemini',
          model: this.getModel()
        }
      };
    }

    const err = new Error('Unable to identify the plant right now. Please try uploading clearer photographs.');
    err.code = 'AI_SERVICE_UNAVAILABLE';
    throw err;
  }

  async diagnosePlantImages(photos = [], options = {}) {
    if (!Array.isArray(photos) || photos.length === 0) {
      const err = new Error('At least one photograph is required for plant health assessment.');
      err.code = 'AI_INVALID_REQUEST';
      throw err;
    }

    const language = options.language || 'en';
    const plantName = String(options.plantName || '').trim();
    const answers = options.answers || {};
    const langLabels = {
      en: 'English', ta: 'Tamil (தமிழ்)', te: 'Telugu (తెలుగు)',
      kn: 'Kannada (ಕನ್ನಡ)', ml: 'Malayalam (മലയാളം)', hi: 'Hindi (हिन्दी)',
      tanglish: 'Tanglish (Tamil written in English letters)'
    };
    const langLabel = langLabels[language] || 'English';

    const answerLines = [];
    const duration = answers.startedWhen || answers.duration;
    const affectedPart = answers.affectedPart || answers.wholePlantAffected;
    const spreading = answers.spreadPattern || answers.isSpreading;
    const irrigation = answers.irrigationFreq || answers.irrigationRegular;
    const weather = answers.recentWeather;
    const priorTreatment = answers.recentSprays || answers.previousTreatment;
    if (duration) answerLines.push(`Symptom duration / started: ${String(duration).slice(0, 200)}`);
    if (affectedPart) answerLines.push(`Affected plant parts: ${String(affectedPart).slice(0, 200)}`);
    if (weather) answerLines.push(`Recent weather / rain / humidity: ${String(weather).slice(0, 200)}`);
    if (spreading) answerLines.push(`Spreading pattern: ${String(spreading).slice(0, 200)}`);
    if (irrigation) answerLines.push(`Watering / drainage condition: ${String(irrigation).slice(0, 200)}`);
    if (answers.lastFertilizer) answerLines.push(`Last fertilizer applied: ${String(answers.lastFertilizer).slice(0, 200)}`);
    if (answers.plantAge) answerLines.push(`Plant age / stage: ${String(answers.plantAge).slice(0, 200)}`);
    if (priorTreatment) answerLines.push(`Recent sprays / treatments: ${String(priorTreatment).slice(0, 200)}`);

    const prompt = `You are a careful agricultural plant health advisor specializing in South Indian flowers.
Assess the provided ${photos.length} photograph(s) for possible fungal, bacterial, viral, pest, nutrient deficiency, water stress, or heat stress issues.
${plantName ? `Farmer-indicated / identified plant: ${plantName}` : ''}
${answerLines.length > 0 ? `Farmer follow-up details:\n${answerLines.join('\n')}` : 'No follow-up symptom details provided yet.'}

Strict scientific safety rules:
1. NEVER present an uncertain visual assessment as a confirmed diagnosis. Always describe it as a "possible" issue requiring expert/lab confirmation when uncertain.
2. NEVER invent pesticide/fungicide chemical dosages or unsafe tank mixtures. Prioritize cultural, sanitation, physical, biological, and Integrated Pest Management (IPM) steps first.
3. For any chemical mention, advise checking CIBRC-registered labels, waiting periods, PPE, and local KVK/horticulture officer guidance.
4. Ask relevant follow-up questions if details are missing.
5. Write human-readable fields clearly in: ${langLabel}.

Return ONLY a valid JSON object matching this schema:
{
  "plantName": "Plant name or Unknown",
  "imageQuality": "Good" | "Poor" | "Blurry" | "Dark" | "NotAPlant",
  "isHealthyLooking": false,
  "possibleProblem": "Possible issue name or Healthy-looking",
  "issueType": "fungal | bacterial | viral | pest | nutrient_deficiency | water_stress | heat_stress | healthy | inconclusive",
  "confidence": 0,
  "severity": "Low" | "Moderate" | "High" | "Uncertain",
  "observedSymptoms": ["Visible symptom 1"],
  "likelyCauses": ["Likely contributing factor"],
  "immediateActions": ["Safe immediate cultural/sanitation action"],
  "preventiveActions": ["Preventive step"],
  "treatmentOptions": [
    { "type": "cultural | biological | ipm | chemical_note", "summary": "Actionable guidance without invented dosages" }
  ],
  "monitoringNotes": ["What to observe over the next 3-7 days"],
  "followUpQuestions": ["Question for farmer if details missing"],
  "needsExpertConfirmation": true
}`;

    const inlineImages = photos.map(p => ({ mimeType: p.mimeType, data: p.data, part: p.part || 'unknown' }));
    const contents = this.buildContents({ userText: prompt, inlineImages });
    const parsed = await this.generateJSON(contents, {
      systemPrompt: AGRISAARTHI_SYSTEM_INSTRUCTIONS,
      temperature: 0.2,
      maxTokens: 1600,
      timeout: 35000
    });

    if (parsed && typeof parsed === 'object') {
      return {
        ...parsed,
        diagnostics: { provider: 'Gemini', model: this.getModel() }
      };
    }

    const err = new Error('Unable to analyze plant health right now. Please try uploading clearer photographs.');
    err.code = 'AI_SERVICE_UNAVAILABLE';
    throw err;
  }

  async analyzeMultimodal({ text = '', image = '', options = {} }) {
    if (image) {
      return this.analyzeImage(image, options);
    }
    return this.generateText(text, options);
  }
}
