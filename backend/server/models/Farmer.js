import { MySQLCollection } from '../config/db.js';

export const FarmerDb = new MySQLCollection('farmers');

export const getFarmerDb = () => {
  return FarmerDb;
};
