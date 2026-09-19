import { MySQLCollection } from '../config/db.js';

export const ChatNotificationDb = new MySQLCollection('chat_notifications');

export const getChatNotificationDb = () => {
  return ChatNotificationDb;
};
