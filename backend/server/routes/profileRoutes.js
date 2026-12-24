import express from 'express';
import multer from 'multer';
import path from 'path';
import { protect } from '../middleware/authMiddleware.js';
import { imageFileFilter } from '../middleware/securityMiddleware.js';
import { getProfile, updateProfile, changePassword, uploadImage, onboardFarmer } from '../controllers/profileController.js';

const router = express.Router();

// Multer Storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'profile-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

router.use(protect);

router.get('/', getProfile);
router.put('/', updateProfile);
router.put('/onboard', onboardFarmer);
router.put('/change-password', changePassword);
router.post('/upload-image', upload.single('image'), uploadImage);

export default router;
