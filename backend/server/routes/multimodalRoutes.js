import express from 'express';
import {
  handleMultimodalChat,
  handleSpeechToText,
  handleAnalyzePlant,
  handleDetectLanguage,
  handleTextToSpeech,
  handleHealthCheck
} from '../controllers/multimodalController.js';

const router = express.Router();

// Multimodal Chat
router.post('/chat', handleMultimodalChat);

// Speech Recognition (STT)
router.post('/speech-to-text', handleSpeechToText);

// Plant & Image Computer Vision Analysis
router.post('/analyze-plant', handleAnalyzePlant);
router.post('/analyze-image', handleAnalyzePlant);

// Automatic Language Detection
router.post('/detect-language', handleDetectLanguage);

// Speech Synthesis (TTS)
router.post('/text-to-speech', handleTextToSpeech);

// Health Check
router.get('/health', handleHealthCheck);

export default router;
