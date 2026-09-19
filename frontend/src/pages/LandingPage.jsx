import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { Sprout, ArrowRight, BrainCircuit, Users, LineChart, Cpu, ShieldAlert, Landmark, Calendar, Send } from 'lucide-react';
import { api } from '../services/api';
import heroImage from '../assets/hero.png';

export default function LandingPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ success: false, message: '' });

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      setStatus({ success: false, message: 'Please fill in all required fields (Name, Email, and Message).' });
      return;
    }
    setSubmitting(true);
    setStatus({ success: false, message: '' });
    try {
      const res = await api.submitFeedbackForm(form);
      if (res.success) {
        setStatus({ success: true, message: 'Thank you! Your feedback has been successfully sent to the administrator.' });
        setForm({ name: '', email: '', phone: '', message: '' });
      } else {
        setStatus({ success: false, message: res.message || 'Failed to submit feedback. Please try again.' });
      }
    } catch (err) {
      setStatus({ success: false, message: 'Connection to AgriSaarthi server failed. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEnterApp = () => {
    if (user) {
      const isProfileDone = user.onboardingCompleted || user.profile_completed || user.isProfileCompleted;
      if (user.role === 'admin') {
        navigate('/admin');
      } else if (user.role === 'expert') {
        navigate('/expert');
      } else if (user.role === 'farmer' && !isProfileDone) {
        navigate('/onboarding');
      } else {
        navigate('/farmer');
      }
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F8FFF5] via-[#E8F5E9] to-[#E3F2FD] text-[#1B4332] flex flex-col items-center px-6 py-8 md:py-16 gap-16 relative overflow-hidden font-sans">
      {/* Decorative Natural Glows */}
      <div className="absolute top-20 right-10 w-96 h-96 bg-[#4CAF50]/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-20 left-10 w-96 h-96 bg-[#E3F2FD]/40 rounded-full blur-3xl pointer-events-none"></div>

      {/* Navigation Header */}
      <header className="w-full max-w-6xl flex justify-between items-center z-10 border-b border-[#E5E7EB] pb-6">
        <div className="flex items-center gap-3">
          <div className="bg-[#2E7D32] p-2.5 rounded-2xl shadow-lg flex items-center justify-center">
            <Sprout className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-[#1B4332]">{t('common.appName') || 'AgriSaarthi'}</span>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <button
              onClick={handleEnterApp}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold btn-primary text-white hover:cursor-pointer transition-all duration-300"
            >
              <span>Go to Dashboards</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('/login')}
                className="px-5 py-2.5 rounded-xl font-semibold text-[#1B4332] hover:text-[#2E7D32] transition"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/register')}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold btn-primary text-white hover:cursor-pointer transition-all duration-300"
              >
                Register
              </button>
            </>
          )}
        </div>
      </header>

      {/* Split Hero Section */}
      <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-center z-10 mt-2">
        {/* Left Column: Heading and description */}
        <div className="lg:col-span-7 flex flex-col gap-6 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#C8E6C9] border border-[#A5D6A7] text-[#1B4332] text-xs font-semibold self-start shadow-sm">
            <Cpu className="w-3.5 h-3.5 text-[#2E7D32]" />
            <span>AI-Powered Agriculture Platform</span>
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#1B4332] leading-tight">
            AI Based Farmer Support <br />
            <span className="text-[#2E7D32]">&amp; Advisory System</span>
          </h1>

          <p className="text-[#5F6F52] text-base md:text-lg leading-relaxed max-w-xl">
            Helping Farmers with AI-powered guidance, crop disease detection, weather insights, market prices, and expert advisory. Seamless bilingual support for absolute ease of access.
          </p>

          <div className="flex flex-wrap gap-4 mt-2">
            {user ? (
              <button
                onClick={handleEnterApp}
                className="flex items-center gap-2.5 px-8 py-4 rounded-xl font-bold btn-primary text-white shadow-lg hover:shadow-xl hover:cursor-pointer transition-all duration-300 transform hover:-translate-y-0.5"
              >
                <span>Go to Dashboards</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="flex items-center gap-2.5 px-8 py-4 rounded-xl font-bold btn-primary text-white shadow-lg hover:shadow-xl hover:cursor-pointer transition-all duration-300 transform hover:-translate-y-0.5"
                >
                  <span>Sign In Now</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="flex items-center gap-2 px-6 py-4 rounded-xl font-semibold bg-white border border-[#E5E7EB] text-[#1B4332] hover:bg-[#F8FFF5] hover:border-[#2E7D32] transition-all duration-300"
                >
                  Create An Account
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Premium Hero Banner */}
        <div className="lg:col-span-5 flex justify-center items-center relative">
          <div className="absolute -inset-2 bg-gradient-to-tr from-[#4CAF50]/20 to-[#E3F2FD]/60 rounded-3xl blur-xl opacity-80"></div>
          <div className="relative bg-white p-3 rounded-[32px] shadow-2xl border border-[#E5E7EB] w-full max-w-md overflow-hidden transform hover:scale-[1.02] transition-transform duration-500">
            <img
              src={heroImage}
              alt="AI Farmer Support Banner"
              className="w-full object-cover aspect-square rounded-[24px]"
            />
          </div>
        </div>
      </div>

      {/* Feature Cards Grid */}
      <div className="w-full max-w-6xl flex flex-col gap-8 z-10">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-2">
          <h2 className="text-xs uppercase font-mono tracking-widest text-[#2E7D32] font-bold">
            Explore Features
          </h2>
          <p className="text-xl font-bold text-[#1B4332]">Intuitive, modern modules built for modern farming</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/30 transition-all duration-300 flex flex-col gap-4 transform hover:-translate-y-1">
            <div className="p-3 bg-[#E8F5E9] rounded-2xl text-[#2E7D32] self-start shadow-inner">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#1B4332]">Bilingual NLP &amp; RAG</h3>
            <p className="text-sm text-[#5F6F52] leading-relaxed">
              Processes text or simulated speech queries in Malayalam, Tamil, Telugu, Hindi, or English. Identifies crop context and retrieves instant solutions.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/30 transition-all duration-300 flex flex-col gap-4 transform hover:-translate-y-1">
            <div className="p-3 bg-[#E3F2FD] rounded-2xl text-[#1E88E5] self-start shadow-inner">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#1B4332]">Expert Routing</h3>
            <p className="text-sm text-[#5F6F52] leading-relaxed">
              If AI confidence falls below 75% or the crop crisis is complex, the pipeline generates a 20-second summary card and routes it directly to experts.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/30 transition-all duration-300 flex flex-col gap-4 transform hover:-translate-y-1">
            <div className="p-3 bg-[#FFF9C4] rounded-2xl text-[#F57F17] self-start shadow-inner">
              <LineChart className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-[#1B4332]">Decision Tree ML</h3>
            <p className="text-sm text-[#5F6F52] leading-relaxed">
              Includes a simulator panel that fits classification and regression trees to predict crop risk categories and yield estimates.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Feedback Form Section */}
      <div className="w-full max-w-3xl bg-white/90 backdrop-blur-md p-8 md:p-10 rounded-[32px] border border-[#E5E7EB] shadow-lg flex flex-col gap-6 z-10">
        <div className="text-center flex flex-col gap-2">
          <h2 className="text-xs uppercase font-mono tracking-widest text-[#2E7D32] font-bold">
            We Value Your Feedback
          </h2>
          <p className="text-xl font-bold text-[#1B4332]">Share your suggestions with our Administrator</p>
        </div>

        <form onSubmit={handleFeedbackSubmit} className="flex flex-col gap-4 text-sm text-left">
          {status.message && (
            <div className={`p-4 rounded-xl border text-xs font-semibold ${
              status.success 
                ? 'bg-[#E8F5E9] border-[#C8E6C9] text-[#2E7D32]' 
                : 'bg-red-50 border-red-200 text-red-600'
            }`}>
              {status.message}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1B4332]">Your Full Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Enter your name..."
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-transparent transition-all"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-[#1B4332]">Email Address <span className="text-red-500">*</span></label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Enter your email..."
                className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-transparent transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#1B4332]">Phone Number (Optional)</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Enter your phone number..."
              className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-transparent transition-all"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-[#1B4332]">Feedback Message <span className="text-red-500">*</span></label>
            <textarea
              required
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="How can we improve AgriSaarthi? Please write your suggestion..."
              className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-transparent transition-all resize-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-bold bg-[#2E7D32] hover:bg-[#1B4332] text-white transition-all shadow-md hover:shadow-lg disabled:opacity-55 cursor-pointer mt-2"
          >
            {submitting ? (
              <span>Submitting...</span>
            ) : (
              <>
                <span>Submit Feedback</span>
                <Send className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Footer Info */}
      <footer className="text-[#5F6F52] text-xs text-center border-t border-[#E5E7EB] pt-8 w-full max-w-6xl flex flex-col md:flex-row justify-between items-center gap-4 z-10 mt-6">
        <span>© 2026 AgriSaarthi Project</span>
        <span>Secure Agricultural Advisory Portal</span>
      </footer>
    </div>
  );
}
