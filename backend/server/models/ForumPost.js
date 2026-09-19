import { MySQLCollection } from '../config/db.js';

export const ForumPostDb = new MySQLCollection('forum_posts');

export const getForumPostDb = () => {
  return ForumPostDb;
};
