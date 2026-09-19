import React, { useState, useEffect, useRef } from 'react';
import { ShieldCheck, Mail, Phone, Clock, RefreshCw, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { api } from '../services/api';

/**
 * OtpVerificationModal
 * Production-Ready 6-digit OTP verification modal supporting Real SMS & Email delivery.
 */
export default function OtpVerificationModal({
  isOpen,
  onClose,
  verificationId,
  targetMasked,
  emailMasked,
  phoneMasked,
  type = 'both', // 'email' | 'phone' | 'both'
  purpose = 'REGISTRATION',
  targetRaw = null,
  onVerified,
  onVerificationIdChanged
}) {
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  // 5-minute overall expiry timer (300 seconds)
  const [expirySeconds, setExpirySeconds] = useState(300);
  
  // 60-second resend cooldown timer
  const [resendCooldown, setResendCooldown] = useState(60);
  const [resending, setResending] = useState(false);
  
  const [currentVerifId, setCurrentVerifId] = useState(verificationId);

  const inputRefs = useRef([]);

  useEffect(() => {
    setCurrentVerifId(verificationId);
    setDigits(['', '', '', '', '', '']);
    setError('');
    setSuccessMsg('');
    setExpirySeconds(300);
    setResendCooldown(60);
  }, [verificationId, isOpen]);

  // Overall expiration countdown
  useEffect(() => {
    if (!isOpen || expirySeconds <= 0) return;
    const timer = setInterval(() => {
      setExpirySeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, expirySeconds]);

  // Resend cooldown countdown
  useEffect(() => {
    if (!isOpen || resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, resendCooldown]);

  // Auto focus first input on open
  useEffect(() => {
    if (isOpen && inputRefs.current[0]) {
      setTimeout(() => inputRefs.current[0]?.focus(), 150);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDigitChange = (index, value) => {
    const cleanVal = value.replace(/\D/g, '');
    
    if (cleanVal.length > 1) {
      handlePasteString(cleanVal);
      return;
    }

    const newDigits = [...digits];
    newDigits[index] = cleanVal;
    setDigits(newDigits);
    setError('');

    if (cleanVal && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pastedData) {
      handlePasteString(pastedData);
    }
  };

  const handlePasteString = (str) => {
    const chars = str.split('').slice(0, 6);
    const newDigits = ['', '', '', '', '', ''];
    chars.forEach((c, idx) => {
      newDigits[idx] = c;
    });
    setDigits(newDigits);
    setError('');
    
    const nextIdx = Math.min(chars.length, 5);
    inputRefs.current[nextIdx]?.focus();
  };

  const otpValue = digits.join('');
  const isComplete = otpValue.length === 6;

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    if (!isComplete || submitting) return;

    setSubmitting(true);
    setError('');

    try {
      const res = await api.verifyOtp({
        verificationId: currentVerifId,
        otp: otpValue,
        purpose,
        target: targetRaw
      });

      if (res.success) {
        setSuccessMsg('OTP verified successfully!');
        setTimeout(() => {
          if (onVerified) onVerified(res);
          onClose();
        }, 700);
      } else {
        setError(res.message || 'Invalid OTP code. Please try again.');
        setDigits(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (err) {
      setError('Network connection error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || resending) return;

    setResending(true);
    setError('');
    setSuccessMsg('');

    try {
      const res = await api.resendOtp(currentVerifId);
      if (res.success) {
        setCurrentVerifId(res.verificationId);
        if (onVerificationIdChanged) {
          onVerificationIdChanged(res.verificationId);
        }
        setDigits(['', '', '', '', '', '']);
        setExpirySeconds(300);
        setResendCooldown(60);
        setSuccessMsg(res.message || 'New OTP has been sent.');
        inputRefs.current[0]?.focus();
      } else {
        setError(res.message || 'Failed to resend OTP.');
      }
    } catch (err) {
      setError('Network error while resending OTP.');
    } finally {
      setResending(false);
    }
  };

  const formatTime = (secs) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, '0')}:${remainder.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-2xl border border-gray-100 relative flex flex-col gap-6 transform transition-all">
        
        {/* Close Button */}
        {onClose && (
          <button 
            type="button"
            onClick={onClose} 
            className="absolute top-5 right-5 text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        {/* Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-14 h-14 rounded-2xl bg-green-50 border border-green-200 flex items-center justify-center text-green-700 shadow-inner">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h3 className="text-2xl font-black text-gray-900 tracking-tight mt-1">
            Account Verification
          </h3>
          <p className="text-xs text-gray-500 max-w-xs leading-relaxed">
            Enter the 6-digit OTP code sent to:
          </p>

          {/* Masked Recipients */}
          <div className="flex flex-col gap-1 items-center w-full max-w-xs">
            {emailMasked ? (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 px-3 py-1 rounded-xl w-full justify-center">
                <Mail className="w-3.5 h-3.5 text-green-700 shrink-0" />
                <span className="font-mono">{emailMasked}</span>
              </div>
            ) : null}
            {phoneMasked ? (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 bg-gray-50 border border-gray-200 px-3 py-1 rounded-xl w-full justify-center">
                <Phone className="w-3.5 h-3.5 text-green-700 shrink-0" />
                <span className="font-mono">{phoneMasked}</span>
              </div>
            ) : null}
            {!emailMasked && !phoneMasked && targetMasked ? (
              <span className="font-bold text-gray-800 bg-gray-100 px-2.5 py-1 rounded-md text-xs font-mono">
                {targetMasked}
              </span>
            ) : null}
          </div>
        </div>

        {/* Error / Success Alerts */}
        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-green-50 border border-green-200 text-green-800 text-xs font-semibold animate-pulse">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 6 Digit Inputs Form */}
        <form onSubmit={handleVerify} className="flex flex-col gap-6">
          <div className="flex justify-between items-center gap-2" onPaste={handlePaste}>
            {digits.map((d, index) => (
              <input
                key={index}
                ref={el => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={d}
                onChange={e => handleDigitChange(index, e.target.value)}
                onKeyDown={e => handleKeyDown(index, e)}
                disabled={submitting || expirySeconds <= 0}
                className={`w-12 h-14 md:w-13 md:h-16 text-center text-2xl font-extrabold rounded-2xl border transition-all duration-200 focus:outline-none focus:ring-2 ${
                  d 
                    ? 'border-green-600 bg-green-50/50 text-green-950 ring-green-500/20' 
                    : 'border-gray-300 bg-gray-50/50 text-gray-900 focus:border-green-500 focus:bg-white ring-green-500/20'
                }`}
              />
            ))}
          </div>

          {/* Timer and Expiration */}
          <div className="flex items-center justify-between text-xs font-bold px-1">
            <div className="flex items-center gap-1.5 text-gray-500">
              <Clock className="w-4 h-4 text-green-700" />
              <span>Expires in:</span>
              <span className={`font-mono ${expirySeconds < 60 ? 'text-red-600 animate-pulse' : 'text-gray-900'}`}>
                {formatTime(expirySeconds)}
              </span>
            </div>

            {expirySeconds <= 0 ? (
              <span className="text-red-600 font-bold">Code Expired</span>
            ) : null}
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!isComplete || submitting || expirySeconds <= 0}
            className={`w-full py-3.5 px-4 rounded-xl font-extrabold text-sm text-white transition-all shadow-md flex items-center justify-center gap-2 ${
              isComplete && !submitting && expirySeconds > 0
                ? 'bg-green-700 hover:bg-green-800 active:scale-[0.98]'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none'
            }`}
          >
            {submitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Verify OTP</span>
              </>
            )}
          </button>
        </form>

        {/* Resend Section */}
        <div className="flex items-center justify-center gap-2 pt-2 border-t border-gray-100 text-xs text-gray-500">
          <span>Didn't receive the code?</span>
          {resendCooldown > 0 ? (
            <span className="font-bold text-gray-400 font-mono">
              Resend in {resendCooldown}s
            </span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="font-bold text-green-700 hover:text-green-800 hover:underline flex items-center gap-1"
            >
              {resending && <RefreshCw className="w-3 h-3 animate-spin" />}
              <span>Resend OTP</span>
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
