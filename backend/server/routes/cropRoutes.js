import express from 'express';
import multer from 'multer';
import path from 'path';
import { protect } from '../middleware/authMiddleware.js';
import {
  getCrops,
  getCropById,
  createCrop,
  updateCrop,
  deleteCrop,
  expressInterest
} from '../controllers/cropController.js';

const router = express.Router();

// Multer Storage config for crop images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'crop-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Public read routes (can browse without logging in, but interest/create needs auth)
router.get('/', getCrops);
router.get('/:id', getCropById);

// Protected routes
router.use(protect);
router.post('/', upload.single('image'), createCrop);
router.put('/:id', upload.single('image'), updateCrop);
router.delete('/:id', deleteCrop);
router.post('/:id/interest', expressInterest);

export default router;
