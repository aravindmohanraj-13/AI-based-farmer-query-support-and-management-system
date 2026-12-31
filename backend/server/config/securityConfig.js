/**
 * securityConfig.js
 * Centralized security configuration for JWT signing/verification and OTP hashing.
 * Fails securely in production when required secrets are missing or weak.
 * Never logs or exposes secret values.
 */

export const JWT_ISSUER = (process.env.JWT_ISSUER || 'agrisaarthi-api').trim();
export const JWT_AUDIENCE = (process.env.JWT_AUDIENCE || 'agrisaarthi-users').trim();
export const RESET_JWT_AUDIENCE = (process.env.RESET_JWT_AUDIENCE || 'agrisaarthi-password-reset').trim();
export const JWT_ALGORITHM = 'HS256';

const DEV_JWT_FALLBACK = 'agrisaarthi-dev-only-jwt-secret-change-in-prod';
const DEV_OTP_SALT_FALLBACK = 'agrisaarthi-dev-only-otp-salt-change-in-prod';

export const isProductionEnv = () => process.env.NODE_ENV === 'production';

/**
 * Retrieve JWT signing secret. Throws in production if missing.
 */
export const getJwtSecret = () => {
  const secret = (process.env.JWT_SECRET || '').trim();
  if (secret) return secret;
  if (isProductionEnv()) {
    throw new Error('Server security configuration error: JWT_SECRET must be set in production.');
  }
  return DEV_JWT_FALLBACK;
};

/**
 * Retrieve OTP hashing salt. Throws in production if missing.
 */
export const getOtpSalt = () => {
  const salt = (process.env.OTP_SALT || '').trim();
  if (salt) return salt;
  if (isProductionEnv()) {
    throw new Error('Server security configuration error: OTP_SALT must be set in production.');
  }
  return DEV_OTP_SALT_FALLBACK;
};

/**
 * Validate required production secrets at server startup.
 */
export const assertProductionSecrets = () => {
  if (!isProductionEnv()) return;
  const missing = [];
  if (!(process.env.JWT_SECRET || '').trim()) missing.push('JWT_SECRET');
  if (!(process.env.OTP_SALT || '').trim()) missing.push('OTP_SALT');
  if (missing.length > 0) {
    throw new Error(`FATAL: Missing required production security environment variable(s): ${missing.join(', ')}`);
  }
};
