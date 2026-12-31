import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { useI18n } from '../contexts/I18nContext';
import { Sprout, Phone, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ChevronLeft, ShieldCheck } from 'lucide-react';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [verificationId, setVerificationId] = useState('');
  const [targetMasked, setTargetMasked] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken, setResetToken] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const interval = setInterval(() => {
      setResendTimer(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleVerifyUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!identifier.trim()) {
      setError(t('forgotPassword.enterIdentifierErr', 'Please enter your registered Email or Mobile Number.'));
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPasswordVerify(identifier.trim());
      setLoading(false);
      if (res.success) {
        setVerificationId(res.verificationId || '');
        setTargetMasked(res.targetMasked || '');
        setStep(2);
        setResendTimer(60);
        setSuccess(
          t('forgotPassword.otpSentGeneric', 'If an account matches that contact, a 6-digit verification code has been sent.')
        );
      } else {
        setError(res.message || t('forgotPassword.sendFailed', 'Unable to send verification OTP right now. Please try again.'));
      }
    } catch {
      setLoading(false);
      setError(t('forgotPassword.serverError', 'Unable to connect to the server. Please try again.'));
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!otp || otp.trim().length !== 6) {
      setError(t('forgotPassword.invalidOtpLen', 'Please enter the complete 6-digit OTP code.'));
      return;
    }
    if (!verificationId) {
      setError(t('forgotPassword.sessionExpired', 'Invalid or expired OTP session. Please request a new code.'));
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPasswordVerifyOtp(identifier.trim(), otp.trim(), verificationId);
      setLoading(false);
      if (res.success && res.resetToken) {
        setResetToken(res.resetToken);
        setVerificationId(res.verificationId || verificationId);
        setStep(3);
      } else {
        setError(res.message || t('forgotPassword.invalidOtp', 'Invalid OTP code. Please try again.'));
      }
    } catch {
      setLoading(false);
      setError(t('forgotPassword.verifyError', 'Unable to verify OTP right now. Please try again.'));
    }
  };

  const handleResendOtp = async () => {
    if (resendTimer > 0 || loading) return;
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await api.forgotPasswordVerify(identifier.trim());
      setLoading(false);
      if (res.success) {
        setVerificationId(res.verificationId || '');
        setTargetMasked(res.targetMasked || targetMasked);
        setResendTimer(60);
        setSuccess(
          t('forgotPassword.otpSentGeneric', 'If an account matches that contact, a 6-digit verification code has been sent.')
        );
      } else {
        setError(res.message || t('forgotPassword.resendFailed', 'Unable to resend OTP right now. Please try again.'));
      }
    } catch {
      setLoading(false);
      setError(t('forgotPassword.serverError', 'Unable to connect to the server. Please try again.'));
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError(t('forgotPassword.passwordMismatch', 'Passwords do not match.'));
      return;
    }
    if (newPassword.length < 6) {
      setError(t('forgotPassword.passwordTooShort', 'Password must be at least 6 characters long.'));
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPasswordReset(resetToken, newPassword, verificationId);
      setLoading(false);
      if (res.success) {
        setResetToken('');
        setVerificationId('');
        setStep(4);
      } else {
        setError(res.message || t('forgotPassword.resetFailed', 'Failed to reset password. Please start over.'));
      }
    } catch {
      setLoading(false);
      setError(t('forgotPassword.resetError', 'Unable to reset password right now. Please try again.'));
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-gradient-to-br from-[#F8FFF5] via-[#E8F5E9] to-[#E3F2FD] text-[#1B4332] font-sans">
      <div className="w-full max-w-md bg-white rounded-[28px] border border-[#E5E7EB] p-6 sm:p-8 md:p-10 flex flex-col gap-6 relative shadow-xl">

        {/* Brand header */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="bg-[#E8F5E9] p-3.5 rounded-2xl border border-[#C8E6C9] shadow-inner">
            <Sprout className="w-8 h-8 text-[#2E7D32] animate-pulse" />
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#1B4332] mt-2">
            {step === 4 ? t('forgotPassword.successTitle', 'Success!') : t('forgotPassword.title', 'Password Recovery')}
          </h2>
          <p className="text-xs text-[#5F6F52]">
            {step === 1 && t('forgotPassword.step1Subtitle', 'Enter your registered Email or Mobile Number (SMS OTP or Email OTP)')}
            {step === 2 && t('forgotPassword.step2Subtitle', 'Enter the 6-digit code sent to {target}', { target: targetMasked || t('forgotPassword.yourContact', 'your registered contact') })}
            {step === 3 && t('forgotPassword.step3Subtitle', 'Create a new secure password for your account')}
            {step === 4 && t('forgotPassword.step4Subtitle', 'Your password has been successfully updated')}
          </p>
        </div>

        {error && (
          <div role="alert" className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs">
            <AlertCircle className="w-5 h-5 text-[#D32F2F] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div role="status" className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] text-xs font-semibold">
            <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* STEP 1: Verify User Account */}
        {step === 1 && (
          <form onSubmit={handleVerifyUser} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                {t('forgotPassword.identifierLabel', 'Email Address or Mobile Number')}
              </label>
              <div className="relative group">
                <input
                  type="text"
                  required
                  placeholder={t('forgotPassword.identifierPlaceholder', 'e.g. 9876543210 or farmer@example.com')}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="peer w-full h-13 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm text-xs font-semibold"
                />
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !identifier.trim()}
              className="w-full h-13 min-h-[48px] rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              <span>{loading ? t('forgotPassword.sendingOtp', 'Sending OTP...') : t('forgotPassword.continueBtn', 'Send OTP')}</span>
            </button>

            <div className="text-center text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-4">
              <Link to="/login" className="flex items-center justify-center gap-1 text-[#2E7D32] font-bold hover:underline">
                <ChevronLeft className="w-4 h-4" />
                {t('forgotPassword.backToLogin', 'Back to Login')}
              </Link>
            </div>
          </form>
        )}

        {/* STEP 2: Verify OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                {t('forgotPassword.otpLabel', '6-Digit Verification Code')}
              </label>
              <div className="relative group">
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  placeholder={t('forgotPassword.otpPlaceholder', 'Enter 6-digit OTP')}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  className="peer w-full h-13 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm text-base font-extrabold font-mono tracking-widest text-center"
                />
                <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full h-13 min-h-[48px] rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              <span>{loading ? t('forgotPassword.verifyingOtp', 'Verifying OTP...') : t('forgotPassword.verifyOtpBtn', 'Verify OTP')}</span>
            </button>

            <div className="flex flex-wrap justify-between items-center gap-2 text-xs font-semibold">
              <button
                type="button"
                onClick={() => { setStep(1); setOtp(''); setError(''); setSuccess(''); setVerificationId(''); }}
                className="text-[#5F6F52] hover:text-[#1B4332] hover:underline cursor-pointer"
              >
                {t('forgotPassword.changeContact', 'Change Number / Email')}
              </button>

              <button
                type="button"
                disabled={resendTimer > 0 || loading}
                onClick={handleResendOtp}
                className={`font-bold flex items-center gap-1 ${
                  resendTimer > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-[#2E7D32] hover:underline cursor-pointer'
                }`}
              >
                {resendTimer > 0
                  ? t('forgotPassword.resendCountdown', 'Resend in {seconds}s', { seconds: resendTimer })
                  : t('forgotPassword.resendBtn', 'Resend Code')}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Reset Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                {t('forgotPassword.newPasswordLabel', 'New Password')}
              </label>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder={t('forgotPassword.newPasswordPlaceholder', 'Enter new password (min 6 characters)...')}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="peer w-full h-13 pl-12 pr-12 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm text-xs font-semibold"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? t('auth.hidePassword', 'Hide password') : t('auth.showPassword', 'Show password')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 hover:text-[#1B4332] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                {t('forgotPassword.confirmPasswordLabel', 'Confirm Password')}
              </label>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder={t('forgotPassword.confirmPasswordPlaceholder', 'Confirm new password...')}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="peer w-full h-13 pl-12 pr-12 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm text-xs font-semibold"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-13 min-h-[48px] rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading && <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              <span>{loading ? t('forgotPassword.updatingPassword', 'Updating Password...') : t('forgotPassword.resetBtn', 'Reset Password')}</span>
            </button>
          </form>
        )}

        {/* STEP 4: Success */}
        {step === 4 && (
          <div className="flex flex-col gap-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-green-50 border border-green-200 flex items-center justify-center text-green-700 mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-base font-bold text-gray-900">{t('forgotPassword.completeTitle', 'Password Reset Complete')}</h4>
              <p className="text-xs text-gray-600 mt-1">
                {t('forgotPassword.completeDesc', 'Your account password has been updated. You can now log in with your new credentials.')}
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="w-full h-13 min-h-[48px] rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>{t('forgotPassword.backToLogin', 'Back to Login')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
