import express from 'express';
import {
  getAllSchemes,
  getSchemeById,
  applyScheme,
  getMyApplications,
  createScheme,
  updateScheme,
  deleteScheme,
  deleteSchemeApplication,
  getSchemeRecommendations
} from '../controllers/schemeController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getAllSchemes);
router.get('/recommendations', protect, getSchemeRecommendations);
router.post('/recommendations', protect, getSchemeRecommendations);
router.get('/applications/my', protect, getMyApplications);
router.delete('/applications/:id', protect, deleteSchemeApplication);
router.post('/apply', protect, applyScheme);
router.get('/:id', protect, getSchemeById);

// Admin administrative operations
router.post('/', protect, authorize('admin'), createScheme);
router.put('/:id', protect, authorize('admin'), updateScheme);
router.delete('/:id', protect, authorize('admin'), deleteScheme);

export default router;
