import { MySQLCollection } from '../config/db.js';

export const QueryDb = new MySQLCollection('queries');

export const getQueryDb = () => {
  return QueryDb;
};
