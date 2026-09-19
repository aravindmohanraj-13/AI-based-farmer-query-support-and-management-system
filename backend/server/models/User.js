import { MySQLCollection } from '../config/db.js';

export const UserDb = new MySQLCollection('users');

export const getUserDb = () => {
  return UserDb;
};
