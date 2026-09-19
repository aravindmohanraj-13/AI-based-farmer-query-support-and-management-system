import { MySQLCollection } from '../config/db.js';

export const GovernmentSchemeDb = new MySQLCollection('government_schemes');

export const getGovernmentSchemeDb = () => {
  return GovernmentSchemeDb;
};
