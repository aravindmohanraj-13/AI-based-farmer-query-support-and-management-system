import { MySQLCollection } from '../config/db.js';

export const BuyerDb = new MySQLCollection('buyers');

export const getBuyerDb = () => {
  return BuyerDb;
};
