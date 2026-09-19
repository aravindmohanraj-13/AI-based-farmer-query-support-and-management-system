import express from 'express';
import {
  getForumPosts,
  createForumPost,
  addForumReply,
  upvoteForumReply,
  deleteForumPost,
  deleteForumReply
} from '../controllers/forumController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getForumPosts);
router.post('/', protect, createForumPost);
router.post('/:postId/reply', protect, addForumReply);
router.put('/:postId/reply/:replyId/upvote', protect, upvoteForumReply);
router.delete('/:postId', protect, deleteForumPost);
router.delete('/:postId/reply/:replyId', protect, deleteForumReply);

export default router;
