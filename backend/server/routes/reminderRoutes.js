import express from 'express';
import {
  getMyReminders,
  createReminder,
  deleteReminder,
  triggerReminder
} from '../controllers/reminderController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getMyReminders);
router.post('/', protect, createReminder);
router.delete('/:id', protect, deleteReminder);
router.put('/trigger/:id', protect, triggerReminder);

export default router;
