import express from 'express';
import {
  getStates,
  getDistricts,
  getTaluks,
  getVillages,
  searchLocations
} from '../controllers/locationController.js';

const router = express.Router();

router.get('/states', getStates);
router.get('/districts', getDistricts);
router.get('/taluks', getTaluks);
router.get('/villages', getVillages);
router.get('/search', searchLocations);

export default router;
