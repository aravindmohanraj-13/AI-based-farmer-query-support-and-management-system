import { MySQLCollection } from '../config/db.js';

export const CropDb = new MySQLCollection('crops');

export const getCropDb = () => {
  return CropDb;
};
