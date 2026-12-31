import express from 'express';
import { 
  register, login, getMe, updatePassword, updateProfile, heartbeat, logout,
  sendOtp, sendVerificationOtp, sendEmailOtp, sendPhoneOtp, verifyOtp, resendOtp, getOtpStatus, getVerificationStatus,
  startPhoneVerify, getPhoneVerifyStatus, telegramWebhook,
  forgotPasswordVerify, forgotPasswordVerifyOtp, forgotPasswordReset
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  authRateLimiter,
  otpSendRateLimiter,
  otpVerifyRateLimiter
} from '../middleware/securityMiddleware.js';

const router = express.Router();

// Authentication endpoints (rate-limited across all aliases)
router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.post('/logout', protect, logout);
router.post('/heartbeat', protect, heartbeat);
router.get('/me', protect, getMe);
router.put('/update-password', authRateLimiter, protect, updatePassword);
router.put('/profile', protect, updateProfile);

// Real OTP Verification endpoints (stricter limits on send & verify; aliases cannot bypass)
router.post('/send-otp', otpSendRateLimiter, sendOtp);
router.post('/send-verification-otp', otpSendRateLimiter, sendVerificationOtp);
router.post('/send-email-otp', otpSendRateLimiter, sendEmailOtp);
router.post('/send-phone-otp', otpSendRateLimiter, sendPhoneOtp);
router.post('/verify-otp', otpVerifyRateLimiter, verifyOtp);
router.post('/resend-otp', otpSendRateLimiter, resendOtp);
router.get('/otp-status/:verificationId', authRateLimiter, getOtpStatus);
router.get('/verification-status/:id', authRateLimiter, getVerificationStatus);

// Legacy Telegram Phone Ownership Verification endpoints (kept intact for existing accounts)
router.post('/phone-verify/start', otpSendRateLimiter, startPhoneVerify);
router.get('/phone-verify/status/:verificationId', authRateLimiter, getPhoneVerifyStatus);
router.post('/telegram-webhook', telegramWebhook);

// Password Recovery endpoints (strict OTP send & verify limits)
router.post('/forgot-password/verify', otpSendRateLimiter, forgotPasswordVerify);
router.post('/forgot-password/verify-otp', otpVerifyRateLimiter, forgotPasswordVerifyOtp);
router.post('/forgot-password/reset', otpVerifyRateLimiter, forgotPasswordReset);

export default router;
