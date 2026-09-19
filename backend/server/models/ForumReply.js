import { MySQLCollection } from '../config/db.js';

export const ForumReplyDb = new MySQLCollection('forum_replies');

export const getForumReplyDb = () => {
  return ForumReplyDb;
};
