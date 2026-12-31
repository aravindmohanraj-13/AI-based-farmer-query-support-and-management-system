import express from 'express';
import multer from 'multer';
import path from 'path';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { uploadFileFilter } from '../middleware/securityMiddleware.js';
import {
  getExperts, addExpert, updateExpert, deleteExpert, resetExpertPassword, toggleExpertStatus,
  getFarmers, toggleFarmerStatus, addFarmer, updateFarmer,
  getAllQueries, reassignQuery,
  uploadFile, getRoutingStats,
  broadcastEmergencyAlert, getEmergencyAlerts, deleteEmergencyAlert
} from '../controllers/adminController.js';
import { adminImportLgdLocations } from '../controllers/locationController.js';
import { listAgriculturalSources } from '../controllers/flowerController.js';

const router = express.Router();

// Multer Storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  fileFilter: uploadFileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Protect all admin routes
router.use(protect);
router.use(authorize('admin'));

// Expert endpoints
router.get('/experts', getExperts);
router.post('/experts', addExpert);
router.put('/experts/:id', updateExpert);
router.delete('/experts/:id', deleteExpert);
router.put('/experts/:id/reset-password', resetExpertPassword);
router.put('/experts/:id/status', toggleExpertStatus);

// Farmer endpoints
router.get('/farmers', getFarmers);
router.post('/farmers', addFarmer);
router.put('/farmers/:id', updateFarmer);
router.put('/farmers/:id/status', toggleFarmerStatus);

// Query endpoints
router.get('/queries', getAllQueries);
router.put('/queries/:id/reassign', reassignQuery);

// Routing stats
router.get('/routing-stats', getRoutingStats);

// Emergency alerts
router.get('/emergency-alerts', getEmergencyAlerts);
router.post('/emergency-alerts', broadcastEmergencyAlert);
router.delete('/emergency-alerts/:id', deleteEmergencyAlert);

// File Upload endpoint
router.post('/upload', upload.single('file'), uploadFile);

// Flower Intelligence Admin endpoints (LGD boundary updates & source verification)
router.get('/sources', listAgriculturalSources);
router.post('/locations/import', adminImportLgdLocations);

export default router;
