import express from 'express';
import { 
  register, login, getMe, updatePassword, updateProfile, heartbeat, logout,
  sendOtp, sendVerificationOtp, sendEmailOtp, sendPhoneOtp, verifyOtp, resendOtp, getOtpStatus, getVerificationStatus,
  startPhoneVerify, getPhoneVerifyStatus, telegramWebhook,
  forgotPasswordVerify, forgotPasswordVerifyOtp, forgotPasswordReset
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Authentication endpoints
router.post('/register', register);
router.post('/login', login);
router.post('/logout', protect, logout);
router.post('/heartbeat', protect, heartbeat);
router.get('/me', protect, getMe);
router.put('/update-password', protect, updatePassword);
router.put('/profile', protect, updateProfile);

// Real OTP Verification endpoints
router.post('/send-otp', sendOtp);
router.post('/send-verification-otp', sendVerificationOtp);
router.post('/send-email-otp', sendEmailOtp);
router.post('/send-phone-otp', sendPhoneOtp);
router.post('/verify-otp', verifyOtp);
router.post('/resend-otp', resendOtp);
router.get('/otp-status/:verificationId', getOtpStatus);
router.get('/verification-status/:id', getVerificationStatus);

// Zero-cost Telegram Phone Ownership Verification endpoints
router.post('/phone-verify/start', startPhoneVerify);
router.get('/phone-verify/status/:verificationId', getPhoneVerifyStatus);
router.post('/telegram-webhook', telegramWebhook);

// Password Recovery endpoints
router.post('/forgot-password/verify', forgotPasswordVerify);
router.post('/forgot-password/verify-otp', forgotPasswordVerifyOtp);
router.post('/forgot-password/reset', forgotPasswordReset);

export default router;
