/**
 * PR #15 Authentication Security Hotfix Regression Test Suite
 *
 * Run from backend/server (after npm ci):
 *   node tests/authSecurityPr15.test.mjs
 *
 * Runs against an isolated local JSON DB inside os.tmpdir() (zero external DB / zero production impact).
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SERVER_DIR = path.resolve(__dirname, '..');
const TEST_CWD = fs.mkdtempSync(path.join(os.tmpdir(), 'agrisaarthi-pr15-test-'));
fs.mkdirSync(path.join(TEST_CWD, 'database'), { recursive: true });
process.chdir(TEST_CWD);

// Force isolated local JSON fallback mode (zero external DB or providers)
process.env.NODE_ENV = 'test';
process.env.ALLOW_JSON_DB_FALLBACK = 'true';
process.env.REQUIRE_MYSQL = 'false';
process.env.JWT_SECRET = 'test-only-jwt-secret-pr15-strong-enough-for-hs256';
process.env.OTP_SALT = 'test-only-otp-salt-pr15-strong';
process.env.OTP_SEND_RATE_LIMIT_MAX = '15';
process.env.OTP_VERIFY_RATE_LIMIT_MAX = '30';
process.env.AUTH_RATE_LIMIT_MAX = '60';
delete process.env.MYSQL_HOST;
delete process.env.MYSQL_URL;
delete process.env.DATABASE_URL;
delete process.env.RESEND_API_KEY;
delete process.env.APPS_SCRIPT_EMAIL_URL;
delete process.env.FAST2SMS_API_KEY;
delete process.env.TWILIO_ACCOUNT_SID;
process.env.EMAIL_PROVIDER = 'development';
process.env.SMS_PROVIDER = 'development';

const load = (rel) => import(pathToFileURL(path.join(SERVER_DIR, rel)).href);
const serverRequire = createRequire(path.join(SERVER_DIR, 'package.json'));

const bcrypt = serverRequire('bcryptjs');
const jwt = serverRequire('jsonwebtoken');

const dbMod = await load('config/db.js');
await dbMod.connectDB();

const secCfg = await load('config/securityConfig.js');
const authCtrl = await load('controllers/authController.js');
const authMw = await load('middleware/authMiddleware.js');
const OtpService = (await load('services/OtpService.js')).default;
const emailService = (await load('services/emailService.js')).default;
const smsService = (await load('services/smsService.js')).default;
const { getUserDb } = await load('models/User.js');
const { getOtpVerificationDb } = await load('models/OtpVerification.js');
const authRoutes = (await load('routes/authRoutes.js')).default;

// Mock outbound email & SMS calls in memory
const sentEmails = [];
const sentSms = [];
emailService.sendOtpEmail = async (email, otp, purpose) => {
  sentEmails.push({ email, otp, purpose });
  return { success: true, messageId: 'mock-email-id', provider: 'mock' };
};
smsService.sendOtpSms = async (phone, otp, purpose) => {
  sentSms.push({ phone, otp, purpose });
  return { success: true, messageId: 'mock-sms-id', provider: 'mock' };
};

const mockRes = () => ({
  statusCode: 200,
  headers: {},
  body: null,
  setHeader(k, v) { this.headers[k] = v; },
  status(c) { this.statusCode = c; return this; },
  json(data) { this.body = data; return this; }
});

const callHandler = async (handler, { body = {}, params = {}, headers = {}, user = null } = {}) => {
  const req = { body, params, headers, user, ip: '127.0.0.1', socket: { remoteAddress: '127.0.0.1' } };
  const res = mockRes();
  await handler(req, res);
  return res;
};

const UserDb = getUserDb();
const OtpDb = getOtpVerificationDb();

const salt = await bcrypt.genSalt(10);
const adminUser = await UserDb.create({
  id: 'u_admin',
  fullName: 'Admin Manager',
  username: 'admin',
  password: await bcrypt.hash('Admin@123', salt),
  phone: '7654321098',
  email: 'admin@agrisaarthi.org',
  role: 'admin',
  district: 'Ernakulam',
  status: 'active',
  emailVerified: 1,
  phoneVerified: 1
});
const farmerPhoneOnly = await UserDb.create({
  id: 'u_farmer_phone',
  fullName: 'Hari Prasad',
  username: 'hari_prasad',
  password: await bcrypt.hash('Password@123', salt),
  phone: '9876543210',
  email: 'hari.unverified@example.com',
  role: 'farmer',
  district: 'Kottayam',
  status: 'active',
  emailVerified: 0,
  phoneVerified: 1
});
const farmerEmailOnly = await UserDb.create({
  id: 'u_farmer_email',
  fullName: 'Anjali Menon',
  username: 'anjali_menon',
  password: await bcrypt.hash('Password@123', salt),
  phone: '9123456780',
  email: 'anjali.verified@example.com',
  role: 'farmer',
  district: 'Thrissur',
  status: 'active',
  emailVerified: 1,
  phoneVerified: 0
});
await UserDb.create({
  id: 'u_expert',
  fullName: 'Dr. Mathew Thomas',
  username: 'mathew_thomas',
  password: await bcrypt.hash('Password@123', salt),
  phone: '8765432109',
  email: 'mathew.thomas@example.com',
  role: 'expert',
  district: 'Kottayam',
  status: 'active',
  emailVerified: 1,
  phoneVerified: 1
});
await UserDb.create({
  id: 'u_buyer',
  fullName: 'Anand Varma',
  username: 'buyer',
  password: await bcrypt.hash('Password@123', salt),
  phone: '9447123450',
  email: 'buyer@agrisaarthi.org',
  role: 'buyer',
  district: 'Kottayam',
  status: 'active',
  emailVerified: 1,
  phoneVerified: 1,
  onboardingCompleted: true
});

let passed = 0;
const pass = (label) => {
  passed += 1;
  console.log(`PASS ${passed}: ${label}`);
};

try {
  // 1 & 2: Public sendOtp & aliases force purpose='REGISTRATION' and userId=null
  const aliases = [
    ['sendOtp', authCtrl.sendOtp, { email: 'spoof1@example.com', purpose: 'PASSWORD_RESET', userId: adminUser.id }],
    ['sendVerificationOtp', authCtrl.sendVerificationOtp, { email: 'spoof2@example.com', purpose: 'PASSWORD_RESET', userId: adminUser.id }],
    ['sendEmailOtp', authCtrl.sendEmailOtp, { email: 'spoof3@example.com', purpose: 'PASSWORD_RESET', userId: adminUser.id }],
    ['sendPhoneOtp', authCtrl.sendPhoneOtp, { phone: '9000011111', purpose: 'PASSWORD_RESET', userId: adminUser.id }]
  ];
  for (const [name, fn, body] of aliases) {
    const res = await callHandler(fn, { body });
    assert.equal(res.statusCode, 200, `${name} should send registration OTP`);
    const rec = await OtpDb.findById(res.body.verificationId);
    assert.equal(rec.purpose, 'REGISTRATION', `${name} must force purpose=REGISTRATION`);
    assert.equal(rec.user_id, null, `${name} must force user_id=null`);
  }
  pass('OTP sending ignores spoofed userId across sendOtp & all aliases');

  const spoofEmailRec = (await OtpDb.find({ email: 'spoof1@example.com' }))[0];
  const spoofOtp = OtpService._devOtps.get(spoofEmailRec.id);
  const vRes = await callHandler(authCtrl.forgotPasswordVerifyOtp, {
    body: { verificationId: spoofEmailRec.id, otp: spoofOtp }
  });
  assert.equal(vRes.statusCode, 400);

  await OtpDb.create({
    id: 'v_pr_resend_block',
    user_id: adminUser.id,
    email: adminUser.email,
    phone: null,
    otp_hash: OtpService.hashOtp('112233'),
    purpose: 'PASSWORD_RESET',
    status: 'PENDING',
    email_sent: 1,
    sms_sent: 0,
    email_verified: 0,
    phone_verified: 0,
    expires_at: new Date(Date.now() + 300000)
  });
  const resendRes = await callHandler(authCtrl.resendOtp, { body: { verificationId: 'v_pr_resend_block' } });
  assert.equal(resendRes.statusCode, 400);
  pass('OTP sending ignores spoofed purpose and resendOtp rejects PASSWORD_RESET');

  // 3: Concurrent double-reset attempts
  const sendRes = await callHandler(authCtrl.forgotPasswordVerify, { body: { identifier: farmerPhoneOnly.phone } });
  assert.equal(sendRes.statusCode, 200);
  const verifyRes = await callHandler(authCtrl.forgotPasswordVerifyOtp, {
    body: { verificationId: sendRes.body.verificationId, otp: sentSms[sentSms.length - 1].otp }
  });
  assert.equal(verifyRes.statusCode, 200);

  const [r1, r2] = await Promise.all([
    callHandler(authCtrl.forgotPasswordReset, {
      body: { resetToken: verifyRes.body.resetToken, verificationId: verifyRes.body.verificationId, newPassword: 'NewPassword@1' }
    }),
    callHandler(authCtrl.forgotPasswordReset, {
      body: { resetToken: verifyRes.body.resetToken, verificationId: verifyRes.body.verificationId, newPassword: 'NewPassword@2' }
    })
  ]);
  assert.deepEqual([r1.statusCode, r2.statusCode].sort(), [200, 401]);
  const winningPw = r1.statusCode === 200 ? 'NewPassword@1' : 'NewPassword@2';
  assert.equal((await callHandler(authCtrl.login, { body: { username: 'hari_prasad', password: winningPw } })).statusCode, 200);
  pass('Concurrent double-reset permits exactly 1 success and rejects the duplicate with 401');

  // 4: Password reset using an unverified email
  const emailBefore = sentEmails.length;
  const otpBeforeE = (await OtpDb.find({ purpose: 'PASSWORD_RESET' })).length;
  const unkE = await callHandler(authCtrl.forgotPasswordVerify, { body: { identifier: 'nobody@example.com' } });
  const unvE = await callHandler(authCtrl.forgotPasswordVerify, { body: { identifier: farmerPhoneOnly.email } });
  assert.equal(unvE.statusCode, 200);
  assert.deepEqual(Object.keys(unvE.body).sort(), Object.keys(unkE.body).sort());
  assert.equal(sentEmails.length, emailBefore);
  assert.equal((await OtpDb.find({ purpose: 'PASSWORD_RESET' })).length, otpBeforeE);
  pass('Password reset via unverified email sends no OTP and leaks no enumeration signal');

  // 5: Password reset using an unverified phone
  const smsBefore = sentSms.length;
  const otpBeforeP = (await OtpDb.find({ purpose: 'PASSWORD_RESET' })).length;
  const unkP = await callHandler(authCtrl.forgotPasswordVerify, { body: { identifier: '9999988888' } });
  const unvP = await callHandler(authCtrl.forgotPasswordVerify, { body: { identifier: farmerEmailOnly.phone } });
  assert.equal(unvP.statusCode, 200);
  assert.deepEqual(Object.keys(unvP.body).sort(), Object.keys(unkP.body).sort());
  assert.equal(sentSms.length, smsBefore);
  assert.equal((await OtpDb.find({ purpose: 'PASSWORD_RESET' })).length, otpBeforeP);
  pass('Password reset via unverified phone sends no OTP and leaks no enumeration signal');

  // 6: OTP contact mismatch & identifier fallback blocked
  await OtpDb.create({
    id: 'v_mismatch_test',
    user_id: adminUser.id,
    email: 'attacker@evil.example',
    phone: null,
    otp_hash: OtpService.hashOtp('654321'),
    purpose: 'PASSWORD_RESET',
    status: 'PENDING',
    email_sent: 1,
    sms_sent: 0,
    email_verified: 0,
    phone_verified: 0,
    expires_at: new Date(Date.now() + 300000)
  });
  assert.equal((await callHandler(authCtrl.forgotPasswordVerifyOtp, { body: { verificationId: 'v_mismatch_test', otp: '654321' } })).statusCode, 401);

  await OtpDb.create({
    id: 'v_mismatch_reset',
    user_id: adminUser.id,
    email: 'attacker2@evil.example',
    phone: null,
    otp_hash: OtpService.hashOtp('111222'),
    purpose: 'PASSWORD_RESET',
    status: 'VERIFIED',
    email_sent: 1,
    sms_sent: 0,
    email_verified: 1,
    phone_verified: 0,
    expires_at: new Date(Date.now() + 300000)
  });
  const forgedMismatchToken = jwt.sign(
    { typ: 'password_reset', uid: adminUser.id, vid: 'v_mismatch_reset', jti: crypto.randomBytes(8).toString('hex') },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', issuer: secCfg.JWT_ISSUER, audience: secCfg.RESET_JWT_AUDIENCE, expiresIn: '10m' }
  );
  assert.equal((await callHandler(authCtrl.forgotPasswordReset, {
    body: { resetToken: forgedMismatchToken, verificationId: 'v_mismatch_reset', newPassword: 'HackedPassword!' }
  })).statusCode, 401);
  assert.equal((await OtpService.verifyOtp({
    verificationId: 'v_does_not_exist',
    identifier: adminUser.email,
    otp: '112233',
    purpose: 'PASSWORD_RESET'
  })).success, false);
  pass('OTP contact mismatch rejected at both verify-otp and reset; identifier fallback blocked');

  // 7: Admin & seeded accounts reject demo password '123456'
  for (const uname of ['admin', 'hari_prasad', 'mathew_thomas', 'buyer']) {
    assert.equal((await callHandler(authCtrl.login, { body: { username: uname, password: '123456' } })).statusCode, 400);
  }
  pass('Admin, Farmer, Expert, and Buyer all reject demo password 123456');

  // 8: Replay, expired, wrong-iss/aud, cross-purpose JWT & missing production secrets
  const eSend = await callHandler(authCtrl.forgotPasswordVerify, { body: { identifier: farmerEmailOnly.email } });
  const eVer = await callHandler(authCtrl.forgotPasswordVerifyOtp, {
    body: { verificationId: eSend.body.verificationId, otp: sentEmails[sentEmails.length - 1].otp }
  });
  assert.equal((await callHandler(authCtrl.forgotPasswordReset, {
    body: { resetToken: eVer.body.resetToken, verificationId: eVer.body.verificationId, newPassword: 'SafeNewPassword@9' }
  })).statusCode, 200);
  assert.equal((await callHandler(authCtrl.forgotPasswordReset, {
    body: { resetToken: eVer.body.resetToken, verificationId: eVer.body.verificationId, newPassword: 'ReplayPassword@9' }
  })).statusCode, 401);

  const expiredToken = jwt.sign(
    { typ: 'password_reset', uid: farmerEmailOnly.id, vid: eVer.body.verificationId, jti: 'exp1' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', issuer: secCfg.JWT_ISSUER, audience: secCfg.RESET_JWT_AUDIENCE, expiresIn: '-10s' }
  );
  assert.equal((await callHandler(authCtrl.forgotPasswordReset, {
    body: { resetToken: expiredToken, verificationId: eVer.body.verificationId, newPassword: 'NewPassword@8' }
  })).statusCode, 401);

  const badIss = jwt.sign(
    { typ: 'password_reset', uid: farmerEmailOnly.id, vid: 'x', jti: 'i1' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', issuer: 'wrong-issuer', audience: secCfg.RESET_JWT_AUDIENCE, expiresIn: '10m' }
  );
  const badAud = jwt.sign(
    { typ: 'password_reset', uid: farmerEmailOnly.id, vid: 'x', jti: 'a1' },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', issuer: secCfg.JWT_ISSUER, audience: secCfg.JWT_AUDIENCE, expiresIn: '10m' }
  );
  assert.equal((await callHandler(authCtrl.forgotPasswordReset, { body: { resetToken: badIss, verificationId: 'x', newPassword: 'NewPassword@8' } })).statusCode, 401);
  assert.equal((await callHandler(authCtrl.forgotPasswordReset, { body: { resetToken: badAud, verificationId: 'x', newPassword: 'NewPassword@8' } })).statusCode, 401);

  let nextCalled = false;
  const protRes = mockRes();
  await authMw.protect({ headers: { authorization: `Bearer ${eVer.body.resetToken}` } }, protRes, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(protRes.statusCode, 401);

  const origEnv = process.env.NODE_ENV;
  const origJwt = process.env.JWT_SECRET;
  const origSalt = process.env.OTP_SALT;
  process.env.NODE_ENV = 'production';
  delete process.env.JWT_SECRET;
  delete process.env.OTP_SALT;
  assert.throws(() => secCfg.getJwtSecret(), /JWT_SECRET/);
  assert.throws(() => secCfg.getOtpSalt(), /OTP_SALT/);
  assert.throws(() => secCfg.assertProductionSecrets(), /JWT_SECRET.*OTP_SALT/);
  process.env.NODE_ENV = origEnv;
  process.env.JWT_SECRET = origJwt;
  process.env.OTP_SALT = origSalt;
  pass('OTP replay, expired/wrong-iss/wrong-aud/cross-purpose JWTs rejected; production fails closed without secrets');

  // 9: Existing logins, flexible atomic registration & route rate limiters
  for (const [username, password, expectedRole] of [
    ['admin', 'Admin@123', 'admin'],
    ['mathew_thomas', 'Password@123', 'expert'],
    ['buyer', 'Password@123', 'buyer'],
    ['anjali_menon', 'SafeNewPassword@9', 'farmer']
  ]) {
    const res = await callHandler(authCtrl.login, { body: { username, password } });
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.user.role, expectedRole);
    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: secCfg.JWT_ISSUER,
      audience: secCfg.JWT_AUDIENCE
    });
    assert.equal(decoded.typ, 'access');
  }

  const eRegSend = await callHandler(authCtrl.sendEmailOtp, { body: { email: 'newfarmer1@example.com' } });
  const eRegVer = await callHandler(authCtrl.verifyOtp, {
    body: { verificationId: eRegSend.body.verificationId, otp: sentEmails[sentEmails.length - 1].otp }
  });
  const [reg1, reg2] = await Promise.all([
    callHandler(authCtrl.register, {
      body: { fullName: 'New Farmer One', username: 'new_farmer_1', password: 'FarmerPass@1', phone: '9888877771', email: 'newfarmer1@example.com', district: 'Kottayam', emailVerificationId: eRegVer.body.verificationId }
    }),
    callHandler(authCtrl.register, {
      body: { fullName: 'New Farmer Two', username: 'new_farmer_2', password: 'FarmerPass@1', phone: '9888877772', email: 'newfarmer1@example.com', district: 'Kottayam', emailVerificationId: eRegVer.body.verificationId }
    })
  ]);
  assert.deepEqual([reg1.statusCode, reg2.statusCode].sort(), [201, 400]);

  const pRegSend = await callHandler(authCtrl.sendPhoneOtp, { body: { phone: '9777766661' } });
  const pRegVer = await callHandler(authCtrl.verifyOtp, {
    body: { verificationId: pRegSend.body.verificationId, otp: sentSms[sentSms.length - 1].otp }
  });
  const regPhone = await callHandler(authCtrl.register, {
    body: { fullName: 'Phone Farmer', username: 'phone_farmer_1', password: 'FarmerPass@1', phone: '9777766661', email: 'phonefarmer1@example.com', district: 'Palakkad', phoneVerificationId: pRegVer.body.verificationId }
  });
  assert.equal(regPhone.statusCode, 201);
  assert.equal(regPhone.body.user.emailVerified, false);
  assert.equal(regPhone.body.user.phoneVerified, true);

  assert.equal((await callHandler(authCtrl.register, {
    body: { fullName: 'Unverified Farmer', username: 'unverified_farmer_1', password: 'FarmerPass@1', phone: '9666655551', email: 'unverified1@example.com', district: 'Wayanad' }
  })).statusCode, 400);

  const requiredLimitedPaths = [
    '/register', '/login', '/update-password',
    '/send-otp', '/send-verification-otp', '/send-email-otp', '/send-phone-otp',
    '/verify-otp', '/resend-otp',
    '/otp-status/:verificationId', '/verification-status/:id',
    '/phone-verify/start', '/phone-verify/status/:verificationId',
    '/forgot-password/verify', '/forgot-password/verify-otp', '/forgot-password/reset'
  ];
  const registeredRoutes = authRoutes.stack
    .filter(layer => layer.route)
    .map(layer => ({ path: layer.route.path, handlersCount: layer.route.stack.length }));
  for (const reqPath of requiredLimitedPaths) {
    const match = registeredRoutes.find(r => r.path === reqPath);
    assert.ok(match && match.handlersCount >= 2, `Route ${reqPath} must have rate limiter middleware attached`);
  }
  pass('Farmer/Admin/Expert/Buyer logins, flexible atomic registration, and all rate-limited routes verified');

  console.log(`\nALL ${passed}/9 PR #15 SECURITY REGRESSION TEST GROUPS PASSED!`);
} finally {
  process.chdir(os.tmpdir());
  try {
    fs.rmSync(TEST_CWD, { recursive: true, force: true });
  } catch (_) {}
}
