import { MySQLCollection } from '../config/db.js';

export const OtpVerificationDb = new MySQLCollection('otp_verifications');

export const getOtpVerificationDb = () => {
  return OtpVerificationDb;
};
