/**
 * multimodalController.js
 * Controller for Deep-Learning Speech Recognition and Multimodal AI System.
 * Returns explicit error details without silent fallback.
 */

import VoiceService from '../services/plantAssistant/VoiceService.js';
import ImageAnalysisService from '../services/plantAssistant/ImageAnalysisService.js';
import LanguageService from '../services/plantAssistant/LanguageService.js';
import AIService from '../services/AIService.js';

/**
 * Handle Unified Multimodal Chat API
 * POST /api/chat
 */
export const handleMultimodalChat = async (req, res) => {
  try {
    const result = await AIService.processQuery(req.body);
    if (!result.success) {
      return res.status(400).json(result);
    }
    return res.status(200).json(result);
  } catch (error) {
    console.error('❌ [handleMultimodalChat] Error:', error.message);
    return res.status(500).json({
      success: false,
      error: error.code || 'AI_SERVICE_UNAVAILABLE',
      message: error.message || 'Unable to process multimodal agricultural query. Please try again.'
    });
  }
};

/**
 * Handle Dedicated Speech-to-Text Endpoint
 * POST /api/speech-to-text
 */
export const handleSpeechToText = async (req, res) => {
  try {
    const { audio, voice, audioMimeType = 'audio/webm', language = '' } = req.body || {};
    const rawAudio = audio || voice;

    if (!rawAudio) {
      return res.status(400).json({
        success: false,
        error: 'Audio recording payload is required.',
        reason: 'missing_audio'
      });
    }

    const result = await VoiceService.transcribeAudio(rawAudio, audioMimeType, language);

    if (!result.success) {
      const status =
        result.reason === 'not_configured' ||
        result.reason === 'service_unavailable' ||
        result.reason === 'quota_exceeded'
          ? 503
          : result.reason === 'rate_limited'
            ? 429
            : 400;
      return res.status(status).json({
        success: false,
        error: result.error || 'Speech recognition failed.',
        reason: result.reason || 'unrecognized'
      });
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error('❌ [handleSpeechToText] Error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Speech recognition service error. Please try again.',
      reason: 'service_unavailable'
    });
  }
};

/**
 * Handle Dedicated Plant & Image Analysis
 * POST /api/analyze-plant
 * POST /api/analyze-image
 */
export const handleAnalyzePlant = async (req, res) => {
  try {
    const { image, imageBase64, language = 'en', text = '', context = {} } = req.body;
    const rawImage = image || imageBase64;

    if (!rawImage) {
      return res.status(400).json({
        success: false,
        error: 'Plant image payload is required.'
      });
    }

    const result = await AIService.analyzePlantImage({
      image: rawImage,
      language,
      text,
      context
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error('❌ [handleAnalyzePlant] Error:', error.message);
    return res.status(500).json({
      success: false,
      error: error.code || 'VISION_SERVICE_ERROR',
      message: error.message || 'Plant image computer vision service error.'
    });
  }
};

/**
 * Handle Language Detection
 * POST /api/detect-language
 */
export const handleDetectLanguage = (req, res) => {
  try {
    const { text = '' } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, error: 'Text query is required.' });
    }

    const result = LanguageService.detectLanguage(text);
    return res.status(200).json({
      success: true,
      ...result,
      languageInfo: LanguageService.getLanguageInfo(result.language)
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Handle Text-to-Speech Synthesis
 * POST /api/text-to-speech
 */
export const handleTextToSpeech = async (req, res) => {
  try {
    const { text = '', language = 'en', voice = 'alloy' } = req.body || {};
    const trimmed = String(text || '').trim();
    if (!trimmed) {
      return res.status(400).json({
        success: false,
        reason: 'empty_text',
        error: 'Text content is required.'
      });
    }

    const result = await VoiceService.synthesizeSpeech(trimmed, language, voice);
    if (!result.success) {
      const status = result.reason === 'rate_limited' ? 429 : (result.reason === 'empty_text' ? 400 : 503);
      return res.status(status).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error('❌ [handleTextToSpeech] Error:', error.message);
    return res.status(500).json({
      success: false,
      reason: 'service_unavailable',
      error: 'Text-to-speech service error. Using browser playback if available.'
    });
  }
};

/**
 * System Health Check
 * GET /api/health
 */
export const handleHealthCheck = (req, res) => {
  const voiceConfigured = Boolean(VoiceService.getApiKey());
  return res.status(200).json({
    status: 'online',
    service: 'AgriSaarthi Multimodal AI Engine',
    capabilities: {
      speechToText: voiceConfigured,
      deepLearningModel: 'whisper-1',
      ttsModel: 'tts-1',
      computerVision: true,
      supportedLanguages: VoiceService.supportedLanguages,
      supportedVoices: VoiceService.supportedVoices,
      textToSpeech: voiceConfigured
    },
    timestamp: new Date().toISOString()
  });
};
