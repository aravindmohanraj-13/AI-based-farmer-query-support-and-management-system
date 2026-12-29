/**
 * telegramOtpService.js
 * Zero-cost, cryptographic phone ownership verification using Telegram's official Bot API.
 *
 * Security model:
 * - No credit card, no paid SMS gateway, no DLT charges ($0 forever over HTTPS port 443).
 * - Never trusts user-typed phone numbers. Telegram verifies the SIM number natively.
 * - Requires message.contact.user_id === message.from.id (rejects forwarded/spoofed contacts).
 * - Verifies webhook origin with X-Telegram-Bot-Api-Secret-Token (timing-safe comparison).
 * - Stores ONLY a salted SHA-256 hash of the one-time deep-link token in otp_verifications.
 * - 5-minute expiration, 60-second resend cooldown, 5 requests / 15-minute rate limit.
 * - Reuses existing otp_verifications table (zero DB schema changes).
 *   While PENDING, stores "tg:<chatId>" in user_id to persist the chat binding across restarts.
 */

import crypto from 'crypto';
import axios from 'axios';
import OtpService from './OtpService.js';
import { getOtpVerificationDb } from '../models/OtpVerification.js';

class TelegramOtpService {
  constructor() {
    this.expiryMs = (parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10) || 5) * 60 * 1000;
    this.resendCooldownMs = 60 * 1000;
    this.maxRequestsPerWindow = 5;
    this.windowMs = 15 * 60 * 1000;
  }

  getBotToken() {
    return (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  }

  getBotUsername() {
    return (process.env.TELEGRAM_BOT_USERNAME || '').trim().replace(/^@/, '');
  }

  getWebhookSecret() {
    return (process.env.TELEGRAM_WEBHOOK_SECRET || '').trim();
  }

  getSalt() {
    return (process.env.OTP_SALT || 'agrisaarthi_secure_otp_salt_2026_x7k').trim();
  }

  isConfigured() {
    return Boolean(this.getBotToken() && this.getBotUsername() && this.getWebhookSecret());
  }

  hashToken(token) {
    return crypto.createHash('sha256').update(String(token).trim() + this.getSalt()).digest('hex');
  }

  timingSafeEqualStr(a, b) {
    try {
      const bufA = Buffer.from(String(a), 'utf8');
      const bufB = Buffer.from(String(b), 'utf8');
      if (bufA.length !== bufB.length) return false;
      return crypto.timingSafeEqual(bufA, bufB);
    } catch {
      return false;
    }
  }

  validateIndianPhone(phone) {
    const normalized = OtpService.normalizePhone(phone);
    if (!normalized) return null;
    const digits = normalized.replace(/\D/g, '');
    const tenDigit = digits.length === 12 && digits.startsWith('91')
      ? digits.slice(2)
      : (digits.length === 10 ? digits : '');
    if (!/^[6-9]\d{9}$/.test(tenDigit)) return null;
    return `+91${tenDigit}`;
  }

  async sendTelegramMessage(chatId, text, replyMarkup = undefined) {
    const token = this.getBotToken();
    if (!token) return;
    const url = `https://api.telegram.org/bot${token}/sendMessage`;
    const body = { chat_id: chatId, text };
    if (replyMarkup) body.reply_markup = replyMarkup;
    await axios.post(url, body, { timeout: 10000 });
  }

  /**
   * Create a single-use phone verification session and return a Telegram deep link.
   */
  async startPhoneVerification({ phone, purpose = 'REGISTRATION' }) {
    if (!this.isConfigured()) {
      throw new Error('Telegram phone verification is not configured on the server yet. Please contact the administrator.');
    }

    const normalizedPhone = this.validateIndianPhone(phone);
    if (!normalizedPhone) {
      throw new Error('Please enter a valid 10-digit Indian mobile number.');
    }

    const OtpDb = getOtpVerificationDb();
    const now = Date.now();
    const existing = await OtpDb.find({ phone: normalizedPhone, type: 'telegram' });
    const recent = existing.filter(r => new Date(r.created_at || r.createdAt).getTime() > now - this.windowMs);

    if (recent.length >= this.maxRequestsPerWindow) {
      throw new Error('Too many verification attempts for this mobile number. Please wait 15 minutes and try again.');
    }

    if (existing.length > 0) {
      const sorted = existing.sort((a, b) => new Date(b.created_at || b.createdAt) - new Date(a.created_at || a.createdAt));
      const latestTime = new Date(sorted[0].created_at || sorted[0].createdAt).getTime();
      if (now - latestTime < this.resendCooldownMs) {
        const remainingSec = Math.ceil((this.resendCooldownMs - (now - latestTime)) / 1000);
        throw new Error(`Please wait ${remainingSec} seconds before starting a new phone verification.`);
      }

      for (const old of existing) {
        if (old.status === 'PENDING' && old.purpose === purpose) {
          await OtpDb.findByIdAndUpdate(old.id, { status: 'EXPIRED' });
        }
      }
    }

    // 128-bit cryptographically random token (32 hex chars, fits Telegram 64-char start param limit)
    const rawToken = crypto.randomBytes(16).toString('hex');
    const tokenHash = this.hashToken(rawToken);
    const verificationId = 'tgv_' + crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(now + this.expiryMs);

    await OtpDb.create({
      id: verificationId,
      user_id: null,
      email: null,
      phone: normalizedPhone,
      type: 'telegram',
      otp_hash: tokenHash,
      purpose,
      status: 'PENDING',
      email_sent: 0,
      sms_sent: 1,
      email_verified: 0,
      phone_verified: 0,
      attempt_count: 0,
      resend_count: recent.length,
      expires_at: expiresAt
    });

    const botUsername = this.getBotUsername();
    const deepLink = `https://t.me/${botUsername}?start=${rawToken}`;

    return {
      success: true,
      verificationId,
      channel: 'telegram',
      botUsername,
      deepLink,
      phoneMasked: OtpService.maskPhone(normalizedPhone),
      expiresIn: Math.floor(this.expiryMs / 1000),
      expiresAt: expiresAt.toISOString(),
      message: 'Open Telegram, tap Start, and share your phone number to verify ownership.'
    };
  }

  /**
   * Poll verification status (safe metadata only — never exposes token/hash/chatId).
   */
  async getPhoneVerificationStatus(verificationId) {
    if (!verificationId || typeof verificationId !== 'string') {
      return { success: false, message: 'Verification ID is required.' };
    }

    const OtpDb = getOtpVerificationDb();
    const record = await OtpDb.findById(verificationId);
    if (!record || record.type !== 'telegram') {
      return { success: false, message: 'Phone verification session not found.' };
    }

    const now = new Date();
    const expiresAt = new Date(record.expires_at || record.expiresAt);
    const isExpired = now > expiresAt || record.status === 'EXPIRED';

    if (isExpired && record.status === 'PENDING') {
      await OtpDb.findByIdAndUpdate(record.id, { status: 'EXPIRED' });
    }

    return {
      success: true,
      verificationId: record.id,
      channel: 'telegram',
      status: isExpired && record.status === 'PENDING' ? 'EXPIRED' : record.status,
      verified: record.status === 'VERIFIED' && Number(record.phone_verified) === 1,
      phoneMasked: record.phone ? OtpService.maskPhone(record.phone) : null,
      expiresAt: record.expires_at || record.expiresAt
    };
  }

  /**
   * Verify incoming Telegram Bot API webhook update.
   */
  async handleWebhookUpdate(update, secretHeader) {
    const expectedSecret = this.getWebhookSecret();
    if (!expectedSecret || !secretHeader || !this.timingSafeEqualStr(secretHeader, expectedSecret)) {
      return { authorized: false, statusCode: 401, message: 'Unauthorized webhook request.' };
    }

    const message = update?.message;
    if (!message || !message.chat || !message.from) {
      return { authorized: true, statusCode: 200, handled: false };
    }

    const chatId = message.chat.id;
    const fromUserId = message.from.id;
    const OtpDb = getOtpVerificationDb();

    // Step 1: User tapped deep link (/start <token>)
    if (typeof message.text === 'string' && message.text.startsWith('/start')) {
      const parts = message.text.trim().split(/\s+/);
      const rawToken = parts[1] || '';

      if (!rawToken || rawToken.length < 16) {
        await this.sendTelegramMessage(
          chatId,
          'Welcome to AgriSaarthi Phone Verification! Please start verification from the AgriSaarthi registration page.'
        );
        return { authorized: true, statusCode: 200, handled: true };
      }

      const tokenHash = this.hashToken(rawToken);
      const candidates = await OtpDb.find({ type: 'telegram', otp_hash: tokenHash });
      const record = candidates.find(r => r.status === 'PENDING');

      if (!record) {
        await this.sendTelegramMessage(
          chatId,
          'This verification link is invalid or already used. Please return to AgriSaarthi and click Verify Phone again.'
        );
        return { authorized: true, statusCode: 200, handled: true };
      }

      const expiresAt = new Date(record.expires_at || record.expiresAt);
      if (new Date() > expiresAt) {
        await OtpDb.findByIdAndUpdate(record.id, { status: 'EXPIRED' });
        await this.sendTelegramMessage(
          chatId,
          'This verification link has expired (5-minute limit). Please return to AgriSaarthi and request a new link.'
        );
        return { authorized: true, statusCode: 200, handled: true };
      }

      // Bind this Telegram user ID to the pending session inside MySQL (zero schema changes)
      const tgKey = `tg:${fromUserId}`;
      // Clear any older pending Telegram bindings for the same user so contact matches the latest link
      const oldBound = await OtpDb.find({ type: 'telegram', user_id: tgKey });
      for (const old of oldBound) {
        if (old.id !== record.id && old.status === 'PENDING') {
          await OtpDb.findByIdAndUpdate(old.id, { user_id: null });
        }
      }
      await OtpDb.findByIdAndUpdate(record.id, { user_id: tgKey });

      await this.sendTelegramMessage(
        chatId,
        `Tap the button below to verify ownership of your phone number (${OtpService.maskPhone(record.phone)}) for AgriSaarthi.`,
        {
          keyboard: [[{ text: '📱 Share My Phone Number', request_contact: true }]],
          resize_keyboard: true,
          one_time_keyboard: true
        }
      );
      return { authorized: true, statusCode: 200, handled: true };
    }

    // Step 2: User tapped "Share My Phone Number"
    if (message.contact) {
      const contact = message.contact;

      // Critical anti-spoofing check: contact MUST belong to the Telegram sender
      if (!contact.user_id || String(contact.user_id) !== String(fromUserId)) {
        await this.sendTelegramMessage(
          chatId,
          'Security check failed: please tap "Share My Phone Number" to share your own Telegram-verified number, not someone else\'s contact card.'
        );
        return { authorized: true, statusCode: 200, handled: true, rejected: 'contact_owner_mismatch' };
      }

      const tgKey = `tg:${fromUserId}`;
      const bound = await OtpDb.find({ type: 'telegram', user_id: tgKey });
      const pendingList = bound
        .filter(r => r.status === 'PENDING')
        .sort((a, b) => new Date(b.created_at || b.createdAt) - new Date(a.created_at || a.createdAt));

      if (pendingList.length === 0) {
        await this.sendTelegramMessage(
          chatId,
          'No active verification session found. Please return to the AgriSaarthi registration page and click Verify Phone again.',
          { remove_keyboard: true }
        );
        return { authorized: true, statusCode: 200, handled: true };
      }

      const record = pendingList[0];
      const expiresAt = new Date(record.expires_at || record.expiresAt);
      if (new Date() > expiresAt) {
        await OtpDb.findByIdAndUpdate(record.id, { status: 'EXPIRED' });
        await this.sendTelegramMessage(
          chatId,
          'This verification session has expired. Please start again on the AgriSaarthi registration page.',
          { remove_keyboard: true }
        );
        return { authorized: true, statusCode: 200, handled: true };
      }

      const sharedPhone = this.validateIndianPhone(contact.phone_number);
      if (!sharedPhone || sharedPhone !== record.phone) {
        const attempts = (Number(record.attempt_count) || 0) + 1;
        await OtpDb.findByIdAndUpdate(record.id, {
          attempt_count: attempts,
          status: attempts >= 5 ? 'LOCKED' : 'PENDING'
        });
        await this.sendTelegramMessage(
          chatId,
          `Phone number mismatch. The number on your Telegram account does not match ${OtpService.maskPhone(record.phone)}. Please enter the same mobile number on AgriSaarthi and try again.`,
          { remove_keyboard: true }
        );
        return { authorized: true, statusCode: 200, handled: true, rejected: 'phone_mismatch' };
      }

      await OtpDb.findByIdAndUpdate(record.id, {
        status: 'VERIFIED',
        phone_verified: 1,
        verified_at: new Date()
      });

      console.log(`✅ [TelegramOtpService] Phone ownership verified for session ${record.id} (${OtpService.maskPhone(record.phone)})`);

      await this.sendTelegramMessage(
        chatId,
        '✅ Your phone number has been verified for AgriSaarthi! Please return to your browser to finish registering.',
        { remove_keyboard: true }
      );
      return { authorized: true, statusCode: 200, handled: true, verified: true };
    }

    return { authorized: true, statusCode: 200, handled: false };
  }
}

export default new TelegramOtpService();
