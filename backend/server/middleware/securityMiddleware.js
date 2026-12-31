import path from 'path';

/**
 * Production security headers middleware (zero external dependencies).
 */
export const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=(self)');

  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
};

/**
 * Sliding-window in-memory rate limiter for API and Auth endpoints.
 */
export const createRateLimiter = ({ windowMs = 60 * 1000, max = 120, keyPrefix = 'global', message = 'Too many requests. Please try again shortly.' } = {}) => {
  const hits = new Map();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, Math.max(windowMs, 60 * 1000));
  if (cleanup.unref) cleanup.unref();

  return (req, res, next) => {
    const clientIp = req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${clientIp}`;
    const now = Date.now();

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
    }

    entry.count += 1;
    hits.set(key, entry);

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

    if (entry.count > max) {
      return res.status(429).json({
        success: false,
        error: 'RATE_LIMIT_EXCEEDED',
        message
      });
    }
    next();
  };
};

/**
 * Shared authentication & OTP rate limiters (single source of truth across routes & aliases).
 */
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 60,
  keyPrefix: 'auth',
  message: 'Too many authentication attempts. Please wait a few minutes before retrying.'
});

export const otpSendRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.OTP_SEND_RATE_LIMIT_MAX) || 15,
  keyPrefix: 'otp-send',
  message: 'Too many OTP requests. Please wait a few minutes before requesting another code.'
});

export const otpVerifyRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.OTP_VERIFY_RATE_LIMIT_MAX) || 30,
  keyPrefix: 'otp-verify',
  message: 'Too many verification attempts. Please wait a few minutes before retrying.'
});

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const ALLOWED_DOC_MIMES = new Set([
  ...ALLOWED_IMAGE_MIMES,
  'application/pdf',
  'text/plain'
]);
const ALLOWED_DOC_EXTS = new Set([...ALLOWED_IMAGE_EXTS, '.pdf', '.txt']);

/**
 * Multer fileFilter restricting uploads strictly to safe image formats.
 */
export const imageFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  if (ALLOWED_IMAGE_MIMES.has(mime) && ALLOWED_IMAGE_EXTS.has(ext)) {
    return cb(null, true);
  }
  cb(new Error('Invalid file type. Only JPEG, PNG, WEBP, or GIF images are allowed.'));
};

/**
 * Multer fileFilter for general admin/query document & image uploads.
 */
export const uploadFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();
  if (ALLOWED_DOC_MIMES.has(mime) && ALLOWED_DOC_EXTS.has(ext)) {
    return cb(null, true);
  }
  cb(new Error('Unsupported file type. Only images, PDF, or TXT files are allowed.'));
};
