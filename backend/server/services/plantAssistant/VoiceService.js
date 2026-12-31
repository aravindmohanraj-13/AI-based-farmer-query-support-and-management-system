/**
 * VoiceService.js
 * Production-Ready Deep-Learning Speech Recognition (STT) & Speech Synthesis (TTS) Engine.
 * 
 * Pipeline:
 * Audio Stream (WebM/WAV/MP3/M4A/OGG) 
 *   -> Audio Validation & Preprocessing 
 *   -> Silence & Noise Filter 
 *   -> Deep-Learning Speech Recognition Transformer (Whisper-1) 
 *   -> Language Identification (ta, hi, en, te, ml, kn)
 *   -> Confidence Scoring & Structured Metadata
 *   -> Seamless Chaining to Agricultural AI Reasoning Engine
 */

import axios from 'axios';
import FormData from 'form-data';
import PlantReasoningService from './PlantReasoningService.js';
import LanguageService from './LanguageService.js';

class VoiceService {
  constructor() {
    this.supportedLanguages = [
      'en', 'ta', 'hi', 'te', 'ml', 'kn',
      'mr', 'bn', 'gu', 'pa', 'ur', 'ne', 'or', 'as',
      'es', 'fr', 'de', 'pt', 'ar', 'id', 'vi', 'th', 'zh', 'ja'
    ];
    this.supportedVoices = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];
    this.maxAudioBytes = 20 * 1024 * 1024; // 20 MB (below OpenAI Whisper 25 MB limit)
    this.maxTtsChars = 3500; // OpenAI TTS max input is 4096 chars
    this.isModelWarmed = false;
    this.warmupModel();
  }

  getApiKey() {
    const key = (process.env.OPENAI_API_KEY || '').trim();
    if (!key || key.startsWith('YOUR_') || key.startsWith('sk-placeholder') || key.length < 20) {
      return '';
    }
    return key;
  }

  normalizeLanguageCode(lang = '') {
    const clean = String(lang || '').trim().toLowerCase().split(/[-_]/)[0];
    if (!clean || clean === 'auto') return '';
    return this.supportedLanguages.includes(clean) ? clean : '';
  }

  normalizeVoice(voice = 'alloy') {
    const clean = String(voice || '').trim().toLowerCase();
    return this.supportedVoices.includes(clean) ? clean : 'alloy';
  }

  /**
   * Warm up deep-learning speech recognition client on startup
   */
  warmupModel() {
    try {
      if (this.getApiKey()) {
        this.isModelWarmed = true;
        console.log('🎙️ [VoiceService] Deep-Learning Speech Recognition (Whisper-1) & TTS (tts-1) ready.');
      } else {
        console.log('🎙️ [VoiceService] OpenAI key not configured; server STT/TTS will ask client to use browser speech fallback.');
      }
    } catch (e) {
      console.warn('[VoiceService] Warmup notice:', e.message);
    }
  }

  /**
   * Preprocess and validate incoming audio payload
   * @param {string|Buffer} audioData Base64 string, DataURI, or binary Buffer
   * @param {string} [mimeType] MIME type of incoming audio
   * @returns {{ isValid: boolean, buffer?: Buffer, format?: string, contentType?: string, byteLength?: number, error?: string, isSilent?: boolean }}
   */
  preprocessAudio(audioData, mimeType = 'audio/webm') {
    try {
      if (!audioData) {
        return { isValid: false, error: 'No audio data provided.', isSilent: true };
      }

      let resolvedMime = String(mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
      let buffer;
      if (typeof audioData === 'string') {
        let cleanBase64 = audioData.trim();
        // Extract MIME type if data URL (supports parameters like ;codecs=opus)
        const dataUrlMatch = cleanBase64.match(/^data:(audio\/[a-z0-9.+-]+)(?:;[^,]*)?,/i);
        if (dataUrlMatch) {
          resolvedMime = dataUrlMatch[1].toLowerCase();
          cleanBase64 = cleanBase64.slice(dataUrlMatch[0].length);
        } else if (cleanBase64.includes('base64,')) {
          cleanBase64 = cleanBase64.split('base64,')[1];
        }

        cleanBase64 = cleanBase64.replace(/\s+/g, '');

        // Check for empty or near-empty base64 string
        if (cleanBase64.length < 100) {
          return { isValid: false, error: 'No speech was detected. Please try speaking again.', isSilent: true };
        }

        buffer = Buffer.from(cleanBase64, 'base64');
      } else if (Buffer.isBuffer(audioData)) {
        buffer = audioData;
      } else {
        return { isValid: false, error: 'Unsupported audio format.' };
      }

      // Check byte length for silence / corrupted file (< 200 bytes is essentially empty/silent header)
      if (buffer.length < 200) {
        return { isValid: false, error: 'No speech was detected. Please try speaking again.', isSilent: true };
      }

      if (buffer.length > this.maxAudioBytes) {
        return { isValid: false, error: 'Audio recording is too large. Please keep your question under 60 seconds.' };
      }

      const format = resolvedMime.includes('wav') ? 'wav' :
                     resolvedMime.includes('mpeg') || resolvedMime.includes('mp3') ? 'mp3' :
                     resolvedMime.includes('mp4') ? 'mp4' :
                     resolvedMime.includes('m4a') || resolvedMime.includes('x-m4a') ? 'm4a' :
                     resolvedMime.includes('ogg') ? 'ogg' :
                     resolvedMime.includes('flac') ? 'flac' : 'webm';

      const contentTypeMap = {
        wav: 'audio/wav',
        mp3: 'audio/mpeg',
        mp4: 'audio/mp4',
        m4a: 'audio/mp4',
        ogg: 'audio/ogg',
        flac: 'audio/flac',
        webm: 'audio/webm'
      };

      return {
        isValid: true,
        buffer,
        format,
        contentType: contentTypeMap[format] || 'audio/webm',
        byteLength: buffer.length
      };
    } catch (err) {
      console.error('[VoiceService] Audio preprocessing error:', err.message);
      return { isValid: false, error: 'Unable to process audio file. Please record again.' };
    }
  }

  /**
   * Map upstream OpenAI errors to safe client-facing codes/messages (never leak keys/headers)
   */
  mapUpstreamError(err, serviceLabel = 'voice') {
    const status = err?.response?.status;
    const rawMsg = String(err?.response?.data?.error?.message || err?.message || '').toLowerCase();

    if (status === 401 || status === 403 || rawMsg.includes('api key')) {
      return {
        reason: 'service_unavailable',
        error: `Server ${serviceLabel} authentication failed. You can still use browser voice input/playback.`
      };
    }
    if (status === 429) {
      if (rawMsg.includes('quota') || rawMsg.includes('billing') || rawMsg.includes('insufficient')) {
        return {
          reason: 'quota_exceeded',
          error: `Server ${serviceLabel} quota exceeded. Switching to browser voice fallback if available.`
        };
      }
      return {
        reason: 'rate_limited',
        error: 'Too many voice requests right now. Please wait a moment and try again.'
      };
    }
    if (status === 400) {
      return {
        reason: 'corrupted',
        error: 'Could not understand that audio recording. Please try speaking clearly again.'
      };
    }
    return {
      reason: 'service_unavailable',
      error: `Server ${serviceLabel} is temporarily unavailable. Please try again or use browser voice mode.`
    };
  }

  /**
   * Transcribe audio using OpenAI Whisper-1 (no fake/hardcoded transcript fallback)
   * @param {string|Buffer} audioData
   * @param {string} [mimeType='audio/webm']
   * @param {string} [languageHint='']
   */
  async transcribeAudio(audioData, mimeType = 'audio/webm', languageHint = '') {
    const startTime = Date.now();

    // 1. Audio Preprocessing & Silence Detection
    const preprocessed = this.preprocessAudio(audioData, mimeType);
    if (!preprocessed.isValid) {
      return {
        success: false,
        error: preprocessed.error,
        reason: preprocessed.isSilent ? 'silence' : 'corrupted'
      };
    }

    const normalizedHint = this.normalizeLanguageCode(languageHint);
    const apiKey = this.getApiKey();

    if (!apiKey) {
      return {
        success: false,
        error: 'Server speech recognition is not configured. Please use browser microphone dictation or type your question.',
        reason: 'not_configured'
      };
    }

    // 2. OpenAI Whisper-1 Transcription
    try {
      const form = new FormData();
      form.append('file', preprocessed.buffer, {
        filename: `speech_input.${preprocessed.format}`,
        contentType: preprocessed.contentType
      });
      form.append('model', 'whisper-1');
      form.append('response_format', 'verbose_json');

      if (normalizedHint) {
        form.append('language', normalizedHint);
      }

      form.append(
        'prompt',
        'Farming and agriculture question in Tamil, English, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, or Punjabi about crops, tomato, banana, coconut, paddy, rice, chilli, pepper, soil, irrigation, pests, diseases, fertilizers, seeds, harvest, organic farming, livestock, or government schemes.'
      );

      console.log(`[VoicePipeline] Whisper-1 request | format=${preprocessed.format} | bytes=${preprocessed.byteLength} | langHint=${normalizedHint || 'auto'}`);
      const response = await axios.post('https://api.openai.com/v1/audio/transcriptions', form, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          ...form.getHeaders()
        },
        timeout: 25000
      });

      const data = response.data || {};
      const text = (data.text || '').trim();

      if (!text) {
        return {
          success: false,
          error: 'No speech was detected. Please try speaking clearly and try again.',
          reason: 'silence'
        };
      }

      // Normalize Whisper language name or detect from script
      let detectedLang = this.normalizeLanguageCode(data.language || '');
      const whisperLangMap = {
        english: 'en', tamil: 'ta', hindi: 'hi', telugu: 'te',
        malayalam: 'ml', kannada: 'kn', marathi: 'mr', bengali: 'bn',
        gujarati: 'gu', punjabi: 'pa', urdu: 'ur', nepali: 'ne',
        oriya: 'or', odia: 'or', assamese: 'as',
        spanish: 'es', french: 'fr', german: 'de', portuguese: 'pt',
        arabic: 'ar', indonesian: 'id', vietnamese: 'vi', thai: 'th',
        chinese: 'zh', japanese: 'ja'
      };
      if (!detectedLang && typeof data.language === 'string') {
        detectedLang = whisperLangMap[data.language.trim().toLowerCase()] || '';
      }
      if (!detectedLang) {
        const scriptDetect = LanguageService.detectLanguage(text);
        detectedLang = scriptDetect.language || normalizedHint || 'en';
      }

      const duration = (Date.now() - startTime) / 1000;
      console.log(`[VoicePipeline] Whisper-1 ok | lang=${detectedLang} | chars=${text.length} | time=${duration.toFixed(2)}s`);

      return {
        success: true,
        text,
        transcribedText: text,
        language: detectedLang,
        durationSeconds: Number(duration.toFixed(2)),
        model: 'whisper-1'
      };
    } catch (err) {
      console.error(`[VoiceService:Whisper] Error | status=${err?.response?.status || 'n/a'}`);
      const mapped = this.mapUpstreamError(err, 'speech recognition');
      return {
        success: false,
        error: mapped.error,
        reason: mapped.reason
      };
    }
  }

  /**
   * Full Voice Conversational Loop:
   * Voice Audio -> STT -> Agricultural Reasoning -> TTS Audio Response
   */
  async processVoiceQuery({
    audio = '',
    voice = '',
    audioMimeType = 'audio/webm',
    language = '',
    languageHint = '',
    textFallback = '',
    context = {},
    conversationHistory = []
  }) {
    try {
      const activeHint = language || languageHint || '';
      const rawAudio = audio || voice;

      let transcript = (textFallback || '').trim();
      let detectedLang = activeHint || 'en';
      let confidence = 0.90;

      // 1. Run STT (Speech-to-Text) if audio provided
      if (rawAudio && !transcript) {
        const sttRes = await this.transcribeAudio(rawAudio, audioMimeType, activeHint);
        if (!sttRes.success) {
          return sttRes;
        }
        transcript = sttRes.text;
        detectedLang = sttRes.language || detectedLang;
        confidence = sttRes.confidence || confidence;
      }

      if (!transcript) {
        return {
          success: false,
          error: 'No speech was detected. Please try speaking again.',
          reason: 'silence'
        };
      }

      console.log(`[VoiceService] Chaining Speech Transcript to Agricultural AI: "${transcript}" (${detectedLang})`);

      // 2. Pass transcript into Core Agricultural Reasoning Service
      const reasoningResult = await PlantReasoningService.processQuery({
        text: transcript,
        detectedLanguage: detectedLang,
        sourceType: 'voice',
        context,
        conversationHistory
      });

      if (!reasoningResult.success) {
        return reasoningResult;
      }

      // 3. Generate TTS (Text-to-Speech) Spoken Audio in the farmer's language
      const targetLang = reasoningResult.responseLanguage || detectedLang || 'en';
      const cleanSpokenText = this.prepareTextForSpeech(reasoningResult.responseText);

      const ttsAudio = await this.synthesizeSpeech(cleanSpokenText, targetLang);

      // Return complete unified conversational loop payload
      return {
        success: true,
        sourceType: 'voice',
        transcript,
        text: transcript,
        detectedLanguage: targetLang,
        responseLanguage: targetLang,
        crop: reasoningResult.crop,
        plantPart: reasoningResult.plantPart || 'Leaf',
        issueDetected: reasoningResult.issueDetected,
        confidence: reasoningResult.confidence || Math.round(confidence * 100),
        severity: reasoningResult.severity,
        whatISee: reasoningResult.whatISee || reasoningResult.symptoms,
        symptoms: reasoningResult.symptoms,
        remedySteps: reasoningResult.remedySteps,
        organicRemedies: reasoningResult.organicRemedies,
        preventionSteps: reasoningResult.preventionSteps,
        followUpQuestions: reasoningResult.followUpQuestions,
        responseText: reasoningResult.responseText,
        audioData: ttsAudio.audioBase64 || '',
        audioMimeType: ttsAudio.mimeType || 'audio/mp3',
        speechSynthesisText: cleanSpokenText,
        languageInfo: LanguageService.getLanguageInfo(targetLang)
      };

    } catch (error) {
      console.error('[VoiceService] Error processing voice query:', error);
      return {
        success: false,
        error: error.message || 'Voice processing error'
      };
    }
  }

  /**
   * Trim text cleanly near a sentence boundary so TTS sounds natural
   */
  truncateForSpeech(text, maxChars = this.maxTtsChars) {
    if (!text || text.length <= maxChars) return text || '';
    const slice = text.slice(0, maxChars);
    const lastStop = Math.max(slice.lastIndexOf('. '), slice.lastIndexOf('। '), slice.lastIndexOf('! '), slice.lastIndexOf('? '));
    if (lastStop > maxChars * 0.6) {
      return slice.slice(0, lastStop + 1).trim();
    }
    return slice.trim();
  }

  /**
   * Synthesize spoken audio (Text-to-Speech) using OpenAI tts-1
   */
  async synthesizeSpeech(text, language = 'en', voice = 'alloy') {
    const cleanText = this.prepareTextForSpeech(text);
    if (!cleanText) {
      return {
        success: false,
        reason: 'empty_text',
        error: 'Text content is required for speech synthesis.'
      };
    }

    const apiKey = this.getApiKey();
    if (!apiKey) {
      return {
        success: false,
        reason: 'not_configured',
        error: 'Server text-to-speech is not configured. Using browser voice playback.'
      };
    }

    const safeVoice = this.normalizeVoice(voice);
    const safeLang = this.normalizeLanguageCode(language) || 'en';
    const textToSpeak = this.truncateForSpeech(cleanText, this.maxTtsChars);

    try {
      const response = await axios.post('https://api.openai.com/v1/audio/speech', {
        model: 'tts-1',
        voice: safeVoice,
        input: textToSpeak,
        response_format: 'mp3',
        speed: 0.96
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        responseType: 'arraybuffer',
        timeout: 25000
      });

      const audioBase64 = Buffer.from(response.data).toString('base64');
      if (!audioBase64) {
        return {
          success: false,
          reason: 'service_unavailable',
          error: 'No audio was returned by the text-to-speech service.'
        };
      }

      return {
        success: true,
        audioBase64,
        mimeType: 'audio/mp3',
        language: safeLang,
        voice: safeVoice,
        model: 'tts-1'
      };
    } catch (err) {
      console.error(`[VoiceService:TTS] Error | status=${err?.response?.status || 'n/a'}`);
      const mapped = this.mapUpstreamError(err, 'text-to-speech');
      return {
        success: false,
        reason: mapped.reason,
        error: mapped.error
      };
    }
  }

  /**
   * Clean text for natural speech synthesis
   */
  prepareTextForSpeech(text) {
    if (!text) return '';
    return String(text)
      .replace(/[*#_`~[\]]/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[🌱🔍👀⚠️📊💡🛡️❓👨‍🌾🌾✅❌ℹ️📡🎙️]/gu, '')
      .replace(/\n+/g, '. ')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

export default new VoiceService();
