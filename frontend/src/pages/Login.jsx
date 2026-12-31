import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { Sprout, User, Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function Login() {
  const { user, token, login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(username, password);
    setLoading(false);

    if (result.success) {
      const u = result.user;
      const isProfileDone = u.onboardingCompleted || u.profile_completed || u.isProfileCompleted;
      if (u.role === 'admin') {
        navigate('/admin');
      } else if (u.role === 'expert') {
        navigate('/expert');
      } else if (u.role === 'buyer') {
        navigate('/buyer-dashboard');
      } else if (u.role === 'farmer' && !isProfileDone) {
        navigate('/onboarding');
      } else {
        navigate('/farmer');
      }
    } else {
      setError(result.message);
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
            {t('auth.loginTitle')}
          </h2>
          <p className="text-xs text-[#5F6F52]">
            {t('auth.loginSubtitle')}
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs">
            <AlertCircle className="w-5 h-5 text-[#D32F2F] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Username Input */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="username-input" className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
              {t('auth.usernameLabel')}
            </label>
            <div className="relative group">
              <input
                id="username-input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('auth.usernamePlaceholder')}
                required
                aria-label={t('auth.usernameLabel')}
                className="peer w-full h-13 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
              />
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
            </div>
          </div>

          {/* Password Input */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password-input" className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
              {t('auth.passwordLabel')}
            </label>
            <div className="relative group">
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                required
                aria-label={t('auth.passwordLabel')}
                className="peer w-full h-13 pl-12 pr-12 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
              />
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 hover:text-[#1B4332] focus:outline-none cursor-pointer peer-focus:text-[#2E7D32] transition-colors duration-200"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
          
          <div className="flex justify-end -mt-2">
            <Link to="/forgot-password" className="text-xs text-[#2E7D32] hover:text-[#1B5E20] font-bold hover:underline">
              {t('auth.forgotPassword')}
            </Link>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            aria-label={t('auth.loginAria')}
            className="w-full h-13 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" aria-hidden="true" />
            ) : null}
            <span>{loading ? t('common.loading') : t('auth.loginBtn')}</span>
          </button>
        </form>

        <div className="text-center text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-4">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="text-[#2E7D32] font-bold hover:underline">
            {t('auth.registerBtn')}
          </Link>
        </div>

      </div>
    </div>
  );
}
