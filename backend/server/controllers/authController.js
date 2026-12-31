import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getUserDb } from '../models/User.js';
import { getExpertDb } from '../models/Expert.js';
import { getFarmerDb } from '../models/Farmer.js';
import { getBuyerDb } from '../models/Buyer.js';
import { getOtpVerificationDb } from '../models/OtpVerification.js';
import { runTransaction } from '../config/db.js';
import {
  getJwtSecret,
  JWT_ISSUER,
  JWT_AUDIENCE,
  RESET_JWT_AUDIENCE,
  JWT_ALGORITHM
} from '../config/securityConfig.js';
import OtpService from '../services/OtpService.js';
import TelegramOtpService from '../services/telegramOtpService.js';

const generateToken = (user) => {
  return jwt.sign(
    {
      typ: 'access',
      id: user.id || user._id,
      role: user.role,
      name: user.fullName,
      district: user.district,
      shopName: user.shopName || ''
    },
    getJwtSecret(),
    {
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
      expiresIn: '1h'
    }
  );
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const matchesVerifiedUserContact = (user, verif) => {
  if (!user || !verif) return false;
  if (verif.email) {
    const userEmail = OtpService.normalizeEmail(user.email);
    const verifEmail = OtpService.normalizeEmail(verif.email);
    return Boolean(
      Number(user.emailVerified) === 1 &&
      Number(verif.email_verified) === 1 &&
      userEmail &&
      verifEmail &&
      userEmail === verifEmail
    );
  }
  if (verif.phone) {
    const userPhone = OtpService.normalizePhone(user.phone);
    const verifPhone = OtpService.normalizePhone(verif.phone);
    return Boolean(
      Number(user.phoneVerified) === 1 &&
      Number(verif.phone_verified) === 1 &&
      userPhone &&
      verifPhone &&
      userPhone === verifPhone
    );
  }
  return false;
};

export const register = async (req, res) => {
  try {
    const { 
      fullName, username, password, phone, email, district, language, 
      farmSize, primaryCrop, village, verificationId, emailVerificationId, phoneVerificationId,
      role = 'farmer', shopName, shopAddress, shopLocation
    } = req.body;

    const UserDb = getUserDb();
    const OtpDb = getOtpVerificationDb();
    
    // Normalize contact info
    const normalizedEmail = OtpService.normalizeEmail(email);
    const normalizedPhone = OtpService.normalizePhone(phone);

    // Validation
    if (!fullName || !username || !password) {
      return res.status(400).json({ success: false, message: 'Full name, username, and password are required.' });
    }

    if (!phone || !normalizedPhone) {
      return res.status(400).json({ success: false, message: 'A valid 10-digit mobile number is required.' });
    }

    if (!email || !normalizedEmail) {
      return res.status(400).json({ success: false, message: 'A valid email address is required.' });
    }

    const allUsers = await UserDb.find({});

    // Check if user exists by username
    const userExists = allUsers.find(u => u.username && u.username.toLowerCase() === username.toLowerCase().trim());
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Username is already taken' });
    }

    // Check if phone exists
    const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
    const phoneExists = allUsers.find(u => u.phone && String(u.phone).replace(/\D/g, '').slice(-10) === cleanPhone);
    if (phoneExists) {
      return res.status(400).json({ success: false, message: 'This mobile number is already registered. Please log in.' });
    }

    // Check if email exists
    const emailExists = allUsers.find(u => u.email && u.email.toLowerCase().trim() === normalizedEmail);
    if (emailExists) {
      return res.status(400).json({ success: false, message: 'This email is already registered. Please log in.' });
    }

    // Validate buyer-specific fields if role is buyer
    if (role === 'buyer') {
      if (!shopName || !shopName.trim()) {
        return res.status(400).json({ success: false, message: 'Shop name is required for Buyer / Market Storekeeper.' });
      }
      if (!shopAddress || !shopAddress.trim()) {
        return res.status(400).json({ success: false, message: 'Shop address is required for Buyer / Market Storekeeper.' });
      }
    }

    // Hash password prior to transaction so lock hold time stays minimal
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    const userRole = role === 'buyer' ? 'buyer' : 'farmer';
    const cleanPhoneDigits = String(phone).replace(/\D/g, '').slice(-10);

    // Execute uniqueness checks, atomic OTP consumption (affectedRows === 1),
    // and user/profile creation inside one database transaction with rollback on error.
    const { user, emailVerified, phoneVerified } = await runTransaction(async (tx) => {
      const txUsers = await tx.findAllUsers();
      if (txUsers.find(u => u.username && u.username.toLowerCase() === username.toLowerCase().trim())) {
        throw new HttpError(400, 'Username is already taken');
      }
      if (txUsers.find(u => u.phone && String(u.phone).replace(/\D/g, '').slice(-10) === cleanPhoneDigits)) {
        throw new HttpError(400, 'This mobile number is already registered. Please log in.');
      }
      if (txUsers.find(u => u.email && u.email.toLowerCase().trim() === normalizedEmail)) {
        throw new HttpError(400, 'This email is already registered. Please log in.');
      }

      let eVerified = 0;
      let pVerified = 0;

      // Atomically consume independent email OTP session (purpose === 'REGISTRATION', matched & unconsumed)
      if (emailVerificationId) {
        const consumedEmail = await tx.consumeVerifiedOtp({
          id: emailVerificationId,
          purpose: 'REGISTRATION',
          email: normalizedEmail,
          requireEmailVerified: true
        });
        if (consumedEmail) eVerified = 1;
      }

      // Atomically consume independent phone OTP session (purpose === 'REGISTRATION', matched & unconsumed)
      if (phoneVerificationId) {
        const consumedPhone = await tx.consumeVerifiedOtp({
          id: phoneVerificationId,
          purpose: 'REGISTRATION',
          phone: normalizedPhone,
          requirePhoneVerified: true
        });
        if (consumedPhone) pVerified = 1;
      }

      // Legacy combined verificationId fallback ONLY if BOTH channels were actually sent & verified
      if ((!eVerified || !pVerified) && verificationId) {
        const legacy = await tx.findOtpById(verificationId);
        if (
          legacy &&
          legacy.status === 'VERIFIED' &&
          legacy.purpose === 'REGISTRATION' &&
          (!eVerified ? (legacy.email === normalizedEmail && Number(legacy.email_sent) === 1 && Number(legacy.email_verified) === 1) : true) &&
          (!pVerified ? (legacy.phone === normalizedPhone && Number(legacy.sms_sent) === 1 && Number(legacy.phone_verified) === 1) : true)
        ) {
          const emailMatch = legacy.email === normalizedEmail && Number(legacy.email_sent) === 1 && Number(legacy.email_verified) === 1;
          const phoneMatch = legacy.phone === normalizedPhone && Number(legacy.sms_sent) === 1 && Number(legacy.phone_verified) === 1;
          if (emailMatch || phoneMatch) {
            const consumedLegacy = await tx.consumeVerifiedOtp({
              id: verificationId,
              purpose: 'REGISTRATION',
              email: emailMatch ? normalizedEmail : null,
              phone: phoneMatch ? normalizedPhone : null,
              requireEmailVerified: emailMatch,
              requirePhoneVerified: phoneMatch,
              requireEmailSent: emailMatch,
              requireSmsSent: phoneMatch
            });
            if (consumedLegacy) {
              if (emailMatch) eVerified = 1;
              if (phoneMatch) pVerified = 1;
            }
          }
        }
      }

      // Enforce EITHER email OR phone verification (at least one atomically consumed)
      if (!eVerified && !pVerified) {
        throw new HttpError(400, 'Please verify either your email or phone number to continue.');
      }

      const createdUser = await tx.createUser({
        fullName,
        username,
        password: hashedPassword,
        phone: normalizedPhone || phone,
        email: normalizedEmail || email || '',
        district: district || shopLocation || 'Kottayam',
        language: language || 'en',
        role: userRole,
        status: 'active',
        emailVerified: eVerified,
        phoneVerified: pVerified,
        shopName: userRole === 'buyer' ? shopName.trim() : null,
        shopAddress: userRole === 'buyer' ? shopAddress.trim() : null,
        shopLocation: userRole === 'buyer' ? (shopLocation || district || '').trim() : null,
        onboardingCompleted: userRole === 'buyer' ? 1 : 0
      });

      if (userRole === 'buyer') {
        await tx.createBuyer({
          userId: createdUser.id || createdUser._id.toString(),
          shopName: shopName.trim(),
          shopAddress: shopAddress.trim(),
          shopLocation: (shopLocation || district || '').trim(),
          contactNumber: normalizedPhone || phone,
          email: normalizedEmail || email || '',
          buyerName: fullName
        });
      } else {
        await tx.createFarmer({
          userId: createdUser.id || createdUser._id.toString(),
          farmerId: 'FMR-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
          district: district || 'Kottayam',
          farmSize: farmSize || '0',
          primaryCrop: primaryCrop || '',
          village: village || '',
          queryHistory: []
        });
      }

      return { user: createdUser, emailVerified: eVerified, phoneVerified: pVerified };
    });

    const token = generateToken(user);

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user.id || user._id,
        fullName: user.fullName,
        username: user.username,
        phone: user.phone,
        email: user.email,
        role: user.role,
        district: user.district,
        language: user.language,
        status: user.status,
        shopName: user.shopName || '',
        shopAddress: user.shopAddress || '',
        shopLocation: user.shopLocation || user.district || '',
        emailVerified: Boolean(emailVerified),
        phoneVerified: Boolean(phoneVerified),
        onboardingCompleted: !!user.onboardingCompleted,
        profile_completed: !!user.onboardingCompleted,
        isProfileCompleted: !!user.onboardingCompleted
      }
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'An account with this username, email, or mobile number already exists.' });
    }
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Registration failed. Please try again.' });
  }
};

export const login = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    const identifier = (username || email || '').trim();

    const UserDb = getUserDb();
    let user = await UserDb.findOne({ username: identifier });
    if (!user) {
      user = await UserDb.findOne({ email: identifier });
    }
    if (!user) {
      // Allow logging in by phone number
      user = await UserDb.findOne({ phone: identifier });
    }

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid Username or Password' });
    }

    // Check status if Expert
    if (user.role === 'expert' && user.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Your account has been deactivated. Please contact the administrator.' });
    }

    // Strictly verify against the stored bcrypt password hash (no hardcoded demo password fallback)
    const isMatch = typeof password === 'string' && password.length > 0
      ? await bcrypt.compare(password, user.password)
      : false;

    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid Username or Password' });
    }

    // Update real-time presence on login
    const nowIso = new Date().toISOString();
    user.lastActive = nowIso;
    user.isOnline = true;
    await UserDb.findByIdAndUpdate(user.id || user._id, { lastActive: nowIso, isOnline: true });

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user.id || user._id,
        fullName: user.fullName,
        username: user.username,
        phone: user.phone,
        email: user.email,
        role: user.role,
        district: user.district,
        language: user.language,
        status: user.status,
        isOnline: true,
        lastActive: nowIso,
        shopName: user.shopName || '',
        shopAddress: user.shopAddress || '',
        shopLocation: user.shopLocation || user.district || '',
        emailVerified: Boolean(user.emailVerified),
        phoneVerified: Boolean(user.phoneVerified),
        onboardingCompleted: !!user.onboardingCompleted,
        profile_completed: !!user.onboardingCompleted,
        isProfileCompleted: !!user.onboardingCompleted
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    const UserDb = getUserDb();
    const user = await UserDb.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user.id || user._id,
        fullName: user.fullName,
        username: user.username,
        phone: user.phone,
        email: user.email,
        role: user.role,
        district: user.district,
        language: user.language,
        status: user.status,
        shopName: user.shopName || '',
        shopAddress: user.shopAddress || '',
        shopLocation: user.shopLocation || user.district || '',
        emailVerified: Boolean(user.emailVerified),
        phoneVerified: Boolean(user.phoneVerified),
        onboardingCompleted: !!user.onboardingCompleted,
        profile_completed: !!user.onboardingCompleted,
        isProfileCompleted: !!user.onboardingCompleted
      }
    });
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const UserDb = getUserDb();
    const user = await UserDb.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password does not match' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await UserDb.findByIdAndUpdate(userId, { password: hashedPassword });

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Update password error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { fullName, phone, email, district, language } = req.body;
    const userId = req.user.id;

    const UserDb = getUserDb();
    const user = await UserDb.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const updateData = {};
    if (fullName) updateData.fullName = fullName;
    if (phone) updateData.phone = phone;
    if (email) updateData.email = email;
    if (district) updateData.district = district;
    if (language) updateData.language = language;

    const updatedUser = await UserDb.findByIdAndUpdate(userId, updateData);

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id || updatedUser._id,
        fullName: updatedUser.fullName,
        username: updatedUser.username,
        phone: updatedUser.phone,
        email: updatedUser.email,
        role: updatedUser.role,
        district: updatedUser.district,
        language: updatedUser.language,
        status: updatedUser.status
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// REAL OTP SMS & EMAIL VERIFICATION HANDLERS
// ==========================================

export const sendOtp = async (req, res) => {
  try {
    const { email, phone } = req.body || {};
    // Public OTP endpoints strictly enforce REGISTRATION purpose and null userId.
    // Client-supplied purpose or userId are NEVER trusted.
    const forcedPurpose = 'REGISTRATION';
    const forcedUserId = null;

    if (!email && !phone) {
      return res.status(400).json({ success: false, message: 'A valid email address or mobile number is required.' });
    }

    const UserDb = getUserDb();
    const allUsers = await UserDb.find({});
    if (phone) {
      const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
      if (cleanPhone) {
        const phoneExists = allUsers.find(u => u.phone && String(u.phone).replace(/\D/g, '').slice(-10) === cleanPhone);
        if (phoneExists) {
          return res.status(400).json({ success: false, message: 'This mobile number is already registered. Please log in.' });
        }
      }
    }
    if (email) {
      const normEmail = OtpService.normalizeEmail(email);
      if (normEmail) {
        const emailExists = allUsers.find(u => u.email && u.email.toLowerCase().trim() === normEmail);
        if (emailExists) {
          return res.status(400).json({ success: false, message: 'This email is already registered. Please log in.' });
        }
      }
    }

    const result = await OtpService.createAndSendOtp({
      email,
      phone,
      purpose: forcedPurpose,
      userId: forcedUserId
    });

    res.status(200).json(result);
  } catch (error) {
    console.error('sendOtp error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { verificationId, otp } = req.body || {};
    if (!verificationId || !otp) {
      return res.status(400).json({ success: false, message: 'Verification ID and 6-digit OTP code are required.' });
    }
    // Public verify endpoint strictly checks REGISTRATION purpose and requires verificationId.
    const result = await OtpService.verifyOtp({
      verificationId,
      identifier: null,
      otp,
      purpose: 'REGISTRATION'
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.status(200).json(result);
  } catch (error) {
    console.error('verifyOtp error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to verify OTP right now. Please try again.' });
  }
};

export const resendOtp = async (req, res) => {
  try {
    const { verificationId } = req.body || {};
    // Restrict public resend endpoint strictly to REGISTRATION sessions.
    const result = await OtpService.resendOtp({
      verificationId,
      allowedPurpose: 'REGISTRATION'
    });
    res.status(200).json(result);
  } catch (error) {
    console.error('resendOtp error:', error.message);
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getOtpStatus = async (req, res) => {
  try {
    const verificationId = req.params.verificationId || req.params.id;
    const result = await OtpService.getVerificationStatus(verificationId);
    res.status(200).json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Aliases for compatibility
export const sendVerificationOtp = sendOtp;
export const sendEmailOtp = (req, res) => {
  if (!req.body?.email) {
    return res.status(400).json({ success: false, message: 'A valid email address is required.' });
  }
  return sendOtp({ ...req, body: { ...req.body, phone: null } }, res);
};
export const sendPhoneOtp = (req, res) => {
  if (!req.body?.phone) {
    return res.status(400).json({ success: false, message: 'A valid 10-digit Indian mobile number is required.' });
  }
  return sendOtp({ ...req, body: { ...req.body, email: null } }, res);
};
export const getVerificationStatus = getOtpStatus;

// ==========================================
// ZERO-COST TELEGRAM PHONE VERIFICATION
// ==========================================

export const startPhoneVerify = async (req, res) => {
  try {
    const { phone, purpose = 'REGISTRATION' } = req.body || {};
    if (!phone) {
      return res.status(400).json({ success: false, message: 'A valid 10-digit Indian mobile number is required.' });
    }

    if (purpose === 'REGISTRATION') {
      const UserDb = getUserDb();
      const allUsers = await UserDb.find({});
      const cleanPhone = String(phone).replace(/\D/g, '').slice(-10);
      if (cleanPhone) {
        const phoneExists = allUsers.find(u => u.phone && String(u.phone).replace(/\D/g, '').slice(-10) === cleanPhone);
        if (phoneExists) {
          return res.status(400).json({ success: false, message: 'This mobile number is already registered. Please log in.' });
        }
      }
    }

    const result = await TelegramOtpService.startPhoneVerification({ phone, purpose });
    return res.status(200).json(result);
  } catch (error) {
    console.error('startPhoneVerify error:', error.message);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const getPhoneVerifyStatus = async (req, res) => {
  try {
    const verificationId = req.params.verificationId || req.params.id;
    const result = await TelegramOtpService.getPhoneVerificationStatus(verificationId);
    return res.status(result.success ? 200 : 404).json(result);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to check phone verification status.' });
  }
};

export const telegramWebhook = async (req, res) => {
  try {
    const secretHeader = req.headers['x-telegram-bot-api-secret-token'];
    const result = await TelegramOtpService.handleWebhookUpdate(req.body, secretHeader);
    if (!result.authorized) {
      return res.status(401).json({ ok: false });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('telegramWebhook error:', error.message);
    return res.status(200).json({ ok: true });
  }
};

// ==========================================
// SECURE PASSWORD RECOVERY CONTROLLER
// ==========================================

const generatePasswordResetToken = (userId, verificationId) => {
  return jwt.sign(
    {
      typ: 'password_reset',
      uid: String(userId),
      vid: String(verificationId),
      jti: crypto.randomBytes(16).toString('hex')
    },
    getJwtSecret(),
    {
      algorithm: JWT_ALGORITHM,
      issuer: JWT_ISSUER,
      audience: RESET_JWT_AUDIENCE,
      expiresIn: '10m'
    }
  );
};

const buildGenericRecoveryResponse = (isEmail) => ({
  success: true,
  verificationId: 'v_' + crypto.randomBytes(16).toString('hex'),
  contactType: isEmail ? 'email' : 'mobile phone',
  targetMasked: isEmail ? 'your registered email address' : 'your registered mobile number',
  expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  message: 'If an account matches that contact, a 6-digit verification code has been sent.'
});

export const forgotPasswordVerify = async (req, res) => {
  try {
    const { identifier } = req.body || {};
    if (!identifier || typeof identifier !== 'string' || !identifier.trim()) {
      return res.status(400).json({ success: false, message: 'Email address or Mobile Number is required.' });
    }

    const rawInput = identifier.trim();
    const isEmail = rawInput.includes('@');

    if (isEmail && !OtpService.normalizeEmail(rawInput)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!isEmail && !OtpService.normalizePhone(rawInput)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }

    const UserDb = getUserDb();
    let user = null;
    const normalizedEmail = isEmail ? OtpService.normalizeEmail(rawInput) : null;
    const normalizedPhone = !isEmail ? OtpService.normalizePhone(rawInput) : null;

    if (isEmail) {
      user = await UserDb.findOne({ email: normalizedEmail });
    } else {
      const digitsOnly = rawInput.replace(/\D/g, '');
      const last10 = digitsOnly.slice(-10);

      const possibleLookups = [
        normalizedPhone,
        rawInput,
        digitsOnly,
        last10,
        `+91${last10}`,
        `91${last10}`
      ].filter(Boolean);

      for (const phoneQuery of possibleLookups) {
        user = await UserDb.findOne({ phone: phoneQuery });
        if (user) break;
      }
    }

    // Prevent account enumeration: return identical shape when account is missing
    if (!user) {
      return res.status(200).json(buildGenericRecoveryResponse(isEmail));
    }

    // Verify ownership & prior verification status of the chosen recovery contact
    if (isEmail) {
      const storedEmail = OtpService.normalizeEmail(user.email);
      if (Number(user.emailVerified) !== 1 || !storedEmail || storedEmail !== normalizedEmail) {
        return res.status(200).json(buildGenericRecoveryResponse(true));
      }
    } else {
      const storedPhone = OtpService.normalizePhone(user.phone);
      if (Number(user.phoneVerified) !== 1 || !storedPhone || storedPhone !== normalizedPhone) {
        return res.status(200).json(buildGenericRecoveryResponse(false));
      }
    }

    // Dispatch verification OTP strictly to the user's verified stored contact
    const result = await OtpService.createAndSendOtp({
      email: isEmail ? OtpService.normalizeEmail(user.email) : null,
      phone: !isEmail ? OtpService.normalizePhone(user.phone) : null,
      purpose: 'PASSWORD_RESET',
      userId: user.id || user._id
    });

    const responsePayload = {
      success: true,
      verificationId: result.verificationId,
      contactType: isEmail ? 'email' : 'mobile phone',
      targetMasked: isEmail ? result.targetEmailMasked : result.targetPhoneMasked,
      expiresAt: result.expiresAt,
      message: 'If an account matches that contact, a 6-digit verification code has been sent.'
    };

    // Never expose simulated OTPs in production
    if (process.env.NODE_ENV !== 'production' && result.devSimulatedOtp) {
      responsePayload.devSimulatedOtp = result.devSimulatedOtp;
    }

    return res.status(200).json(responsePayload);
  } catch (error) {
    console.error('❌ [ForgotPassword] Verification error:', error.message);
    return res.status(400).json({
      success: false,
      message: error.message || 'Unable to send verification OTP right now. Please try again later.'
    });
  }
};

export const forgotPasswordVerifyOtp = async (req, res) => {
  try {
    const { verificationId, otp } = req.body || {};
    if (!verificationId || !otp) {
      return res.status(400).json({ success: false, message: 'Verification session and 6-digit OTP code are required.' });
    }

    // Strictly bind lookup to verificationId (never fall back to identifier)
    const result = await OtpService.verifyOtp({
      verificationId,
      identifier: null,
      otp,
      purpose: 'PASSWORD_RESET'
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    const OtpDb = getOtpVerificationDb();
    const verif = await OtpDb.findById(result.verificationId);
    if (
      !verif ||
      verif.status !== 'VERIFIED' ||
      verif.purpose !== 'PASSWORD_RESET' ||
      !verif.user_id
    ) {
      return res.status(400).json({
        success: false,
        message: 'OTP verification session is invalid or expired. Please request a new OTP.'
      });
    }

    const UserDb = getUserDb();
    const user = await UserDb.findById(verif.user_id);
    if (!user || !matchesVerifiedUserContact(user, verif)) {
      await OtpDb.findByIdAndUpdate(verif.id, { status: 'EXPIRED' });
      return res.status(401).json({
        success: false,
        message: 'Recovery contact does not match a verified contact on this account.'
      });
    }

    // Issue a cryptographically signed, short-lived reset token bound to user_id & verificationId
    const resetToken = generatePasswordResetToken(user.id || user._id, verif.id);

    return res.status(200).json({
      success: true,
      verificationId: verif.id,
      resetToken,
      message: 'OTP verified successfully. You may now reset your password.'
    });
  } catch (error) {
    console.error('❌ [ForgotPassword] Verify OTP error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to verify OTP right now. Please try again.' });
  }
};

export const forgotPasswordReset = async (req, res) => {
  try {
    const { resetToken, verificationId, newPassword } = req.body || {};

    if (!newPassword || typeof newPassword !== 'string') {
      return res.status(400).json({ success: false, message: 'New password is required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    // Strictly require signed reset token AND verification session ID (no raw user_id, no identifier fallback)
    if (!resetToken || typeof resetToken !== 'string' || !verificationId) {
      return res.status(401).json({
        success: false,
        message: 'Verified OTP reset session is required. Please verify your OTP first.'
      });
    }

    let secret;
    try {
      secret = getJwtSecret();
    } catch {
      return res.status(500).json({
        success: false,
        message: 'Server security configuration error.'
      });
    }

    let payload;
    try {
      payload = jwt.verify(resetToken, secret, {
        algorithms: [JWT_ALGORITHM],
        issuer: JWT_ISSUER,
        audience: RESET_JWT_AUDIENCE
      });
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Password reset token is invalid or expired. Please request a new OTP.'
      });
    }

    if (
      !payload ||
      payload.typ !== 'password_reset' ||
      !payload.uid ||
      !payload.vid ||
      String(payload.vid) !== String(verificationId)
    ) {
      return res.status(401).json({
        success: false,
        message: 'Password reset token does not match this verification session.'
      });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Atomic conditional OTP consumption + password update inside a single DB transaction
    const resetUser = await runTransaction(async (tx) => {
      const verif = await tx.findOtpById(verificationId);
      if (
        !verif ||
        verif.status !== 'VERIFIED' ||
        verif.purpose !== 'PASSWORD_RESET' ||
        String(verif.user_id) !== String(payload.uid)
      ) {
        throw new HttpError(401, 'Verification session is missing, already used, or expired. Please request a new OTP.');
      }

      const user = await tx.findUserById(payload.uid);
      if (!user) {
        throw new HttpError(404, 'User account not found.');
      }

      if (!matchesVerifiedUserContact(user, verif)) {
        throw new HttpError(401, 'Recovery contact does not match a verified contact on this account.');
      }

      const consumed = await tx.consumeVerifiedOtp({
        id: verificationId,
        purpose: 'PASSWORD_RESET',
        userId: String(payload.uid),
        email: verif.email || null,
        phone: verif.phone || null,
        requireEmailVerified: Boolean(verif.email),
        requirePhoneVerified: Boolean(verif.phone)
      });

      if (!consumed) {
        throw new HttpError(401, 'Verification session is missing, already used, or expired. Please request a new OTP.');
      }

      const updated = await tx.updateUserPassword(user.id || user._id, hashedPassword);
      if (!updated) {
        throw new HttpError(500, 'Unable to update password right now. Please try again.');
      }

      return user;
    });

    console.log(`🔐 [ForgotPassword] Password successfully reset for user: ${resetUser.username || resetUser.id}`);

    return res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. Please log in with your new password.'
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    console.error('❌ [ForgotPassword] Reset password error:', error.message);
    return res.status(500).json({ success: false, message: 'Unable to reset password right now. Please try again.' });
  }
};

// Real-time Presence Heartbeat
export const heartbeat = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (userId) {
      const UserDb = getUserDb();
      const nowIso = new Date().toISOString();
      await UserDb.findByIdAndUpdate(userId, {
        lastActive: nowIso,
        isOnline: true
      });
    }
    res.status(200).json({ success: true, message: 'Heartbeat acknowledged' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// User Logout - marks session offline
export const logout = async (req, res) => {
  try {
    const userId = req.user?.id || req.user?._id;
    if (userId) {
      const UserDb = getUserDb();
      await UserDb.findByIdAndUpdate(userId, {
        isOnline: false,
        lastActive: new Date().toISOString()
      });
    }
    res.status(200).json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

