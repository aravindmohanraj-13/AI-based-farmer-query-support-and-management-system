/**
 * plantAssistantController.js
 * Controller handling all Plant Assistant endpoints:
 * 1. POST /api/plant-assistant/query
 * 2. POST /api/plant-assistant/voice
 * 3. POST /api/plant-assistant/image
 * 4. POST /api/plant-assistant/detect-language
 * 5. GET  /api/plant-assistant/health
 */

import AIService from '../services/AIService.js';
import VoiceService from '../services/plantAssistant/VoiceService.js';
import LanguageService from '../services/plantAssistant/LanguageService.js';

export const handleQuery = async (req, res) => {
  try {
    const result = await AIService.processQuery(req.body);
    res.status(200).json({
      success: true,
      ...result,
      data: result
    });
  } catch (error) {
    console.error('[plantAssistantController] handleQuery error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const handleVoice = async (req, res) => {
  try {
    const { audio, voice, audioMimeType = 'audio/webm', languageHint, language, textFallback, context = {}, conversationHistory = [] } = req.body;
    const rawAudio = audio || voice;

    const result = await AIService.processQuery({
      audio: rawAudio,
      audioMimeType,
      language: languageHint || language,
      text: textFallback,
      context,
      conversationHistory
    });

    res.status(200).json({
      success: true,
      ...result,
      data: result
    });
  } catch (error) {
    console.error('[plantAssistantController] handleVoice error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const handleImage = async (req, res) => {
  try {
    const { image, imageBase64, language = 'en', context = {}, conversationHistory = [] } = req.body;
    const rawImage = image || imageBase64;

    if (!rawImage) {
      return res.status(400).json({ success: false, message: 'Image data is required' });
    }

    const result = await AIService.analyzePlantImage({
      image: rawImage,
      language,
      context,
      conversationHistory
    });

    res.status(200).json({
      success: true,
      ...result,
      data: result
    });
  } catch (error) {
    console.error('[plantAssistantController] handleImage error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const handleDetectLanguage = async (req, res) => {
  try {
    const { text = '' } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: 'Text is required' });
    }
    const detection = LanguageService.detectLanguage(text);
    const normalized = LanguageService.autocorrectAndNormalize(text, detection.language);

    res.status(200).json({
      success: true,
      detection,
      normalized
    });
  } catch (error) {
    console.error('[plantAssistantController] handleDetectLanguage error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const handleHealth = async (req, res) => {
  res.status(200).json({
    success: true,
    service: 'AgriSaarthi Plant Assistant AI',
    status: 'online',
    supportedLanguages: ['en', 'ml', 'ta', 'te', 'kn', 'hi'],
    providers: {
      openai: Boolean(process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith('YOUR_')),
      gemini: Boolean(process.env.GEMINI_API_KEY),
      localRuleEngine: true
    }
  });
};
