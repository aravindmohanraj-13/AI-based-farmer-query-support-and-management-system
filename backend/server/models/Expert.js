import { MySQLCollection } from '../config/db.js';

export const ExpertDb = new MySQLCollection('experts');

export const getExpertDb = () => {
  return ExpertDb;
};
