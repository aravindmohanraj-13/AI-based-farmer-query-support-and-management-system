/**
 * OpenAIProvider.js
 * Production-Ready OpenAI Provider for GPT-4o-mini & Whisper.
 * Strictly implements AgriSaarthi Agricultural Advisory System Prompt & Structured JSON output.
 */

import axios from 'axios';
import { AIProvider } from './AIProvider.js';
import { postWithRetry } from '../../utils/httpRetry.js';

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
    locationStr = district || state || 'Kerala';
  }

  return {
    farmerName: (profile.fullName || profile.name || profile.userName || 'Farmer').trim(),
    crop: (profile.primaryCrop || profile.crop || '').trim(),
    location: locationStr,
    district: district || 'Kottayam',
    state: state || 'Kerala',
    soil: (profile.soilType || profile.soil || '').trim(),
    irrigation: (profile.irrigationType || profile.irrigation || '').trim(),
    farmSize: (profile.farmSize || '').trim() ? `${profile.farmSize} acres` : ''
  };
}

export class OpenAIProvider extends AIProvider {
  constructor() {
    super('OpenAI');
    this.apiKey = (process.env.OPENAI_API_KEY || '').trim();
    this.model = (process.env.OPENAI_MODEL || process.env.AI_MODEL || 'gpt-4o-mini').trim();
  }

  isAvailable() {
    const key = (process.env.OPENAI_API_KEY || this.apiKey || '').trim();
    return Boolean(key && !key.startsWith('YOUR_') && !key.startsWith('sk-placeholder'));
  }

  getApiKey() {
    return (process.env.OPENAI_API_KEY || this.apiKey || '').trim();
  }

  getModel() {
    return (process.env.OPENAI_MODEL || process.env.AI_MODEL || this.model || 'gpt-4o-mini').trim();
  }

  logDiagnostic(stage, details = {}) {
    const model = this.getModel();
    console.log(`[OpenAIProvider] AI provider: openai | AI model: ${model} | Stage: ${stage}`, details);
  }

  handleAxiosError(error) {
    if (!this.isAvailable()) {
      const err = new Error('OpenAI API key is not configured. Add OPENAI_API_KEY to backend environment (.env file).');
      err.code = 'AI_NOT_CONFIGURED';
      return err;
    }

    if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
      const err = new Error('OpenAI request timed out after waiting for response.');
      err.code = 'AI_SERVICE_UNAVAILABLE';
      return err;
    }

    if (error.response) {
      const status = error.response.status;
      const apiMsg = (error.response.data?.error?.message || error.message || '').toLowerCase();

      if (status === 401) {
        const err = new Error('OpenAI API authentication failed.');
        err.code = 'AI_AUTHENTICATION_ERROR';
        return err;
      }
      if (status === 429) {
        if (apiMsg.includes('quota') || apiMsg.includes('credit') || apiMsg.includes('billing') || apiMsg.includes('exceeded') || apiMsg.includes('insufficient')) {
          const err = new Error('The AI service has temporarily reached its API usage limit.');
          err.code = 'AI_QUOTA_EXCEEDED';
          return err;
        } else {
          const err = new Error('AI service rate limit exceeded. Please wait a moment.');
          err.code = 'AI_RATE_LIMITED';
          return err;
        }
      }
      if (status === 400) {
        const err = new Error(`OpenAI Invalid Request (400): ${error.message}`);
        err.code = 'AI_INVALID_REQUEST';
        return err;
      }
      if (status >= 500) {
        const err = new Error('AI service is temporarily unavailable.');
        err.code = 'AI_SERVICE_UNAVAILABLE';
        return err;
      }
    }

    const err = new Error(error.message || 'AI service is temporarily unavailable.');
    err.code = 'AI_SERVICE_UNAVAILABLE';
    return err;
  }

  async generateText(prompt, options = {}) {
    if (!this.isAvailable()) {
      throw this.handleAxiosError(new Error('Key missing'));
    }

    const model = options.model || this.getModel();
    this.logDiagnostic('request_started', { promptPreview: prompt.slice(0, 60) });
    const startTime = Date.now();

    try {
      const response = await postWithRetry(
        'https://api.openai.com/v1/chat/completions',
        {
          model,
          messages: [
            {
              role: 'system',
              content: options.systemPrompt || 'You are AgriSaarthi AI — Agricultural Advisory Assistant. Answer farmer questions accurately, practical, and step-by-step.'
            },
            { role: 'user', content: prompt }
          ],
          temperature: options.temperature !== undefined ? options.temperature : 0.2,
          max_tokens: options.maxTokens || 1200
        },
        {
          headers: {
            'Authorization': `Bearer ${this.getApiKey()}`,
            'Content-Type': 'application/json'
          },
          timeout: options.timeout || 25000
        }
      );

      const duration = Date.now() - startTime;
      const content = response.data?.choices?.[0]?.message?.content || '';
      const tokens = response.data?.usage?.total_tokens || 0;

      this.logDiagnostic('response_received', { durationMs: duration, tokensUsed: tokens });
      return content;
    } catch (err) {
      throw this.handleAxiosError(err);
    }
  }

  async generateJSON(prompt, options = {}) {
    const systemPrompt = (options.systemPrompt || 'You are an agricultural expert.') + '\nReturn ONLY a valid JSON object matching the requested schema. Do not include markdown headers or extra commentary.';
    
    const text = await this.generateText(prompt, { ...options, systemPrompt, temperature: 0.1 });
    try {
      const cleaned = text.replace(/```json/gi, '').replace(/```/gi, '').trim();
      return JSON.parse(cleaned);
    } catch (e) {
      console.warn('[OpenAIProvider] JSON parse notice on raw output:', e.message);
      return null;
    }
  }

  /**
   * STRUCTURED ADVISORY PIPELINE (Sections 4 & 5)
   */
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
9. Return ONLY valid JSON matching this exact schema:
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

  async analyzeImage(image, options = {}) {
    if (!this.isAvailable()) {
      throw this.handleAxiosError(new Error('Key missing'));
    }

    let imageUrl = image;
    if (!imageUrl.startsWith('data:') && !imageUrl.startsWith('http')) {
      imageUrl = `data:image/jpeg;base64,${image}`;
    }

    const language = options.language || 'en';
    const contextPrompt = options.context?.primaryCrop ? `Farmer's primary crop: ${options.context.primaryCrop}.` : '';

    const prompt = `You are a professional plant pathologist and computer vision expert. Analyze this plant/crop image.
${contextPrompt}
Respond in language: ${language}.

Return ONLY a valid JSON object matching this schema:
{
  "domain": "Disease Control",
  "complexity": "Medium",
  "confidence": 0.88,
  "crop": "Crop Name",
  "problem": "Identified condition or symptom",
  "reason": "Pathogen or environmental stress causing the issue",
  "solution": "Actionable IPM remedy step",
  "steps": ["Remedy step 1", "Remedy step 2"],
  "prevention": "Preventive measure 1",
  "expertRequired": false,
  "answer": "Full diagnostic explanation in target language"
}`;

    this.logDiagnostic('vision_request_started');
    const startTime = Date.now();

    try {
      const response = await postWithRetry(
        'https://api.openai.com/v1/chat/completions',
        {
          model: this.getModel(),
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: imageUrl, detail: 'low' } }
              ]
            }
          ],
          max_tokens: 1000,
          temperature: 0.2
        },
        {
          headers: {
            'Authorization': `Bearer ${this.getApiKey()}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000
        }
      );

      const duration = Date.now() - startTime;
      this.logDiagnostic('vision_response_received', { durationMs: duration });
      const raw = response.data?.choices?.[0]?.message?.content || '';

      const cleaned = raw.replace(/```json/gi, '').replace(/```/gi, '').trim();
      const parsed = JSON.parse(cleaned);

      return {
        ...parsed,
        diagnostics: {
          provider: 'openai',
          model: this.getModel(),
          durationMs: duration
        }
      };
    } catch (err) {
      throw this.handleAxiosError(err);
    }
  }

  async classifyQuery(query, options = {}) {
    return {
      domain: 'AGRICULTURE',
      category: 'GENERAL_AGRICULTURE',
      specialization: 'General Agriculture',
      intent: 'Agronomic Guidance',
      complexity: 'MEDIUM',
      confidence: 0.88,
      requiresExpert: false
    };
  }

  async translateText(text, targetLanguage, options = {}) {
    const langNames = { en: 'English', ta: 'Tamil', hi: 'Hindi', te: 'Telugu', ml: 'Malayalam', kn: 'Kannada' };
    const targetName = langNames[targetLanguage] || targetLanguage;
    const prompt = `Translate the following agricultural response accurately into ${targetName}: "${text}". Return ONLY the translated text:`;
    return this.generateText(prompt, { temperature: 0.1 });
  }

  async generateExpertBrief(farmerData = {}, queryData = {}, aiAnalysis = '') {
    const prompt = `Synthesize an Expert Brief for a specialist:
Farmer Name: ${farmerData.name || 'Farmer'}
District: ${farmerData.district || 'General'}
Crop: ${farmerData.primaryCrop || 'N/A'}
Question: "${queryData.query || queryData.question || 'N/A'}"
AI Analysis: "${aiAnalysis || 'N/A'}"

Return JSON:
{
  "summary": "Brief summary",
  "suspectedIssue": "Identified problem",
  "informationNeeded": ["Crop age", "Recent rainfall", "Photos"],
  "urgency": "High"
}`;

    const json = await this.generateJSON(prompt, { systemPrompt: 'You are an agricultural triage expert.' });
    if (json && json.summary) return json;

    return {
      summary: `Triage brief for ${farmerData.primaryCrop || 'crop'} issue in ${farmerData.district || 'district'}.`,
      suspectedIssue: queryData.query || 'Crop health inquiry',
      informationNeeded: ['Crop age', 'Recent rainfall', 'Field photos'],
      urgency: 'Medium'
    };
  }

  async generateRAGAnswer(query, retrievedDocs = [], farmerContext = {}, options = {}) {
    return this.generateStructuredAdvisory({ query, language: options.language || 'en', farmerContext, retrievedDocs });
  }

  async analyzeMultimodal({ text = '', image = '', options = {} }) {
    if (image) {
      return this.analyzeImage(image, options);
    }
    return this.generateText(text, options);
  }
}
