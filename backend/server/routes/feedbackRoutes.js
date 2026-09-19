import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { submitFeedback, getFeedbacks, resolveFeedback } from '../controllers/feedbackController.js';

const router = express.Router();

// Public route to submit feedback
router.post('/', submitFeedback);

// Protected admin routes to view and resolve feedback
router.get('/', protect, authorize('admin'), getFeedbacks);
router.put('/:id/resolve', protect, authorize('admin'), resolveFeedback);

export default router;
