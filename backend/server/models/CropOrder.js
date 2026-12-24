import { MySQLCollection } from '../config/db.js';

export const CropOrderDb = new MySQLCollection('crop_orders');

export const getCropOrderDb = () => {
  return CropOrderDb;
};
