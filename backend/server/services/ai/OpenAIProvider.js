/**
 * OpenAIProvider.js
 * Production-Ready OpenAI Provider using the official OpenAI Node.js SDK & Responses API.
 * Reads OPENAI_API_KEY exclusively from server-side environment variables.
 * Supports natural-language general agriculture Q&A in English, Tamil, Tanglish,
 * Malayalam, Telugu, Hindi, and Kannada with conversation context and strict safety rules.
 */

import OpenAI from 'openai';
import { AIProvider } from './AIProvider.js';

export const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini';

export function formatFarmerContext(profile = {}) {
  const district = (profile.district || '').trim();
  let state = (profile.state || '').trim();

  if (state.endsWith('KeralaKerala')) {
    state = 'Kerala';
  } else if (state.includes('Kerala')) {
    state = 'Kerala';
  }

  let locationStr = '';
  if (district && state) {
    if (district.toLowerCase().includes(state.toLowerCase())) {
      locationStr = district;
    } else {
      locationStr = `${district}, ${state}`;
    }
  } else {
    locationStr = district || state || '';
  }

  return {
    farmerName: (profile.fullName || profile.name || profile.userName || 'Farmer').trim(),
    crop: (profile.primaryCrop || profile.crop || '').trim(),
    location: locationStr,
    district: district || '',
    state: state || '',
    soil: (profile.soilType || profile.soil || '').trim(),
    irrigation: (profile.irrigationType || profile.irrigation || '').trim(),
    farmSize: (profile.farmSize || '').trim() ? `${profile.farmSize} acres` : ''
  };
}

export const AGRISAARTHI_SYSTEM_INSTRUCTIONS = `You are AgriSaarthi AI, a helpful, practical, general-purpose agricultural assistant for farmers.

SCOPE:
Answer ANY agriculture-related question in natural language, including (but never limited to):
- Crop cultivation and crop selection
- Soil types, soil health, and soil preparation
- Plant diseases and symptoms
- Pest identification and integrated pest management (IPM)
- Fertilizers, organic inputs, and nutrient deficiencies
- Irrigation and water management
- Seeds, nurseries, and sowing methods
- Harvesting, drying, and post-harvest storage
- Organic and natural farming
- Livestock, poultry, and dairy farming
- Agricultural machinery and tools
- Government schemes and subsidies (general guidance)
- Agricultural marketing and market trends
- Climate and weather-related farming advice
- Any new or unexpected farming question

OFF-TOPIC RULE:
If the user asks something completely unrelated to agriculture or farming (for example coding, movies, or homework), politely explain in the user's language that AgriSaarthi is primarily an agricultural assistant and invite them to ask a farming question.

LANGUAGE & TONE:
- Automatically detect the user's input language and script from their message.
- Understand Tamil script (தமிழ்), Tanglish (Tamil written using English letters, e.g. "thakkali ilai manjal agudhu enna seiyalam"), English, Malayalam, Telugu, Hindi, and Kannada.
- Always respond in the SAME language/style the farmer used (if they write Tanglish, reply in clear, easy-to-read Tanglish; if Tamil script, reply in simple Tamil; if English, reply in simple English).
- Use simple, practical, step-by-step language farmers can immediately understand. Avoid unnecessarily technical jargon.

STRICT SAFETY & ACCURACY RULES:
1. NEVER invent or fabricate specific pesticide dosages, chemical dilution rates, fertilizer quantities, live market prices, live weather forecasts, or exact government scheme eligibility/payout figures.
2. Whenever discussing chemical pesticides, fungicides, or herbicides, ALWAYS include safety precautions (protective gear, wind direction, waiting period before harvest, keeping away from children/livestock) and advise checking the product label and consulting a local agricultural officer / Krishi Vigyan Kendra (KVK) / Krishi Bhavan for exact dosage.
3. Clearly state when live or location-specific information (such as today's mandi price, live weather, or latest scheme rules) cannot be verified in real time.
4. When important details are missing (such as crop name, location/district, soil type, or crop growth stage), still give helpful general guidance AND ask 1–3 concise follow-up questions so you can tailor advice further.
5. Never invent facts about the farmer's farm that were not provided in their message or profile context.`;

export class OpenAIProvider extends AIProvider {
  constructor() {
    super('OpenAI');
    this._client = null;
    this._clientKey = null;
  }

  getApiKey() {
    const raw = (process.env.OPENAI_API_KEY || '').trim();
    if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
      return raw.slice(1, -1).trim();
    }
    return raw;
  }

  isAvailable() {
    const key = this.getApiKey();
    return Boolean(key && !key.startsWith('YOUR_') && !key.startsWith('sk-placeholder') && key.length >= 20);
  }

  getModel() {
    return (process.env.OPENAI_MODEL || process.env.AI_MODEL || DEFAULT_OPENAI_MODEL).trim();
  }

  getClient() {
    if (!this.isAvailable()) {
      const err = new Error('AI assistant is temporarily unavailable.');
      err.code = 'AI_NOT_CONFIGURED';
      throw err;
    }
    const key = this.getApiKey();
    if (!this._client || this._clientKey !== key) {
      this._client = new OpenAI({ apiKey: key, timeout: 25000, maxRetries: 2 });
      this._clientKey = key;
    }
    return this._client;
  }

  handleOpenAIError(error) {
    if (error?.code === 'AI_NOT_CONFIGURED') return error;

    const status = error?.status || error?.response?.status;
    const errCode = String(error?.code || error?.error?.code || '').toLowerCase();
    const rawMsg = String(error?.message || '').toLowerCase();

    if (status === 401 || status === 403 || errCode === 'invalid_api_key' || rawMsg.includes('api key')) {
      const err = new Error('AI assistant authentication failed. Please contact the administrator.');
      err.code = 'AI_AUTHENTICATION_ERROR';
      return err;
    }
    if (status === 429) {
      if (
        errCode === 'insufficient_quota' ||
        errCode === 'billing_hard_limit_reached' ||
        rawMsg.includes('quota') ||
        rawMsg.includes('billing') ||
        rawMsg.includes('insufficient')
      ) {
        const err = new Error('AI Advisory Temporarily Unavailable. Our AI advisory service has reached its usage limit. Please try again later.');
        err.code = 'AI_QUOTA_EXCEEDED';
        return err;
      }
      const err = new Error('Too many AI requests right now. Please wait a moment and try again.');
      err.code = 'AI_RATE_LIMITED';
      return err;
    }
    if (status === 400) {
      const err = new Error('Unable to process that request. Please rephrase your question and try again.');
      err.code = 'AI_INVALID_REQUEST';
      return err;
    }
    if (rawMsg.includes('timeout') || rawMsg.includes('abort')) {
      const err = new Error('The AI assistant took too long to respond. Please try again.');
      err.code = 'AI_SERVICE_UNAVAILABLE';
      return err;
    }

    const err = new Error('AI assistant is temporarily unavailable. Please try again later.');
    err.code = 'AI_SERVICE_UNAVAILABLE';
    return err;
  }

  buildConversationInput({ userText, conversationHistory = [], farmerContext = {}, retrievedDocs = [], image = null }) {
    const input = [];

    // Include bounded recent conversation history for follow-up context
    const recentHistory = Array.isArray(conversationHistory) ? conversationHistory.slice(-10) : [];
    for (const msg of recentHistory) {
      if (!msg || typeof msg.content !== 'string' || !msg.content.trim()) continue;
      const role = msg.role === 'assistant' ? 'assistant' : 'user';
      input.push({
        role,
        content: msg.content.trim().slice(0, 2000)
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

    const combinedText = parts.join('\n\n');

    if (image) {
      let imageUrl = image;
      if (!imageUrl.startsWith('data:') && !imageUrl.startsWith('http')) {
        imageUrl = `data:image/jpeg;base64,${image}`;
      }
      input.push({
        role: 'user',
        content: [
          { type: 'input_text', text: combinedText },
          { type: 'input_image', image_url: imageUrl, detail: 'low' }
        ]
      });
    } else {
      input.push({ role: 'user', content: combinedText });
    }

    return input;
  }

  /**
   * Core Responses API text call.
   */
  async generateText(prompt, options = {}) {
    const client = this.getClient();
    const model = options.model || this.getModel();
    const startTime = Date.now();

    try {
      const response = await client.responses.create({
        model,
        instructions: options.systemPrompt || AGRISAARTHI_SYSTEM_INSTRUCTIONS,
        input: Array.isArray(prompt) ? prompt : String(prompt || ''),
        temperature: options.temperature !== undefined ? options.temperature : 0.4,
        max_output_tokens: options.maxTokens || 1200
      });

      const outputText = (response.output_text || '').trim();
      console.log(`[OpenAIProvider] Responses API ok | model=${model} | durationMs=${Date.now() - startTime}`);
      return outputText;
    } catch (err) {
      console.error(`[OpenAIProvider] Responses API error | model=${model} | status=${err?.status || 'n/a'} | code=${err?.code || err?.error?.code || 'n/a'}`);
      throw this.handleOpenAIError(err);
    }
  }

  async generateJSON(prompt, options = {}) {
    const instructions = `${options.systemPrompt || AGRISAARTHI_SYSTEM_INSTRUCTIONS}\n\nReturn ONLY a single valid JSON object. Do not wrap in markdown code fences or add commentary outside the JSON.`;
    const text = await this.generateText(prompt, {
      ...options,
      systemPrompt: instructions,
      temperature: options.temperature !== undefined ? options.temperature : 0.2
    });

    try {
      const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
      return JSON.parse(cleaned);
    } catch {
      return null;
    }
  }

  /**
   * General-purpose natural language agriculture advisory via OpenAI Responses API.
   * Preserves conversation context, Tamil/English/Tanglish mirroring, and strict safety rules.
   */
  async generateStructuredAdvisory({ query, language = 'en', farmerContext = {}, retrievedDocs = [], conversationHistory = [] }) {
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) {
      const err = new Error('Please enter your agricultural question.');
      err.code = 'AI_INVALID_REQUEST';
      throw err;
    }

    const input = this.buildConversationInput({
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
  "solution": "Complete, practical, step-by-step farmer-friendly answer in the farmer's own language (Tamil script, Tanglish, English, etc.). Include safety precautions for chemicals, state what cannot be verified live, and include 1-3 follow-up questions if details are missing.",
  "steps": ["Clear actionable step 1", "Clear actionable step 2"],
  "prevention": "Preventive or best-practice advice, or null if not applicable",
  "expertRequired": false,
  "answer": "Same complete helpful answer as solution, written naturally in the farmer's language"
}`;

    const json = await this.generateJSON(input, {
      systemPrompt: structuredInstructions,
      temperature: 0.35,
      maxTokens: 1400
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

    // Safe Responses API text fallback (keeps full system instructions + conversation context)
    const directAnswer = await this.generateText(input, {
      systemPrompt: AGRISAARTHI_SYSTEM_INSTRUCTIONS,
      temperature: 0.4,
      maxTokens: 1200
    });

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

  async analyzeImage(image, options = {}) {
    if (!image) {
      const err = new Error('Image data is required for plant analysis.');
      err.code = 'AI_INVALID_REQUEST';
      throw err;
    }

    const language = options.language || 'en';
    const contextCrop = options.context?.primaryCrop ? `Farmer's primary crop context: ${options.context.primaryCrop}.` : '';
    const promptText = `Analyze this crop or plant image carefully. ${contextCrop}
Respond in language code: ${language}.
Never invent guaranteed chemical dosages; include safety precautions and advise consulting a local agricultural expert for confirmation.
Return ONLY valid JSON:
{
  "domain": "Disease Control",
  "complexity": "Medium",
  "confidence": 0.80,
  "crop": "Crop name or Unknown",
  "problem": "Observed condition or symptom",
  "reason": "Possible pathogen or environmental stress",
  "solution": "Practical IPM recommendation with safety precautions",
  "steps": ["Step 1", "Step 2"],
  "prevention": "Preventive practice",
  "expertRequired": false,
  "answer": "Farmer-friendly explanation"
}`;

    const input = this.buildConversationInput({
      userText: promptText,
      conversationHistory: options.conversationHistory || [],
      farmerContext: options.context || {},
      image
    });

    const parsed = await this.generateJSON(input, {
      systemPrompt: AGRISAARTHI_SYSTEM_INSTRUCTIONS,
      temperature: 0.2,
      maxTokens: 1000
    });

    if (parsed) {
      const conf = typeof parsed.confidence === 'number'
        ? (parsed.confidence <= 1 ? Math.round(parsed.confidence * 100) : Math.round(parsed.confidence))
        : 75;
      return {
        ...parsed,
        confidence: conf,
        observedSymptoms: parsed.observedSymptoms || (parsed.problem ? [parsed.problem] : ['Visual observation from uploaded image']),
        possibleConditions: parsed.possibleConditions || (parsed.problem ? [parsed.problem] : ['Needs closer inspection']),
        recommendations: parsed.steps || (parsed.solution ? [parsed.solution] : []),
        preventiveMeasures: parsed.prevention ? [parsed.prevention] : [],
        diagnostics: {
          provider: 'openai',
          model: this.getModel()
        }
      };
    }

    const err = new Error('Unable to analyze the image right now. Please try uploading a clearer photo.');
    err.code = 'AI_SERVICE_UNAVAILABLE';
    throw err;
  }

  async classifyQuery(query, options = {}) {
    const cleanQuery = String(query || '').trim();
    if (!cleanQuery) {
      return {
        domain: 'AGRICULTURE',
        category: 'GENERAL_AGRICULTURE',
        specialization: 'General Agriculture',
        intent: 'General Inquiry',
        complexity: 'LOW',
        confidence: 0.8,
        requiresExpert: false
      };
    }

    const json = await this.generateJSON(
      `Classify this farmer message (supports English, Tamil, Tanglish, Malayalam, Telugu, Hindi, Kannada): "${cleanQuery}"
Return JSON:
{
  "domain": "AGRICULTURE" | "OFF_TOPIC",
  "category": "CROP_CULTIVATION" | "SOIL_MANAGEMENT" | "CROP_DISEASE" | "PEST_CONTROL" | "FERTILIZER" | "IRRIGATION" | "SEEDS" | "HARVESTING" | "ORGANIC_FARMING" | "LIVESTOCK_DAIRY" | "MACHINERY" | "GOVERNMENT_SCHEME" | "MARKET" | "WEATHER" | "GENERAL_AGRICULTURE" | "OFF_TOPIC",
  "specialization": "Short specialist label",
  "intent": "Short intent",
  "complexity": "LOW" | "MEDIUM" | "HIGH",
  "confidence": 0.85,
  "requiresExpert": false
}`,
      { systemPrompt: 'You are an agricultural query classifier. Never invent facts.', temperature: 0.1, maxTokens: 300 }
    );

    if (json && json.category) return json;
    return {
      domain: 'AGRICULTURE',
      category: 'GENERAL_AGRICULTURE',
      specialization: 'General Agriculture',
      intent: 'Agronomic Guidance',
      complexity: 'MEDIUM',
      confidence: 0.8,
      requiresExpert: false
    };
  }

  async translateText(text, targetLanguage) {
    const langNames = { en: 'English', ta: 'Tamil', hi: 'Hindi', te: 'Telugu', ml: 'Malayalam', kn: 'Kannada' };
    const targetName = langNames[targetLanguage] || targetLanguage;
    return this.generateText(
      `Translate the following agricultural text accurately and simply into ${targetName}. Return ONLY the translated text:\n\n${text}`,
      { systemPrompt: 'You are a translator for agricultural advisory text. Preserve all safety warnings accurately.', temperature: 0.1 }
    );
  }

  async generateExpertBrief(farmerData = {}, queryData = {}, aiAnalysis = '') {
    const prompt = `Synthesize a concise triage brief for a human agricultural specialist:
Farmer Name: ${farmerData.name || 'Farmer'}
District: ${farmerData.district || 'Not specified'}
Crop: ${farmerData.primaryCrop || 'Not specified'}
Question: "${queryData.query || queryData.question || 'N/A'}"
AI Analysis: "${aiAnalysis || 'N/A'}"

Return JSON:
{
  "summary": "Brief summary",
  "suspectedIssue": "Identified problem",
  "informationNeeded": ["Crop age", "Recent rainfall", "Photos"],
  "urgency": "Low | Medium | High"
}`;

    const json = await this.generateJSON(prompt, {
      systemPrompt: 'You are an agricultural triage assistant. Do not invent facts.',
      temperature: 0.2,
      maxTokens: 500
    });
    if (json && json.summary) return json;

    return {
      summary: `Triage brief for inquiry in ${farmerData.district || 'unspecified location'}.`,
      suspectedIssue: queryData.query || 'Crop health inquiry',
      informationNeeded: ['Crop age', 'Soil type', 'Field photos'],
      urgency: 'Medium'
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

  async analyzeMultimodal({ text = '', image = '', options = {} }) {
    if (image) {
      return this.analyzeImage(image, options);
    }
    return this.generateText(text, options);
  }
}
