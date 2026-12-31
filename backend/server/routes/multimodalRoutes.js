import express from 'express';
import {
  handleMultimodalChat,
  handleSpeechToText,
  handleAnalyzePlant,
  handleDetectLanguage,
  handleTextToSpeech,
  handleHealthCheck
} from '../controllers/multimodalController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Multimodal Chat
router.post('/chat', handleMultimodalChat);

// Speech Recognition (STT) — authenticated to protect OpenAI API quota
router.post('/speech-to-text', protect, handleSpeechToText);

// Plant & Image Computer Vision Analysis
router.post('/analyze-plant', handleAnalyzePlant);
router.post('/analyze-image', handleAnalyzePlant);

// Automatic Language Detection
router.post('/detect-language', handleDetectLanguage);

// Speech Synthesis (TTS) — authenticated to protect OpenAI API quota
router.post('/text-to-speech', protect, handleTextToSpeech);

// Health Check
router.get('/health', handleHealthCheck);

export default router;
