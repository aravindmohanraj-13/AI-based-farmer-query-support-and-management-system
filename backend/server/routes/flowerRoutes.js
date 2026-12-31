import express from 'express';
import {
  listFlowers,
  getFlowerBySlug,
  recommendFlowers,
  compareFlowerVarieties
} from '../controllers/flowerController.js';

const router = express.Router();

router.get('/', listFlowers);
router.post('/recommendations', recommendFlowers);
router.post('/compare', compareFlowerVarieties);
router.get('/:slug', getFlowerBySlug);

export default router;
