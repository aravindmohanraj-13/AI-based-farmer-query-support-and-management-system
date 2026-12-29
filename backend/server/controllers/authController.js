import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getUserDb } from '../models/User.js';
import { getExpertDb } from '../models/Expert.js';
import { getFarmerDb } from '../models/Farmer.js';
import { getBuyerDb } from '../models/Buyer.js';
import { getOtpVerificationDb } from '../models/OtpVerification.js';
import OtpService from '../services/OtpService.js';
import TelegramOtpService from '../services/telegramOtpService.js';

const JWT_SECRET = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'agrisaarthi-super-secret-key');

const generateToken = (user) => {
  return jwt.sign(
    { id: user.id || user._id, role: user.role, name: user.fullName, district: user.district, shopName: user.shopName || '' },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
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

    // Verify independent OTP sessions (strictly purpose === 'REGISTRATION', matched & unconsumed)
    let emailVerified = 0;
    let phoneVerified = 0;
    const consumedVerificationIds = [];

    // Check separate emailVerificationId first (recommended independent flow)
    if (emailVerificationId) {
      const eVerif = await OtpDb.findById(emailVerificationId);
      if (
        eVerif &&
        eVerif.status === 'VERIFIED' &&
        eVerif.purpose === 'REGISTRATION' &&
        eVerif.email === normalizedEmail &&
        Number(eVerif.email_verified) === 1
      ) {
        emailVerified = 1;
        consumedVerificationIds.push(eVerif.id);
      }
    }

    // Check separate phoneVerificationId (recommended independent flow)
    if (phoneVerificationId) {
      const pVerif = await OtpDb.findById(phoneVerificationId);
      if (
        pVerif &&
        pVerif.status === 'VERIFIED' &&
        pVerif.purpose === 'REGISTRATION' &&
        pVerif.phone === normalizedPhone &&
        Number(pVerif.phone_verified) === 1
      ) {
        phoneVerified = 1;
        consumedVerificationIds.push(pVerif.id);
      }
    }

    // Legacy combined verificationId fallback ONLY if BOTH channels were actually sent & verified
    if ((!emailVerified || !phoneVerified) && verificationId) {
      const verif = await OtpDb.findById(verificationId);
      if (verif && verif.status === 'VERIFIED' && verif.purpose === 'REGISTRATION') {
        if (!emailVerified && verif.email === normalizedEmail && Number(verif.email_sent) === 1 && Number(verif.email_verified) === 1) {
          emailVerified = 1;
          consumedVerificationIds.push(verif.id);
        }
        if (!phoneVerified && verif.phone === normalizedPhone && Number(verif.sms_sent) === 1 && Number(verif.phone_verified) === 1) {
          phoneVerified = 1;
          consumedVerificationIds.push(verif.id);
        }
      }
    }

    // Enforce BOTH independent OTP verifications for registration
    if (!phoneVerified || !emailVerified) {
      const missing = [];
      if (!emailVerified) missing.push('email address');
      if (!phoneVerified) missing.push('mobile number');
      return res.status(400).json({
        success: false,
        message: `Please verify your ${missing.join(' and ')} by entering the OTP code sent before registering.`
      });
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

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const userRole = role === 'buyer' ? 'buyer' : 'farmer';
    const user = await UserDb.create({
      fullName,
      username,
      password: hashedPassword,
      phone: normalizedPhone || phone,
      email: normalizedEmail || email || '',
      district: district || shopLocation || 'Kottayam',
      language: language || 'en',
      role: userRole,
      status: 'active',
      emailVerified,
      phoneVerified,
      shopName: userRole === 'buyer' ? shopName.trim() : null,
      shopAddress: userRole === 'buyer' ? shopAddress.trim() : null,
      shopLocation: userRole === 'buyer' ? (shopLocation || district || '').trim() : null,
      onboardingCompleted: userRole === 'buyer' ? 1 : 0
    });

    if (userRole === 'buyer') {
      const BuyerDb = getBuyerDb();
      await BuyerDb.create({
        userId: user.id || user._id.toString(),
        shopName: shopName.trim(),
        shopAddress: shopAddress.trim(),
        shopLocation: (shopLocation || district || '').trim(),
        contactNumber: normalizedPhone || phone,
        email: normalizedEmail || email || '',
        buyerName: fullName
      });
    } else {
      // Create corresponding Farmer record
      const FarmerDb = getFarmerDb();
      await FarmerDb.create({
        userId: user.id || user._id.toString(),
        farmerId: 'FMR-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
        district: district || 'Kottayam',
        farmSize: farmSize || '0',
        primaryCrop: primaryCrop || '',
        village: village || '',
        queryHistory: []
      });
    }

    const token = generateToken(user);

    // Consume verified OTP sessions so they cannot be replayed
    for (const usedId of new Set(consumedVerificationIds)) {
      try {
        await OtpDb.findByIdAndUpdate(usedId, { status: 'EXPIRED' });
      } catch (consumeErr) {
        console.warn('OTP consumption warning:', consumeErr.message);
      }
    }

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
        emailVerified: Boolean(user.emailVerified),
        phoneVerified: Boolean(user.phoneVerified),
        onboardingCompleted: !!user.onboardingCompleted,
        profile_completed: !!user.onboardingCompleted,
        isProfileCompleted: !!user.onboardingCompleted
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: error.message });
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

    // Support both the seeded passwords (Password@123 / Admin@123) and the Landing page quick-login password (123456)
    let isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      // Demo password fallback
      const demoUsernames = ['buyer', 'hari_prasad', 'mathew_thomas', 'admin', 'anjali_menon', 'suresh_kumar', 'vedhu', 'vedhu_20', 'test_disease'];
      if (password === '123456' && demoUsernames.includes(user.username.toLowerCase())) {
        isMatch = true;
      }
    }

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
    const { email, phone, purpose = 'REGISTRATION', userId = null } = req.body;
    const UserDb = getUserDb();

    // If purpose is REGISTRATION, check if phone or email is already registered
    if (purpose === 'REGISTRATION') {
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
    }

    const result = await OtpService.createAndSendOtp({
      email,
      phone,
      purpose,
      userId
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
    const { verificationId, identifier, otp, purpose = 'REGISTRATION' } = req.body;
    const result = await OtpService.verifyOtp({ verificationId, identifier, otp, purpose });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.status(200).json(result);
  } catch (error) {
    console.error('verifyOtp error:', error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resendOtp = async (req, res) => {
  try {
    const { verificationId } = req.body;
    const result = await OtpService.resendOtp({ verificationId });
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

export const forgotPasswordVerify = async (req, res) => {
  try {
    const { identifier } = req.body;
    if (!identifier || typeof identifier !== 'string' || !identifier.trim()) {
      return res.status(400).json({ success: false, message: 'Email address or Mobile Number is required.' });
    }

    const rawInput = identifier.trim();
    const isEmail = rawInput.includes('@');
    const UserDb = getUserDb();

    let user = null;

    if (isEmail) {
      const normalizedEmail = OtpService.normalizeEmail(rawInput);
      user = await UserDb.findOne({ email: normalizedEmail || rawInput });
    } else {
      // Flexible lookup for mobile numbers
      const normalizedPhone = OtpService.normalizePhone(rawInput);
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

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'No account found with the provided Email or Mobile Number.'
      });
    }

    // Dispatch verification OTP
    const result = await OtpService.createAndSendOtp({
      email: isEmail ? user.email : null,
      phone: !isEmail ? (user.phone || rawInput) : null,
      purpose: 'PASSWORD_RESET',
      userId: user.id || user._id
    });

    res.status(200).json({
      success: true,
      verificationId: result.verificationId,
      contactType: isEmail ? 'email' : 'mobile phone',
      targetMasked: isEmail ? result.targetEmailMasked : result.targetPhoneMasked,
      expiresAt: result.expiresAt,
      devSimulatedOtp: result.devSimulatedOtp,
      message: `A 6-digit verification code has been sent to your registered ${isEmail ? 'email address' : 'mobile number'}.`
    });
  } catch (error) {
    console.error('❌ [ForgotPassword] Verification error:', error.message);
    res.status(400).json({
      success: false,
      message: error.message || 'Unable to send verification OTP right now. Please try again later.'
    });
  }
};

export const forgotPasswordVerifyOtp = async (req, res) => {
  try {
    const { verificationId, identifier, otp } = req.body;
    if (!otp) {
      return res.status(400).json({ success: false, message: '6-digit OTP code is required.' });
    }

    const result = await OtpService.verifyOtp({
      verificationId,
      identifier,
      otp,
      purpose: 'PASSWORD_RESET'
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    const OtpDb = getOtpVerificationDb();
    const verif = await OtpDb.findById(result.verificationId);

    res.status(200).json({
      success: true,
      verificationId: result.verificationId,
      resetToken: verif ? (verif.user_id || verif.id) : (result.userId || result.verificationId),
      message: 'OTP verified successfully. You may now reset your password.'
    });
  } catch (error) {
    console.error('❌ [ForgotPassword] Verify OTP error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to verify OTP right now. Please try again.' });
  }
};

export const forgotPasswordReset = async (req, res) => {
  try {
    const { resetToken, verificationId, identifier, newPassword } = req.body;
    if (!newPassword) {
      return res.status(400).json({ success: false, message: 'New password is required.' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long.' });
    }

    const UserDb = getUserDb();
    const OtpDb = getOtpVerificationDb();
    let targetUserId = resetToken;

    if (verificationId) {
      const verif = await OtpDb.findById(verificationId);
      if (verif && verif.status === 'VERIFIED') {
        targetUserId = verif.user_id || targetUserId;
        // Invalidate OTP session after successful password reset
        await OtpDb.findByIdAndUpdate(verificationId, { status: 'EXPIRED' });
      }
    }

    let user = null;
    if (targetUserId) {
      user = await UserDb.findById(targetUserId);
    }

    // Fallback if resetToken was identifier
    if (!user && identifier) {
      const normalizedEmail = OtpService.normalizeEmail(identifier);
      const normalizedPhone = OtpService.normalizePhone(identifier);
      user = await UserDb.findOne({ email: normalizedEmail || identifier }) || await UserDb.findOne({ phone: normalizedPhone || identifier });
    }

    if (!user) {
      return res.status(404).json({ success: false, message: 'User session not found or expired. Please start over.' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await UserDb.findByIdAndUpdate(user.id || user._id, { password: hashedPassword });

    console.log(`🔐 [ForgotPassword] Password successfully reset for user: ${user.username || user.email || user.phone}`);

    res.status(200).json({
      success: true,
      message: 'Password has been reset successfully. Please log in with your new password.'
    });
  } catch (error) {
    console.error('❌ [ForgotPassword] Reset password error:', error.message);
    res.status(500).json({ success: false, message: 'Unable to reset password right now. Please try again.' });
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

