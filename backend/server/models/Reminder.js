import { MySQLCollection } from '../config/db.js';

export const ReminderDb = new MySQLCollection('reminders');

export const getReminderDb = () => {
  return ReminderDb;
};
