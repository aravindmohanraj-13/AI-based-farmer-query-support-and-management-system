import express from 'express';
import { listFlowers, getFlowerBySlug } from '../controllers/flowerController.js';

const router = express.Router();

router.get('/', listFlowers);
router.get('/:slug', getFlowerBySlug);

export default router;
