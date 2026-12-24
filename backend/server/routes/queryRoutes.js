import express from 'express';
import {
  submitQuery,
  getMyQueries,
  getQueryStats,
  getExpertQueries,
  getQueryBrief,
  resolveQuery,
  generateExpertDraft,
  saveExpertNotes,
  escalateQuery,
  submitFeedback,
  getExpertLeaderboard,
  translateText,
  deleteQuery
} from '../controllers/queryController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Dedicated Single AI Advisory Endpoint (Section 20 & 21)
router.post('/advisory', protect, submitQuery);
router.post('/', protect, submitQuery);

router.post('/translate', protect, translateText);
router.get('/my', protect, getMyQueries);
router.get('/stats', protect, getQueryStats);
router.get('/expert', protect, authorize('expert', 'admin'), getExpertQueries);
router.get('/brief/:id', protect, authorize('expert', 'admin'), getQueryBrief);
router.put('/resolve/:id', protect, authorize('expert', 'admin'), resolveQuery);
router.post('/:id/expert-response', protect, authorize('expert', 'admin'), resolveQuery);
router.post('/:id/response', protect, authorize('expert', 'admin'), resolveQuery);
router.post('/:id/ai-draft', protect, authorize('expert', 'admin'), generateExpertDraft);
router.put('/:id/notes', protect, authorize('expert', 'admin'), saveExpertNotes);
router.put('/escalate/:id', protect, authorize('expert', 'admin'), escalateQuery);
router.put('/feedback/:id', protect, submitFeedback);
router.get('/leaderboard', protect, getExpertLeaderboard);
router.delete('/:id', protect, deleteQuery);

export default router;
