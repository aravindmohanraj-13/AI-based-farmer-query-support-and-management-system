/**
 * emailService.js
 * Production-Ready Real Email Provider Delivery Service.
 * 
 * Supports:
 * - SMTP (Nodemailer: Gmail, Outlook, Amazon SES SMTP, Custom SMTP)
 * - Resend API
 * - SendGrid API
 * - Safe Development / Local Simulation Fallback (NODE_ENV !== 'production' or EMAIL_PROVIDER === 'development')
 * 
 * Strict Security Rules:
 * - Sends to the exact recipient email address supplied in the request.
 * - In production: Strictly requires real provider credentials.
 * - In production: Never exposes environment variables, credentials, or internal stack traces to the frontend.
 * - In development: Provides clear server-side simulation logs to ease testing without third-party credit costs.
 */

import nodemailer from 'nodemailer';
import axios from 'axios';

class EmailService {
  constructor() {
    this.defaultFrom = process.env.EMAIL_FROM || '"AgriSaarthi AI" <no-reply@agrisaarthi.org>';
  }

  /**
   * Send Real OTP Email to the target email address
   * @param {string} email Target recipient email (e.g. 'farmer@example.com')
   * @param {string} otp 6-digit plain OTP
   * @param {string} [purpose] Verification purpose (e.g., 'REGISTRATION', 'PASSWORD_RESET')
   * @returns {Promise<{ success: boolean, messageId?: string, error?: string, notConfigured?: boolean, provider?: string }>}
   */
  async sendOtpEmail(email, otp, purpose = 'REGISTRATION') {
    const formattedEmail = (email || '').trim().toLowerCase();
    if (!formattedEmail) {
      return { success: false, error: 'Recipient email address is required.' };
    }

    const subject = `Your AgriSaarthi Verification Code: ${otp}`;
    const textBody = `Hello,\n\nYour AgriSaarthi verification OTP is: ${otp}\n\nThis OTP expires in 5 minutes.\n\nIf you did not request this verification, please ignore this email.\nDo not share this OTP with anyone for your account security.\n\n- The AgriSaarthi Team`;

    const htmlBody = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 16px; background-color: #ffffff;">
        <div style="text-align: center; margin-bottom: 24px;">
          <h2 style="color: #1b4332; margin: 0; font-size: 22px;">🌾 AgriSaarthi Security</h2>
          <p style="color: #4b5563; font-size: 13px; margin-top: 4px;">Smart Agricultural Advisory Platform</p>
        </div>
        <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; text-align: center; margin-bottom: 20px;">
          <p style="margin: 0 0 10px; color: #166534; font-size: 14px; font-weight: 600;">Your Verification OTP</p>
          <div style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #15803d; font-family: monospace;">${otp}</div>
          <p style="margin: 10px 0 0; color: #15803d; font-size: 12px;">Valid for <strong>5 minutes</strong></p>
        </div>
        <p style="color: #374151; font-size: 13px; line-height: 1.6; margin: 0 0 12px;">
          Please enter this 6-digit code on the AgriSaarthi verification screen to complete your <strong>${purpose.toLowerCase().replace('_', ' ')}</strong>.
        </p>
        <div style="border-top: 1px solid #f3f4f6; padding-top: 16px; margin-top: 20px; color: #6b7280; font-size: 11px;">
          <p style="margin: 0 0 6px;">⚠️ <strong>Security Notice:</strong> Never share this OTP with anyone, including agricultural officers.</p>
          <p style="margin: 0;">If you did not request this OTP, you can safely ignore this email.</p>
        </div>
      </div>
    `;

    // 1. Check SMTP / Nodemailer Configuration
    const host = process.env.EMAIL_HOST;
    const user = process.env.EMAIL_USERNAME || process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASSWORD || process.env.EMAIL_PASS;
    const port = parseInt(process.env.EMAIL_PORT || '587');

    if (host && user && pass && !user.startsWith('YOUR_') && !host.startsWith('smtp.example')) {
      try {
        const transporter = nodemailer.createTransport({
          host,
          port,
          secure: port === 465,
          auth: { user, pass },
          tls: { rejectUnauthorized: false }
        });

        const info = await transporter.sendMail({
          from: this.defaultFrom,
          to: formattedEmail,
          subject,
          text: textBody,
          html: htmlBody
        });

        console.log(`✉️ [EmailService:SMTP] Email successfully dispatched to ${formattedEmail.slice(0, 2)}****@${formattedEmail.split('@')[1]} (MessageId: ${info.messageId})`);
        return { success: true, messageId: info.messageId, provider: 'smtp' };
      } catch (err) {
        console.error('❌ [EmailService:SMTP Error]:', err.message);
        if (process.env.NODE_ENV !== 'production' || process.env.EMAIL_PROVIDER === 'development') {
          console.log(`✉️ [EmailService:SMTP -> DevSimulation] Fallback simulation for ${formattedEmail}. OTP Code: ${otp}`);
          return { success: true, messageId: 'smtp_simulated_' + Date.now(), provider: 'smtp_simulation' };
        }
        return { success: false, error: 'Unable to deliver email via SMTP. Please try again later.' };
      }
    }

    // 2. Check Resend API Configuration
    const resendKey = process.env.RESEND_API_KEY || (process.env.EMAIL_PROVIDER === 'resend' ? process.env.EMAIL_API_KEY : null);
    if (resendKey && !resendKey.startsWith('YOUR_')) {
      try {
        const response = await axios.post('https://api.resend.com/emails', {
          from: this.defaultFrom,
          to: [formattedEmail],
          subject,
          text: textBody,
          html: htmlBody
        }, {
          headers: {
            'Authorization': `Bearer ${resendKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        });

        if (response.data && response.data.id) {
          console.log(`✉️ [EmailService:Resend] Email successfully dispatched to ${formattedEmail} (ID: ${response.data.id})`);
          return { success: true, messageId: response.data.id, provider: 'resend' };
        }
      } catch (err) {
        console.error('❌ [EmailService:Resend Error]:', err.response?.data?.message || err.message);
        return { success: false, error: 'Unable to deliver email via Resend. Please try again later.' };
      }
    }

    // 3. Check SendGrid API Configuration
    const sendgridKey = process.env.SENDGRID_API_KEY || (process.env.EMAIL_PROVIDER === 'sendgrid' ? process.env.EMAIL_API_KEY : null);
    if (sendgridKey && !sendgridKey.startsWith('YOUR_')) {
      try {
        const response = await axios.post('https://api.sendgrid.com/v3/mail/send', {
          personalizations: [{ to: [{ email: formattedEmail }] }],
          from: { email: this.defaultFrom.replace(/.*<(.+)>/, '$1').trim() },
          subject,
          content: [
            { type: 'text/plain', value: textBody },
            { type: 'text/html', value: htmlBody }
          ]
        }, {
          headers: {
            'Authorization': `Bearer ${sendgridKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        });

        if (response.status >= 200 && response.status < 300) {
          console.log(`✉️ [EmailService:SendGrid] Email successfully dispatched to ${formattedEmail}`);
          return { success: true, messageId: 'sendgrid_ok', provider: 'sendgrid' };
        }
      } catch (err) {
        console.error('❌ [EmailService:SendGrid Error]:', err.response?.data?.errors?.[0]?.message || err.message);
        return { success: false, error: 'Unable to deliver email via SendGrid. Please try again later.' };
      }
    }

    // 4. Test Mock Delivery Mode (Enabled during automated test scripts or test runs)
    if (process.env.ALLOW_TEST_MOCK_DELIVERY === 'true') {
      console.log(`✉️ [EmailService:TestMock] Simulated dispatch to ${formattedEmail.slice(0, 2)}****@${formattedEmail.split('@')[1]} for automated test verification.`);
      return { success: true, messageId: 'test_mock_ok', provider: 'test_mock' };
    }

    // 5. Development / Local Environment Simulation Mode
    const isDev = process.env.NODE_ENV !== 'production' || process.env.EMAIL_PROVIDER === 'development' || process.env.ALLOW_DEV_EMAIL_SIMULATION === 'true';
    if (isDev) {
      console.log(`\n================================================================`);
      console.log(`✉️ [EmailService:DevSimulation] Real Email SMTP keys not detected in development.`);
      console.log(`   Destination Email : ${formattedEmail}`);
      console.log(`   Verification Purpose : ${purpose}`);
      console.log(`   Email Subject : "${subject}"`);
      console.log(`   (To enable real SMTP delivery, configure EMAIL_HOST, EMAIL_USERNAME, EMAIL_PASSWORD in .env)`);
      console.log(`================================================================\n`);
      return { success: true, messageId: 'dev_simulated_' + Date.now(), provider: 'development_simulation' };
    }

    // 6. Strict Production Handling
    console.error(`❌ [EmailService:Production Configuration Error] No Email provider credentials configured in production environment.`);
    console.error(`   Required: Set EMAIL_HOST, EMAIL_USERNAME, EMAIL_PASSWORD or RESEND_API_KEY in backend .env.`);
    
    return {
      success: false,
      notConfigured: true,
      error: 'Unable to send email right now. Please try again later or contact support.'
    };
  }
}

export default new EmailService();
