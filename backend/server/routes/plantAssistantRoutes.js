/**
 * plantAssistantRoutes.js
 * API Route definitions for the Real-Time Multilingual AI Plant Assistant.
 * Endpoints:
 * - POST /api/plant-assistant/query
 * - POST /api/plant-assistant/voice
 * - POST /api/plant-assistant/image
 * - POST /api/plant-assistant/detect-language
 * - GET  /api/plant-assistant/health
 */

import express from 'express';
import {
  handleQuery,
  handleVoice,
  handleImage,
  handleDetectLanguage,
  handleHealth
} from '../controllers/plantAssistantController.js';

const router = express.Router();

// Central Plant Assistant Endpoints (Supports both authenticated & sandbox requests)
router.post('/query', handleQuery);
router.post('/voice', handleVoice);
router.post('/image', handleImage);
router.post('/detect-language', handleDetectLanguage);
router.get('/health', handleHealth);

export default router;
