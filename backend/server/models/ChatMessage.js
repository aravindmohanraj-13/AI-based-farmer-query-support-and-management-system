import { MySQLCollection } from '../config/db.js';

export const ChatMessageDb = new MySQLCollection('chat_messages');

export const getChatMessageDb = () => {
  return ChatMessageDb;
};
