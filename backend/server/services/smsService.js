/**
 * smsService.js
 * Production-Ready Real SMS Provider Delivery Service.
 * 
 * Supports:
 * - Twilio SMS Gateway (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER)
 * - Fast2SMS India Gateway (FAST2SMS_API_KEY)
 * - MSG91 India Gateway (MSG91_AUTH_KEY, MSG91_TEMPLATE_ID)
 * - Generic HTTP SMS Webhook Gateway (SMS_GATEWAY_URL)
 * - Safe Development / Local Simulation Fallback (NODE_ENV !== 'production' or SMS_PROVIDER === 'development')
 * 
 * Strict Security Rules:
 * - Sends to the exact recipient phone number supplied in the request.
 * - In production: Strictly requires real provider credentials.
 * - In production: Never exposes environment variables, credentials, or internal stack traces to the frontend.
 * - In development: Provides clear server-side simulation logs to ease testing without third-party credit costs.
 */

import axios from 'axios';

class SmsService {
  constructor() {
    this.senderId = process.env.SMS_SENDER_ID || process.env.SMS_FROM_NUMBER || 'AGRISR';
  }

  /**
   * Send Real OTP SMS to the target phone number
   * @param {string} phoneNumber Normalized E.164 phone number (+919876543210)
   * @param {string} otp 6-digit plain OTP
   * @param {string} [purpose] Verification purpose (e.g., 'REGISTRATION', 'PASSWORD_RESET')
   * @returns {Promise<{ success: boolean, messageId?: string, error?: string, notConfigured?: boolean, provider?: string }>}
   */
  async sendOtpSms(phoneNumber, otp, purpose = 'REGISTRATION') {
    const formattedPhone = (phoneNumber || '').trim();
    if (!formattedPhone) {
      return { success: false, error: 'Recipient phone number is required.' };
    }

    const messageText = `Your AgriSaarthi verification OTP is ${otp}. This OTP expires in 5 minutes. Do not share this OTP with anyone.`;
    const configuredProvider = (process.env.SMS_PROVIDER || '').trim().toLowerCase();
    const isProduction = process.env.NODE_ENV === 'production';

    // 1. Check Fast2SMS Configuration (India — HTTPS API)
    //    Testing/non-DLT: FAST2SMS_ROUTE=q (Quick SMS, default)
    //    Production TRAI DLT-compliant: FAST2SMS_ROUTE=dlt + FAST2SMS_SENDER_ID + FAST2SMS_MESSAGE_ID
    const fast2smsKey = (process.env.FAST2SMS_API_KEY || (configuredProvider === 'fast2sms' ? process.env.SMS_API_KEY : '') || '').trim();
    if (configuredProvider === 'fast2sms' || (fast2smsKey && configuredProvider !== 'twilio' && configuredProvider !== 'msg91')) {
      if (!fast2smsKey || fast2smsKey.startsWith('YOUR_')) {
        return {
          success: false,
          notConfigured: true,
          error: 'SMS verification service is temporarily unavailable. Please try again later.'
        };
      }

      // Strictly validate 10-digit Indian mobile number (starts with 6-9)
      const digitsOnly = formattedPhone.replace(/\D/g, '');
      const indianNumber = digitsOnly.length === 12 && digitsOnly.startsWith('91')
        ? digitsOnly.slice(2)
        : (digitsOnly.length === 10 ? digitsOnly : '');
      if (!/^[6-9]\d{9}$/.test(indianNumber)) {
        return {
          success: false,
          error: 'Please enter a valid 10-digit Indian mobile number.'
        };
      }

      const route = (process.env.FAST2SMS_ROUTE || 'q').trim().toLowerCase();
      const payload = route === 'dlt' && process.env.FAST2SMS_SENDER_ID && process.env.FAST2SMS_MESSAGE_ID
        ? {
            route: 'dlt',
            sender_id: process.env.FAST2SMS_SENDER_ID.trim(),
            message: process.env.FAST2SMS_MESSAGE_ID.trim(),
            variables_values: `${otp}|`,
            numbers: indianNumber
          }
        : {
            route: 'q',
            message: messageText,
            numbers: indianNumber
          };

      try {
        const response = await axios.post(
          'https://www.fast2sms.com/dev/bulkV2',
          payload,
          {
            headers: {
              'authorization': fast2smsKey,
              'Content-Type': 'application/json'
            },
            timeout: 10000
          }
        );

        if (response.status >= 200 && response.status < 300 && response.data && response.data.return === true) {
          console.log(`📱 [SmsService:Fast2SMS] OTP SMS accepted for +91 ******${indianNumber.slice(-4)} (route=${payload.route})`);
          return { success: true, messageId: response.data.request_id || 'fast2sms_ok', provider: 'fast2sms' };
        }

        const providerMsg = Array.isArray(response.data?.message)
          ? response.data.message.join('; ')
          : (response.data?.message || 'Rejected by gateway');
        console.error('❌ [SmsService:Fast2SMS Rejected]:', providerMsg);
        return { success: false, error: 'Unable to deliver SMS OTP right now. Please check your mobile number or try again later.' };
      } catch (err) {
        const errMsg = Array.isArray(err.response?.data?.message)
          ? err.response.data.message.join('; ')
          : (err.response?.data?.message || err.message);
        console.error('❌ [SmsService:Fast2SMS Error]:', errMsg);
        if (!isProduction || configuredProvider === 'development') {
          console.log(`📱 [SmsService:Fast2SMS -> DevSimulation] Fallback simulation for +91 ******${indianNumber.slice(-4)}.`);
          return { success: true, messageId: 'fast2sms_simulated_' + Date.now(), provider: 'fast2sms_simulation' };
        }
        return { success: false, error: 'Unable to deliver SMS OTP right now. Please try again later.' };
      }
    }

    // 2. Check Twilio Configuration
    const twilioSid = process.env.TWILIO_ACCOUNT_SID || process.env.SMS_API_KEY;
    const twilioToken = process.env.TWILIO_AUTH_TOKEN || process.env.SMS_API_SECRET;
    const twilioFrom = process.env.TWILIO_PHONE_NUMBER || process.env.SMS_FROM_NUMBER;

    if (configuredProvider === 'twilio' || (twilioSid && twilioToken && twilioFrom && !twilioSid.startsWith('YOUR_'))) {
      try {
        const authHeader = 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
        const url = `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`;
        const params = new URLSearchParams();
        params.append('To', formattedPhone);
        params.append('From', twilioFrom);
        params.append('Body', messageText);

        const response = await axios.post(url, params.toString(), {
          headers: {
            'Authorization': authHeader,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 10000
        });

        if (response.data && response.data.sid) {
          console.log(`📱 [SmsService:Twilio] SMS successfully dispatched to ${formattedPhone.slice(0, 4)}****${formattedPhone.slice(-3)} (SID: ${response.data.sid})`);
          return { success: true, messageId: response.data.sid, provider: 'twilio' };
        }
        return { success: false, error: 'SMS provider did not confirm OTP delivery. Please try again later.' };
      } catch (err) {
        console.error('❌ [SmsService:Twilio Error]:', err.response?.data?.message || err.message);
        return { success: false, error: 'Unable to deliver SMS via Twilio. Please try again later.' };
      }
    }

    // 3. Check MSG91 Configuration
    const msg91Key = process.env.MSG91_AUTH_KEY || (process.env.SMS_PROVIDER === 'msg91' ? process.env.SMS_API_KEY : null);
    const msg91TemplateId = process.env.MSG91_TEMPLATE_ID;
    if (msg91Key && msg91TemplateId && !msg91Key.startsWith('YOUR_')) {
      try {
        const cleanNumber = formattedPhone.replace('+', '');
        const url = `https://control.msg91.com/api/v5/otp?template_id=${msg91TemplateId}&mobile=${cleanNumber}&authkey=${msg91Key}&otp=${otp}`;
        const response = await axios.get(url, { timeout: 10000 });
        if (response.data && response.data.type === 'success') {
          console.log(`📱 [SmsService:MSG91] OTP SMS successfully dispatched to ${formattedPhone.slice(0, 4)}****${formattedPhone.slice(-3)}`);
          return { success: true, messageId: response.data.request_id || 'msg91_ok', provider: 'msg91' };
        } else {
          console.error('❌ [SmsService:MSG91 Error]:', response.data?.message);
          return { success: false, error: 'MSG91 delivery was rejected by gateway.' };
        }
      } catch (err) {
        console.error('❌ [SmsService:MSG91 Error]:', err.response?.data?.message || err.message);
        return { success: false, error: 'Unable to deliver SMS via MSG91. Please try again later.' };
      }
    }

    // 4. Check Generic SMS Gateway URL
    const gatewayUrl = process.env.SMS_GATEWAY_URL;
    if (gatewayUrl) {
      try {
        const response = await axios.post(gatewayUrl, {
          to: formattedPhone,
          message: messageText,
          otp,
          purpose
        }, {
          headers: process.env.SMS_API_KEY ? { 'Authorization': `Bearer ${process.env.SMS_API_KEY}` } : {},
          timeout: 10000
        });
        if (response.status >= 200 && response.status < 300) {
          return { success: true, messageId: 'gateway_ok', provider: 'custom_gateway' };
        }
      } catch (err) {
        console.error('❌ [SmsService:Gateway Error]:', err.message);
        return { success: false, error: 'Custom SMS gateway delivery failed.' };
      }
    }

    // 5. Test Mock Delivery Mode (Enabled during automated test scripts or test runs)
    if (process.env.ALLOW_TEST_MOCK_DELIVERY === 'true') {
      console.log(`📱 [SmsService:TestMock] Simulated dispatch to ${formattedPhone.slice(0, 4)}****${formattedPhone.slice(-3)} for automated test verification.`);
      return { success: true, messageId: 'test_mock_ok', provider: 'test_mock' };
    }

    // 6. Development / Local Environment Simulation Mode
    // If running in development and no live third-party keys are provided, simulate delivery locally
    // and log the event clearly to the server terminal so development is completely unblocked.
    const isDev = process.env.NODE_ENV !== 'production' || process.env.SMS_PROVIDER === 'development' || process.env.ALLOW_DEV_SMS_SIMULATION === 'true';
    if (isDev) {
      console.log(`\n================================================================`);
      console.log(`📱 [SmsService:DevSimulation] Real SMS keys not detected in development.`);
      console.log(`   Destination Phone : ${formattedPhone}`);
      console.log(`   Verification Purpose : ${purpose}`);
      console.log(`   Generated Message : "${messageText}"`);
      console.log(`   (To enable real SMS delivery, configure TWILIO_* or FAST2SMS_API_KEY in .env)`);
      console.log(`================================================================\n`);
      return { success: true, messageId: 'dev_simulated_' + Date.now(), provider: 'development_simulation' };
    }

    // 7. Strict Production Handling: Log technical setup instructions to server console ONLY
    console.error(`❌ [SmsService:Production Configuration Error] No SMS provider credentials configured in production environment.`);
    console.error(`   Required: Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER or FAST2SMS_API_KEY in backend .env.`);
    
    // Return a clean, user-safe error message to the client (NO raw environment variable names exposed!)
    return {
      success: false,
      notConfigured: true,
      error: 'Unable to send SMS right now. Please try again later or contact support.'
    };
  }
}

export default new SmsService();
