import express from 'express';
import {
  submitQuery,
  getMyQueries,
  getQueryStats,
  getExpertQueries,
  getQueryBrief,
  resolveQuery,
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
router.put('/escalate/:id', protect, authorize('expert', 'admin'), escalateQuery);
router.put('/feedback/:id', protect, submitFeedback);
router.get('/leaderboard', protect, getExpertLeaderboard);
router.delete('/:id', protect, deleteQuery);

export default router;
