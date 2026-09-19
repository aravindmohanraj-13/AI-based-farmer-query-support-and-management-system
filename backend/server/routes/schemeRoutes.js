import express from 'express';
import {
  getAllSchemes,
  getSchemeById,
  applyScheme,
  getMyApplications,
  createScheme,
  updateScheme,
  deleteScheme,
  deleteSchemeApplication
} from '../controllers/schemeController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getAllSchemes);
router.get('/:id', protect, getSchemeById);
router.post('/apply', protect, applyScheme);
router.get('/applications/my', protect, getMyApplications);
router.delete('/applications/:id', protect, deleteSchemeApplication);

// Admin administrative operations
router.post('/', protect, authorize('admin'), createScheme);
router.put('/:id', protect, authorize('admin'), updateScheme);
router.delete('/:id', protect, authorize('admin'), deleteScheme);

export default router;
