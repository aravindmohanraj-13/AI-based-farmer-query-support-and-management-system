import { MySQLCollection } from '../config/db.js';

export const AdminDb = new MySQLCollection('admins');

export const getAdminDb = () => {
  return AdminDb;
};
