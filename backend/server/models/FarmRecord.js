import { MySQLCollection } from '../config/db.js';

export const FarmRecordDb = new MySQLCollection('farm_records');

export const getFarmRecordDb = () => {
  return FarmRecordDb;
};
