import { MySQLCollection } from '../config/db.js';

export const SeedDb = new MySQLCollection('seeds');

export const getSeedDb = () => {
  return SeedDb;
};
