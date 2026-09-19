import { MySQLCollection } from '../config/db.js';

export const SchemeApplicationDb = new MySQLCollection('scheme_applications');

export const getSchemeApplicationDb = () => {
  return SchemeApplicationDb;
};
