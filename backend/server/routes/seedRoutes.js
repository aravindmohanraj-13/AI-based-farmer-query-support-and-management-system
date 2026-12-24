import express from 'express';
import { 
  getSeeds, 
  getSeedById, 
  createSeed, 
  updateSeed, 
  deleteSeed 
} from '../controllers/seedController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public / Farmer / Expert seed discovery routes
router.get('/', getSeeds);
router.get('/search', getSeeds);
router.get('/:id', getSeedById);

// Admin-managed seed inventory routes
router.post('/', protect, authorize('admin'), createSeed);
router.put('/:id', protect, authorize('admin'), updateSeed);
router.delete('/:id', protect, authorize('admin'), deleteSeed);

export default router;
