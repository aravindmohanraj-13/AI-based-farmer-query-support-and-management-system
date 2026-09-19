import { MySQLCollection } from '../config/db.js';

export const FeedbackDb = new MySQLCollection('feedbacks');

export const getFeedbackDb = () => {
  return FeedbackDb;
};
