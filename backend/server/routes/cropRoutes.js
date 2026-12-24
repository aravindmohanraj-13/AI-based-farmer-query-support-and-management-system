import express from 'express';
import multer from 'multer';
import path from 'path';
import { protect } from '../middleware/authMiddleware.js';
import { imageFileFilter } from '../middleware/securityMiddleware.js';
import {
  getCrops,
  getCropById,
  createCrop,
  updateCrop,
  deleteCrop,
  expressInterest,
  createCropOrder,
  getSellerSales,
  recordManualSale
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
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Public read routes
router.get('/', getCrops);

// Seller & Order routes (Protected - MUST be declared before /:id)
router.get('/seller/sales', protect, getSellerSales);
router.post('/seller/record-sale', protect, recordManualSale);
router.post('/orders', protect, createCropOrder);

// Detail route
router.get('/:id', getCropById);

// Protected crop management routes
router.use(protect);
router.post('/', upload.single('image'), createCrop);
router.put('/:id', upload.single('image'), updateCrop);
router.delete('/:id', deleteCrop);
router.post('/:id/interest', expressInterest);

export default router;
