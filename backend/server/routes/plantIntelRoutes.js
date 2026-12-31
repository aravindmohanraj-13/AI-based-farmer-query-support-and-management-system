import express from 'express';
import { protect, authorize } from '../middleware/authMiddleware.js';
import { createRateLimiter } from '../middleware/securityMiddleware.js';
import {
  postIdentifyPlant,
  listIdentifications,
  getIdentificationById,
  deleteIdentification,
  correctIdentification,
  postDiagnosePlant,
  listHealthReports,
  deleteHealthReport,
  postCalculateFertilizer,
  listFertilizerHistory,
  deleteFertilizerHistory
} from '../controllers/plantIntelController.js';
import {
  listFlowerFarms,
  createFlowerFarm,
  deleteFlowerFarm,
  createRecoveryPlan,
  listRecoveryPlans,
  getRecoveryPlanById,
  updateRecoveryPlan,
  toggleRecoveryTask,
  addRecoveryProgress,
  deleteRecoveryPlan
} from '../controllers/recoveryAndFarmsController.js';

const router = express.Router();

const plantIdRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.PLANT_ID_RATE_LIMIT_MAX) || 20,
  keyPrefix: 'plant-id',
  message: 'Too many plant identification requests. Please wait a few minutes before trying again.'
});

const diagnoseRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.PLANT_DIAGNOSE_RATE_LIMIT_MAX) || 20,
  keyPrefix: 'plant-diagnose',
  message: 'Too many plant diagnosis requests. Please wait a few minutes before trying again.'
});

const calcRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.FERTILIZER_CALC_RATE_LIMIT_MAX) || 60,
  keyPrefix: 'fert-calc',
  message: 'Too many calculation requests. Please wait a moment.'
});

router.use(protect, authorize('farmer', 'expert', 'admin'));

// Phase 4: AI Plant Identification, Corrections & History
router.post('/identify', plantIdRateLimiter, postIdentifyPlant);
router.get('/identifications', listIdentifications);
router.get('/identifications/:id', getIdentificationById);
router.post('/identifications/:id/correct', correctIdentification);
router.delete('/identifications/:id', deleteIdentification);

// Phase 5: AI Disease, Pest & Nutrient Deficiency Detection
router.post('/diagnose', diagnoseRateLimiter, postDiagnosePlant);
router.get('/health-reports', listHealthReports);
router.delete('/health-reports/:id', deleteHealthReport);

// Phase 6: Scientific Fertilizer Calculator & History
router.post('/calculate-fertilizer', calcRateLimiter, postCalculateFertilizer);
router.get('/fertilizer-history', listFertilizerHistory);
router.delete('/fertilizer-history/:id', deleteFertilizerHistory);

// Phase 7: My Flower Farms
router.get('/farms', listFlowerFarms);
router.post('/farms', createFlowerFarm);
router.delete('/farms/:id', deleteFlowerFarm);

// Phase 7: Recovery Plans, Checklists & Follow-Up Progress
router.get('/recovery-plans', listRecoveryPlans);
router.post('/recovery-plans', createRecoveryPlan);
router.get('/recovery-plans/:id', getRecoveryPlanById);
router.patch('/recovery-plans/:id', updateRecoveryPlan);
router.delete('/recovery-plans/:id', deleteRecoveryPlan);
router.patch('/recovery-plans/:id/tasks/:taskId', toggleRecoveryTask);
router.post('/recovery-plans/:id/progress', addRecoveryProgress);

export default router;
