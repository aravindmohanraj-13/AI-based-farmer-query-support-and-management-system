import express from 'express';
import { getArticles, addArticle, deleteArticle } from '../controllers/knowledgeController.js';
import { protect, authorize } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getArticles);
router.post('/', protect, authorize('admin'), addArticle);
router.delete('/:id', protect, authorize('admin'), deleteArticle);

export default router;
