import { getReminderDb } from '../models/Reminder.js';

export const getMyReminders = async (req, res) => {
  try {
    const ReminderDb = getReminderDb();
    const userId = req.user.id || req.user._id;
    const list = await ReminderDb.find({ user_id: String(userId) });
    res.status(200).json({ success: true, count: list.length, data: list });
  } catch (error) {
    console.error('getMyReminders error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const createReminder = async (req, res) => {
  try {
    const { crop, task, date } = req.body;
    if (!crop || !task || !date) {
      return res.status(400).json({ success: false, message: 'Please provide crop, task, and date.' });
    }

    const ReminderDb = getReminderDb();
    const userId = req.user.id || req.user._id;
    
    const reminderId = 'rem_' + Math.random().toString(36).substring(2, 9);
    const newReminder = await ReminderDb.create({
      id: reminderId,
      user_id: String(userId),
      crop,
      task,
      date,
      triggered: 0
    });

    res.status(201).json({ success: true, data: newReminder });
  } catch (error) {
    console.error('createReminder error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const ReminderDb = getReminderDb();
    
    // Optional check: ensure user owns the reminder
    const userId = req.user.id || req.user._id;
    const reminder = await ReminderDb.findById(id);
    if (!reminder) {
      return res.status(404).json({ success: false, message: 'Reminder not found.' });
    }
    if (String(reminder.user_id) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this reminder.' });
    }

    await ReminderDb.deleteMany({ id: String(id) });
    res.status(200).json({ success: true, message: 'Reminder deleted successfully.' });
  } catch (error) {
    console.error('deleteReminder error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const triggerReminder = async (req, res) => {
  try {
    const { id } = req.params;
    const ReminderDb = getReminderDb();
    
    const reminder = await ReminderDb.findById(id);
    if (!reminder) {
      return res.status(404).json({ success: false, message: 'Reminder not found.' });
    }

    const updated = await ReminderDb.findByIdAndUpdate(id, { triggered: 1 });
    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    console.error('triggerReminder error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
