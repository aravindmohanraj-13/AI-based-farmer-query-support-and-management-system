import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { 
  Sprout, Phone, Lock, User, MapPin, Mail, Globe, 
  AlertCircle, ChevronDown 
} from 'lucide-react';
import { api } from '../services/api';


export default function Register() {
  const { register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [district, setDistrict] = useState('Kottayam');
  const [language, setLanguage] = useState('en');
  


  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);



  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    const payload = {
      fullName,
      username,
      phone,
      email,
      password,
      district,
      language
    };

    const result = await register(payload);
    setLoading(false);

    if (result.success) {
      const u = result.user;
      const isProfileDone = u.onboardingCompleted || u.profile_completed || u.isProfileCompleted;
      if (u.role === 'farmer' && !isProfileDone) {
        navigate('/onboarding');
      } else {
        navigate('/farmer');
      }
    } else {
      setError(result.message);
    }
  };

  const districts = ['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur'];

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
            Create a secure farmer account
          </p>
        </div>

        {error && (
          <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs">
            <AlertCircle className="w-5 h-5 text-[#D32F2F] shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs font-semibold">
          {/* Full Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Full Name</label>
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
            </div>
            <div className="relative flex items-center">
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
            </div>
            <div className="relative flex items-center">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                className="peer w-full h-12 pl-12 pr-4 bg-white border border-[#E5E7EB] rounded-2xl text-[#1B4332] placeholder:text-[#5F6F52]/50 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all duration-200 shadow-sm"
              />
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-5 h-5 peer-focus:text-[#2E7D32] transition-colors duration-200" aria-hidden="true" />
            </div>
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
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">Preferred Language</label>
              <div className="relative">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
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
            disabled={loading}
            className="w-full h-13 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 mt-4 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" aria-hidden="true" />
            ) : null}
            <span>{loading ? t('common.loading') : 'Register as Farmer'}</span>
          </button>
        </form>

        <div className="text-center text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-[#2E7D32] font-bold hover:underline">
            Log in
          </Link>
        </div>
      </div>


    </div>
  );
}
