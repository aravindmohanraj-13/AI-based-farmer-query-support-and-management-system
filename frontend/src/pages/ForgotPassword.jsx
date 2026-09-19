import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../services/api';
import { Sprout, Phone, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, ChevronLeft, ArrowRight, ShieldCheck, RefreshCw, Mail } from 'lucide-react';

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [verificationId, setVerificationId] = useState('');
  const [targetMasked, setTargetMasked] = useState('');
  const [contactType, setContactType] = useState('mobile phone');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [resetToken, setResetToken] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // 60-second OTP Resend Timer
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    let interval;
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [resendTimer]);

  const handleVerifyUser = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!identifier.trim()) {
      setError('Please enter your registered Email or Mobile Number.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.forgotPasswordVerify(identifier.trim());
      setLoading(false);
      if (res.success) {
        setVerificationId(res.verificationId);
        setTargetMasked(res.targetMasked || '');
        setContactType(res.contactType || 'mobile phone');
        setStep(2);
        setResendTimer(60);
        setSuccess(`A 6-digit verification code has been sent to ${res.targetMasked || 'your registered contact'}.`);
      } else {
        setError(res.message || 'No account found with the provided Email or Mobile Number.');
      }
    } catch (err) {
      setLoading(false);
      setError('Unable to connect to the server. Please try again.');
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!otp || otp.trim().length !== 6) {
      setError('Please enter the complete 6-digit OTP code.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.forgotPasswordVerifyOtp(identifier.trim(), otp.trim(), verificationId);
      setLoading(false);
      if (res.success) {
        setResetToken(res.resetToken);
        setStep(3);
      } else {
        setError(res.message || 'Invalid OTP code. Please try again.');
      }
    } catch (err) {
      setLoading(false);
      setError('Unable to verify OTP right now. Please try again.');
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
        setVerificationId(res.verificationId);
        setResendTimer(60);
        setSuccess(`A fresh 6-digit verification code has been sent to ${res.targetMasked || 'your contact'}.`);
      } else {
        setError(res.message || 'Unable to resend OTP right now. Please try again.');
      }
    } catch (err) {
      setLoading(false);
      setError('Unable to reach server. Please try again.');
    }
  };

  const validatePassword = (pass) => {
    if (pass.length < 6) return 'Password must be at least 6 characters long.';
    return null;
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    const valError = validatePassword(newPassword);
    if (valError) {
      setError(valError);
      return;
    }

    setLoading(true);
    try {
      const res = await api.forgotPasswordReset(resetToken, newPassword, verificationId);
      setLoading(false);
      if (res.success) {
        setStep(4);
      } else {
        setError(res.message || 'Failed to reset password. Please start over.');
      }
    } catch (err) {
      setLoading(false);
      setError('Unable to reset password right now. Please try again.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-gradient-to-br from-[#F8FFF5] via-[#E8F5E9] to-[#E3F2FD] text-[#1B4332] font-sans">
      <div className="w-full max-w-md bg-white rounded-[28px] border border-[#E5E7EB] p-8 md:p-10 flex flex-col gap-6 relative shadow-xl transform hover:scale-[1.01] transition-transform duration-300">
        
        {/* Brand header */}
        <div className="flex flex-col items-center gap-2 text-center">
          <div className="bg-[#E8F5E9] p-3.5 rounded-2xl border border-[#C8E6C9] shadow-inner">
            <Sprout className="w-8 h-8 text-[#2E7D32] animate-pulse" />
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#1B4332] mt-2">
            {step === 4 ? 'Success!' : 'Password Recovery'}
          </h2>
          <p className="text-xs text-[#5F6F52]">
            {step === 1 && 'Enter your registered Email or Mobile Number'}
            {step === 2 && `Enter the 6-digit code sent to ${targetMasked || 'your contact'}`}
            {step === 3 && 'Create a new secure password for your account'}
            {step === 4 && 'Your password has been successfully updated'}
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs">
            <AlertCircle className="w-5 h-5 text-[#D32F2F] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] text-xs font-semibold">
            <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* STEP 1: Verify User Account */}
        {step === 1 && (
          <form onSubmit={handleVerifyUser} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                Email Address or Mobile Number
              </label>
              <div className="relative group">
                <input
                  type="text"
                  required
                  placeholder="e.g. 8072368750 or farmer@example.com"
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
              className="w-full h-13 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-50"
            >
              {loading && <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              <span>{loading ? 'Searching Account...' : 'Continue'}</span>
            </button>

            <div className="text-center text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-4">
              <Link to="/login" className="flex items-center justify-center gap-1 text-[#2E7D32] font-bold hover:underline">
                <ChevronLeft className="w-4 h-4" />
                Back to Login
              </Link>
            </div>
          </form>
        )}

        {/* STEP 2: Verify OTP */}
        {step === 2 && (
          <form onSubmit={handleVerifyOtp} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                6-Digit Verification Code
              </label>
              <div className="relative group">
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  required
                  placeholder="Enter 6-digit OTP code"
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
              className="w-full h-13 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-50"
            >
              {loading && <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              <span>{loading ? 'Verifying OTP...' : 'Verify OTP'}</span>
            </button>

            <div className="flex justify-between items-center text-xs font-semibold">
              <button
                type="button"
                onClick={() => { setStep(1); setOtp(''); setError(''); setSuccess(''); }}
                className="text-[#5F6F52] hover:text-[#1B4332] hover:underline cursor-pointer"
              >
                Change Number / Email
              </button>

              <button
                type="button"
                disabled={resendTimer > 0 || loading}
                onClick={handleResendOtp}
                className={`font-bold cursor-pointer flex items-center gap-1 ${
                  resendTimer > 0 ? 'text-slate-400 cursor-not-allowed' : 'text-[#2E7D32] hover:underline'
                }`}
              >
                {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend Code'}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Reset Password */}
        {step === 3 && (
          <form onSubmit={handleResetPassword} className="flex flex-col gap-5">
            {/* New Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">New Password</label>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter new password (min 6 characters)..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="peer w-full h-13 pl-12 pr-12 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm text-xs font-semibold"
                />
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 hover:text-[#1B4332] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Confirm Password</label>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Confirm new password..."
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
              className="w-full h-13 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-50"
            >
              {loading && <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              <span>{loading ? 'Updating Password...' : 'Reset Password'}</span>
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
              <h4 className="text-base font-bold text-gray-900">Password Reset Complete</h4>
              <p className="text-xs text-gray-600 mt-1">
                Your account password has been updated. You can now log in with your new credentials.
              </p>
            </div>

            <button
              onClick={() => navigate('/login')}
              className="w-full h-13 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 transform active:scale-95"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>Back to Login</span>
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
