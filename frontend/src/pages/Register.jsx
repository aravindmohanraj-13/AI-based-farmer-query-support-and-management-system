import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { 
  Sprout, Phone, Lock, User, MapPin, Mail, Globe, 
  AlertCircle, ChevronDown, CheckCircle2, ShieldCheck, RefreshCw, ArrowRight, ExternalLink
} from 'lucide-react';
import { api } from '../services/api';
import { API_BASE_URL } from '../config/apiConfig';
import OtpVerificationModal from '../components/OtpVerificationModal';

export default function Register() {
  const { register } = useAuth();
  const { t, locale, changeLanguage } = useI18n();
  const navigate = useNavigate();

  // Role is always 'farmer'
  const role = 'farmer';

  // Farmer registration fields
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [district, setDistrict] = useState('Kottayam');
  const [language, setLanguage] = useState(locale || 'en');

  useEffect(() => {
    if (locale) {
      setLanguage(locale);
    }
  }, [locale]);

  // Independent Email OTP (Resend) & Phone Ownership Verification (Telegram Bot)
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [activeOtpChannel, setActiveOtpChannel] = useState(null); // 'email'
  const [emailVerificationId, setEmailVerificationId] = useState('');
  const [phoneVerificationId, setPhoneVerificationId] = useState('');
  const [telegramDeepLink, setTelegramDeepLink] = useState('');
  const [phoneExpiresIn, setPhoneExpiresIn] = useState(0);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [targetEmailMasked, setTargetEmailMasked] = useState('');
  const [targetPhoneMasked, setTargetPhoneMasked] = useState('');
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [sendingPhoneOtp, setSendingPhoneOtp] = useState(false);

  const isVerified = emailVerified || phoneVerified;

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Poll Telegram phone verification status every 3s while session is pending
  useEffect(() => {
    if (!phoneVerificationId || phoneVerified || !telegramDeepLink) return;

    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/phone-verify/status/${encodeURIComponent(phoneVerificationId)}`);
        const data = await res.json();
        if (data.success && data.verified) {
          setPhoneVerified(true);
          setTelegramDeepLink('');
          setPhoneExpiresIn(0);
          setError('');
          setSuccessMsg('Mobile number verified via Telegram successfully!');
        } else if (data.status === 'EXPIRED' || data.status === 'LOCKED') {
          setTelegramDeepLink('');
          setPhoneExpiresIn(0);
          setPhoneVerificationId('');
          setError('Phone verification session expired or locked. Please click Verify Phone to try again.');
        }
      } catch {
        // Transient network issue; keep polling until expiry
      }
    }, 3000);

    return () => clearInterval(pollInterval);
  }, [phoneVerificationId, phoneVerified, telegramDeepLink]);

  // Countdown timer for active Telegram link
  useEffect(() => {
    if (!telegramDeepLink || phoneVerified || phoneExpiresIn <= 0) return;
    const timer = setInterval(() => {
      setPhoneExpiresIn(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [telegramDeepLink, phoneVerified, phoneExpiresIn]);

  const handlePhoneChange = (val) => {
    setPhone(val);
    if (phoneVerified || phoneVerificationId || telegramDeepLink) {
      setPhoneVerified(false);
      setPhoneVerificationId('');
      setTelegramDeepLink('');
      setPhoneExpiresIn(0);
      setTargetPhoneMasked('');
    }
  };

  const handleEmailChange = (val) => {
    setEmail(val);
    if (emailVerified || emailVerificationId) {
      setEmailVerified(false);
      setEmailVerificationId('');
      setTargetEmailMasked('');
    }
  };

  const validateForm = (requirePasswords = true) => {
    setError('');

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return false;
    }
    if (!username.trim() || username.trim().length < 3) {
      setError('Username must be at least 3 characters long.');
      return false;
    }

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (!cleanPhone || cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return false;
    }

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return false;
    }

    if (requirePasswords) {
      if (password.length < 6) {
        setError('Password must be at least 6 characters long.');
        return false;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return false;
      }
    }

    return true;
  };

  const handleSendPhoneOtp = async () => {
    const cleanPhone = phone.trim().replace(/\D/g, '');
    const indianTen = cleanPhone.length === 12 && cleanPhone.startsWith('91') ? cleanPhone.slice(2) : cleanPhone;
    if (!/^[6-9]\d{9}$/.test(indianTen)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setError('');
    setSuccessMsg('');
    setSendingPhoneOtp(true);

    try {
      const httpRes = await fetch(`${API_BASE_URL}/auth/phone-verify/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim(), purpose: 'REGISTRATION' })
      });
      const res = await httpRes.json();
      setSendingPhoneOtp(false);

      if (res.success && res.deepLink) {
        setPhoneVerificationId(res.verificationId);
        setTargetPhoneMasked(res.phoneMasked || '');
        setTelegramDeepLink(res.deepLink);
        setPhoneExpiresIn(res.expiresIn || 300);
        setSuccessMsg('Tap "Open Telegram to Verify", press Start, and share your phone number.');
      } else {
        setError(res.message || 'Unable to start phone verification. Please check your mobile number.');
      }
    } catch (err) {
      setSendingPhoneOtp(false);
      setError('Unable to reach phone verification service. Please try again.');
    }
  };

  const handleSendEmailOtp = async () => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setError('');
    setSuccessMsg('');
    setSendingEmailOtp(true);

    try {
      const res = await api.sendEmailOtp(email.trim(), 'REGISTRATION');
      setSendingEmailOtp(false);

      if (res.success) {
        setEmailVerificationId(res.verificationId);
        setTargetEmailMasked(res.targetEmailMasked || res.email || '');
        setActiveOtpChannel('email');
        setOtpModalOpen(true);
        setSuccessMsg(res.message || 'Email OTP sent to your email address.');
      } else {
        setError(res.message || 'Failed to send Email OTP. Please check your email address.');
      }
    } catch (err) {
      setSendingEmailOtp(false);
      setError('Unable to reach Email verification service. Please try again.');
    }
  };

  const handleOtpVerified = async (verifyResult) => {
    if (activeOtpChannel === 'email') {
      setEmailVerified(true);
      setEmailVerificationId(verifyResult.verificationId);
      setSuccessMsg('Email verified successfully!');
    } else if (activeOtpChannel === 'phone') {
      setPhoneVerified(true);
      setPhoneVerificationId(verifyResult.verificationId);
      setSuccessMsg('Mobile number verified successfully!');
    }
    setOtpModalOpen(false);
    setActiveOtpChannel(null);
  };

  const executeRegistration = async () => {
    setLoading(true);
    setError('');

    const payload = {
      fullName: fullName.trim(),
      username: username.trim(),
      phone: phone.trim(),
      email: email.trim(),
      password,
      district,
      language,
      emailVerificationId: emailVerified ? emailVerificationId : '',
      phoneVerificationId: phoneVerified ? phoneVerificationId : '',
      role: 'farmer'
    };

    const result = await register(payload);
    setLoading(false);

    if (result.success) {
      const u = result.user;
      const isProfileDone = u.onboardingCompleted || u.profile_completed || u.isProfileCompleted;
      if (!isProfileDone) {
        navigate('/onboarding');
      } else {
        navigate('/farmer');
      }
    } else {
      setError(result.message || 'Registration failed. Please try again.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm(true)) return;

    if (!emailVerified && !phoneVerified) {
      setError('Please verify either your email or phone number to continue.');
      return;
    }

    await executeRegistration();
  };

  const districts = [
    'Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur',
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha',
    'Malappuram', 'Kozhikode', 'Kannur', 'Kasaragod'
  ];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-gradient-to-br from-[#F8FFF5] via-[#E8F5E9] to-[#E3F2FD] text-[#1B4332] font-sans">
      <div className="w-full max-w-lg bg-white rounded-[28px] border border-[#E5E7EB] p-8 md:p-10 flex flex-col gap-6 relative shadow-xl transform hover:scale-[1.01] transition-transform duration-300">
        
        {/* Brand header */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="bg-[#E8F5E9] p-3.5 rounded-2xl border border-[#C8E6C9] shadow-inner">
            <Sprout className="w-8 h-8 text-[#2E7D32] animate-pulse" />
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#1B4332] mt-2">
            {t('auth.registerTitle')}
          </h2>
          <p className="text-xs text-[#5F6F52]">
            Create a verified farmer account with mobile and email authentication
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs">
            <AlertCircle className="w-5 h-5 text-[#D32F2F] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#1B5E20] text-xs font-semibold">
            <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs font-semibold">
          {/* Full Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
              Full Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name..."
                required
                className="peer w-full h-12 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
              />
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
            </div>
          </div>

          {/* Username */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Username</label>
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter a unique username..."
                required
                className="peer w-full h-12 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
              />
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
            </div>
          </div>

          {/* Phone Number */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Mobile Number</label>
              {phoneVerified || isVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  OTP Required
                </span>
              )}
            </div>
            <div className="relative flex items-center">
              <input
                type="tel"
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="e.g. 9876543210"
                required
                className="peer w-full h-12 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
              />
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
            </div>
          </div>

          {/* Email Address */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Email Address</label>
              {emailVerified || isVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  OTP Required
                </span>
              )}
            </div>
            <div className="relative flex items-center">
              <input
                type="email"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                placeholder="farmer@example.com"
                required
                className="peer w-full h-12 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
              />
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
            </div>
          </div>

          {/* OTP Verification Info Banner */}
          <div className={`rounded-2xl p-3.5 flex flex-col gap-3 text-xs border transition-all ${
            isVerified 
              ? 'bg-[#F0FDF4] border-[#BBF7D0]' 
              : 'bg-[#F9FAFB] border-[#E5E7EB]'
          }`}>
            <div className="flex items-center gap-2.5">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                isVerified ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#E8F5E9] text-[#2E7D32]'
              }`}>
                {isVerified ? <CheckCircle2 className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
              </div>
              <div>
                <p className={`font-bold ${isVerified ? 'text-[#166534]' : 'text-[#1B4332]'}`}>
                  {emailVerified && phoneVerified
                    ? 'Email & Mobile Verified'
                    : emailVerified
                      ? 'Email Verified (Phone Unverified)'
                      : phoneVerified
                        ? 'Phone Verified (Email Unverified)'
                        : 'Verify Email or Phone Number'}
                </p>
                <p className="text-[11px] text-[#5F6F52] leading-tight">
                  {emailVerified && phoneVerified
                    ? 'Both contacts independently verified.'
                    : isVerified
                      ? 'Ready to register! You may optionally verify the other contact too.'
                      : 'Verify either your email address OR mobile number to continue.'}
                </p>
              </div>
            </div>

            {!(emailVerified && phoneVerified) && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleSendEmailOtp}
                  disabled={sendingEmailOtp || emailVerified || !email}
                  className={`flex-1 min-w-[130px] px-3 py-2 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    emailVerified
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-[#2E7D32] hover:bg-[#1B5E20] text-white'
                  }`}
                >
                  {sendingEmailOtp ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : emailVerified ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>{emailVerified ? 'Email Verified' : (sendingEmailOtp ? 'Sending...' : 'Verify Email')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleSendPhoneOtp}
                  disabled={sendingPhoneOtp || phoneVerified || !phone}
                  className={`flex-1 min-w-[130px] px-3 py-2 rounded-xl font-bold text-xs transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    phoneVerified
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                      : 'bg-[#2E7D32] hover:bg-[#1B5E20] text-white'
                  }`}
                >
                  {sendingPhoneOtp ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : phoneVerified ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <Phone className="w-3.5 h-3.5" />
                  )}
                  <span>{phoneVerified ? 'Phone Verified' : (sendingPhoneOtp ? 'Sending...' : 'Verify Phone')}</span>
                </button>
              </div>
            )}
            {telegramDeepLink && !phoneVerified && (
              <div className="rounded-xl bg-[#E0F2FE] border border-[#7DD3FC] p-3 flex flex-col gap-2 text-[#0C4A6E]">
                <p className="text-[11px] font-semibold leading-snug">
                  Free Telegram Verification for <span className="font-mono font-bold">{targetPhoneMasked || phone}</span>:
                  tap below, press <strong>Start</strong> in Telegram, and tap <strong>Share My Phone Number</strong>.
                </p>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <a
                    href={telegramDeepLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white font-bold text-xs shadow-sm transition-all"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Telegram to Verify</span>
                  </a>
                  <span className="text-[11px] font-mono font-bold text-[#0369A1]">
                    Waiting... {Math.floor(phoneExpiresIn / 60)}:{String(phoneExpiresIn % 60).padStart(2, '0')}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Password</label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password..."
                  required
                  className="peer w-full h-12 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
              </div>
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Confirm Password</label>
              <div className="relative">
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm..."
                  required
                  className="peer w-full h-12 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* District Selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Cultivation District</label>
              <div className="relative">
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="peer w-full h-12 pl-12 pr-10 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  {districts.map(dist => (
                    <option key={dist} value={dist} className="bg-white">{dist}</option>
                  ))}
                </select>
                <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32]" aria-hidden="true" />
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-4 h-4 pointer-events-none" aria-hidden="true" />
              </div>
            </div>

            {/* Preferred Language */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                {t('profile.preferredLanguage') || 'Preferred Language'}
              </label>
              <div className="relative">
                <select
                  value={language}
                  onChange={(e) => {
                    const newLang = e.target.value;
                    setLanguage(newLang);
                    changeLanguage(newLang);
                  }}
                  className="peer w-full h-12 pl-12 pr-10 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  <option value="en" className="bg-white">English</option>
                  <option value="ta" className="bg-white">தமிழ் (Tamil - TA)</option>
                  <option value="ml" className="bg-white">മലയാളം (Malayalam - ML)</option>
                  <option value="kn" className="bg-white">ಕನ್ನಡ (Kannada - KN)</option>
                  <option value="te" className="bg-white">తెలుగు (Telugu - TE)</option>
                  <option value="hi" className="bg-white">हिन्दी (Hindi - HI)</option>
                </select>
                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32]" aria-hidden="true" />
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-4 h-4 pointer-events-none" aria-hidden="true" />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || sendingEmailOtp || sendingPhoneOtp || !isVerified}
            className={`w-full h-13 rounded-2xl font-bold text-white shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 mt-4 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed ${
              isVerified ? 'bg-[#166534] hover:bg-[#14532D]' : 'bg-[#2E7D32] hover:bg-[#1B5E20]'
            }`}
          >
            {loading ? (
              <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" aria-hidden="true" />
            ) : isVerified ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <ArrowRight className="w-5 h-5" />
            )}
            <span>
              {loading 
                ? t('common.loading') 
                : isVerified 
                  ? 'Complete Registration (Verified ✓)' 
                  : 'Verify Email or Phone to Register'}
            </span>
          </button>
        </form>

        <div className="text-center text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-[#2E7D32] font-bold hover:underline">
            Log in
          </Link>
        </div>
      </div>

      {/* Independent OTP Verification Modal */}
      <OtpVerificationModal
        isOpen={otpModalOpen}
        onClose={() => {
          setOtpModalOpen(false);
          setActiveOtpChannel(null);
        }}
        verificationId={activeOtpChannel === 'email' ? emailVerificationId : phoneVerificationId}
        type={activeOtpChannel || 'email'}
        emailMasked={activeOtpChannel === 'email' ? targetEmailMasked : ''}
        phoneMasked={activeOtpChannel === 'phone' ? targetPhoneMasked : ''}
        targetMasked={activeOtpChannel === 'email' ? targetEmailMasked : targetPhoneMasked}
        purpose="REGISTRATION"
        onVerified={handleOtpVerified}
        onVerificationIdChanged={(newId) => {
          if (activeOtpChannel === 'email') setEmailVerificationId(newId);
          if (activeOtpChannel === 'phone') setPhoneVerificationId(newId);
        }}
      />
    </div>
  );
}
