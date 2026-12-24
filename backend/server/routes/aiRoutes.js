import express from 'express';
import AIService from '../services/AIService.js';
import VoiceService from '../services/plantAssistant/VoiceService.js';
import { submitQuery } from '../controllers/queryController.js';
import { protect } from '../middleware/authMiddleware.js';

import ProviderFactory from '../services/ai/ProviderFactory.js';

const router = express.Router();

/**
 * GET /api/ai/health (Section 8 Health Check)
 */
router.get('/health', (req, res) => {
  const provider = ProviderFactory.getProvider();
  const configured = provider.isAvailable();
  res.status(200).json({
    success: true,
    configured,
    available: configured,
    provider: provider.name,
    model: provider.getModel()
  });
});

/**
 * POST /api/ai/advisory (Section 20 & 21 Main Advisory API)
 */
router.post('/advisory', protect, submitQuery);

/**
 * POST /api/ai/chat
 */
router.post('/chat', protect, submitQuery);

/**
 * POST /api/ai/crop-recommendation
 * Authenticated Farmer Multi-Factor AI Crop Recommendation
 */
router.post('/crop-recommendation', protect, async (req, res) => {
  try {
    const { getUserDb } = await import('../models/User.js');
    const UserDb = getUserDb();
    const farmer = await UserDb.findById(req.user.id);

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer profile not found' });
    }

    const { weatherData = {}, season = '', language = 'en', location = '' } = req.body;

    const result = await AIService.recommendCrops({
      farmerProfile: farmer,
      location: location || farmer.district || farmer.village || farmer.location,
      weatherData,
      season,
      language
    });

    res.status(200).json(result);
  } catch (error) {
    console.error('crop-recommendation error:', error);
    res.status(500).json({ success: false, message: 'Unable to generate crop recommendations right now. Please try again.' });
  }
});

/**
 * POST /api/ai/advice
 */
router.post('/advice', async (req, res) => {
  try {
    const { query, text, language = 'en', farmerContext = {}, context = {}, conversationHistory = [], image = null } = req.body;
    const result = await AIService.generateAdvice({
      query: query || text,
      language,
      farmerContext: { ...farmerContext, ...context },
      conversationHistory,
      image
    });
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('AI advice error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/ai/analyze-image
 */
router.post('/analyze-image', async (req, res) => {
  try {
    const { image, language = 'en', context = {}, conversationHistory = [] } = req.body;
    if (!image) {
      return res.status(400).json({ success: false, message: 'Image payload is required' });
    }
    const result = await AIService.analyzePlantImage({ image, language, context, conversationHistory });
    res.status(200).json({ success: true, data: result, ...result });
  } catch (error) {
    console.error('AI analyze-image error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/ai/translate
 */
router.post('/translate', async (req, res) => {
  try {
    const { text = '', targetLanguage = 'en', sourceLanguage = 'auto' } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: 'Text to translate is required' });
    }
    const translatedText = await AIService.translateText({ text, targetLanguage, sourceLanguage });
    res.status(200).json({ success: true, translatedText, targetLanguage });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/ai/classify
 */
router.post('/classify', async (req, res) => {
  try {
    const { query = '', text = '', context = {} } = req.body;
    const q = query || text;
    if (!q) {
      return res.status(400).json({ success: false, message: 'Query is required for classification' });
    }
    const result = await AIService.classifyQuery(q, context);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/ai/voice
 */
router.post('/voice', async (req, res) => {
  try {
    const { audio, voice, audioMimeType = 'audio/webm', language = '' } = req.body;
    const rawAudio = audio || voice;
    if (!rawAudio) {
      return res.status(400).json({ success: false, error: 'Audio payload required' });
    }
    const result = await VoiceService.transcribeAudio(rawAudio, audioMimeType, language);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
