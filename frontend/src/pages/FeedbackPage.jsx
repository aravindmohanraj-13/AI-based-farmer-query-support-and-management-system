import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { 
  MessageSquare, Star, Send, CheckCircle2, AlertCircle, 
  Sparkles, ThumbsUp, Bug, Lightbulb, HelpCircle, ShieldCheck, Mail,
  ChevronRight
} from 'lucide-react';

export default function FeedbackPage() {
  const { user } = useAuth();
  const { t } = useI18n();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    category: 'General Feedback',
    rating: 0,
    message: ''
  });

  const [hoverRating, setHoverRating] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', message: '' });

  // Prefill user details if logged in
  useEffect(() => {
    if (user) {
      setForm(prev => ({
        ...prev,
        name: prev.name || user.fullName || user.username || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || ''
      }));
    }
  }, [user]);

  const categories = [
    { id: 'General Feedback', label: 'General Feedback', icon: MessageSquare, desc: 'Overall platform experience' },
    { id: 'Suggestion', label: 'Suggestion', icon: Lightbulb, desc: 'Ideas to improve features' },
    { id: 'Bug Report', label: 'Bug Report', icon: Bug, desc: 'Report an issue or error' },
    { id: 'Feature Request', label: 'Feature Request', icon: Sparkles, desc: 'Request new tools or crops' }
  ];

  const ratingLabels = {
    1: 'Needs Improvement',
    2: 'Fair',
    3: 'Good',
    4: 'Very Good',
    5: 'Excellent'
  };

  const validate = () => {
    if (!form.name.trim()) {
      setStatus({ type: 'error', message: 'Please enter your full name.' });
      return false;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!form.email.trim() || !emailRegex.test(form.email.trim())) {
      setStatus({ type: 'error', message: 'Please enter a valid email address.' });
      return false;
    }
    if (!form.message.trim() || form.message.trim().length < 5) {
      setStatus({ type: 'error', message: 'Please provide feedback of at least 5 characters.' });
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setStatus({ type: '', message: '' });
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: user?.role === 'expert' ? 'Expert' : 'Farmer',
        category: form.category,
        rating: form.rating > 0 ? form.rating : null,
        message: form.message.trim()
      };

      const res = await api.submitFeedbackForm(payload);
      if (res && res.success) {
        setStatus({
          type: 'success',
          message: 'Thank you! Your feedback has been successfully submitted to the AgriSaarthi team.'
        });
        // Clear message & rating, preserve prefilled user contact info
        setForm(prev => ({
          ...prev,
          rating: 0,
          message: ''
        }));
      } else {
        setStatus({
          type: 'error',
          message: res?.message || 'Failed to submit feedback. Please try again later.'
        });
      }
    } catch (err) {
      console.error('Feedback submit error:', err);
      setStatus({
        type: 'error',
        message: 'Could not connect to the AgriSaarthi server. Please check your network and try again.'
      });
    } finally {
      setSubmitting(false);
    }
  };

  // If user is admin, they should view feedback, not submit it
  if (user && user.role === 'admin') {
    return (
      <div className="max-w-2xl mx-auto my-12 p-8 md:p-12 rounded-[32px] bg-white border border-[#E5E7EB] shadow-xl text-center flex flex-col items-center gap-4 animate-fade-in font-sans">
        <div className="w-16 h-16 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] flex items-center justify-center shadow-inner">
          <MessageSquare className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-[#1B4332]">Administrator Feedback Console</h2>
        <p className="text-xs text-[#5F6F52] leading-relaxed max-w-md">
          Feedback and suggestions are submitted exclusively by <strong>Farmers</strong> and <strong>Agricultural Experts</strong>. As an administrator, your role is to review, monitor, and resolve incoming feedback.
        </p>
        <Link
          to="/admin/feedbacks"
          className="mt-3 px-6 py-3.5 rounded-2xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer transform active:scale-95"
        >
          <span>Open User Feedback Management</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-8 pb-12 font-sans">
      
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#1B4332] via-[#245D3B] to-[#2E7D32] rounded-[32px] p-8 md:p-10 text-white shadow-xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 rounded-full bg-white/5 blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col gap-2.5 max-w-2xl text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#C8E6C9] text-xs font-bold self-start border border-white/15">
            <MessageSquare className="w-3.5 h-3.5 text-[#81C784]" />
            <span>Community Voice &amp; Support</span>
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-white">
            Feedback &amp; Suggestions
          </h1>
          <p className="text-white/85 text-xs sm:text-sm md:text-base leading-relaxed mt-1">
            Your feedback helps us improve AgriSaarthi AI and provide better agricultural support services.
          </p>
        </div>
      </div>

      {/* 2. Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Form Column */}
        <div className="lg:col-span-8 bg-white p-6 sm:p-8 md:p-10 rounded-[32px] border border-[#E5E7EB] shadow-md flex flex-col gap-6 text-left">
          
          {/* Status Alert */}
          {status.message && (
            <div 
              role="alert"
              className={`p-4 rounded-2xl border text-xs font-semibold flex items-start gap-3 animate-in fade-in duration-200 ${
                status.type === 'success'
                  ? 'bg-[#E8F5E9] border-[#C8E6C9] text-[#1B5E20]'
                  : 'bg-red-50 border-red-200 text-red-600'
              }`}
            >
              {status.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1">
                <span className="font-bold block text-sm">
                  {status.type === 'success' ? 'Submission Successful' : 'Action Required'}
                </span>
                <span className="mt-0.5 block leading-normal">{status.message}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-6 text-xs font-semibold">
            
            {/* Category Selector */}
            <div className="flex flex-col gap-2.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                Feedback Category <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = form.category === cat.id;
                  return (
                    <button
                      type="button"
                      key={cat.id}
                      onClick={() => setForm({ ...form, category: cat.id })}
                      className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-all cursor-pointer ${
                        isSelected 
                          ? 'border-[#2E7D32] bg-[#E8F5E9] text-[#1B4332] shadow-sm ring-2 ring-[#2E7D32]/20' 
                          : 'border-[#E5E7EB] bg-[#F8FFF5]/60 hover:bg-white text-[#5F6F52] hover:border-[#C8E6C9]'
                      }`}
                    >
                      <div className={`p-2 rounded-xl shrink-0 ${
                        isSelected ? 'bg-[#2E7D32] text-white' : 'bg-white border border-[#E5E7EB] text-[#2E7D32]'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className={`text-xs font-bold ${isSelected ? 'text-[#1B4332]' : 'text-[#1B4332]'}`}>
                          {cat.label}
                        </span>
                        <span className="text-[10px] text-[#5F6F52] mt-0.5">{cat.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Name & Email Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your name..."
                  className="w-full h-12 px-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all text-xs font-medium"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="name@example.com"
                  className="w-full h-12 px-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all text-xs font-medium"
                />
              </div>
            </div>

            {/* Optional Phone */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                Mobile Number (Optional)
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="e.g. 9876543210"
                className="w-full h-12 px-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all text-xs font-medium"
              />
            </div>

            {/* 1-5 Star Rating */}
            <div className="flex flex-col gap-2 p-4 rounded-2xl bg-[#F8FFF5] border border-[#E5E7EB]">
              <div className="flex items-center justify-between">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                  Overall Rating (Optional)
                </label>
                {(form.rating > 0 || hoverRating > 0) && (
                  <span className="text-xs font-bold text-[#2E7D32]">
                    {ratingLabels[hoverRating || form.rating]}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 pt-1">
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= (hoverRating || form.rating);
                  return (
                    <button
                      type="button"
                      key={star}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setForm({ ...form, rating: form.rating === star ? 0 : star })}
                      className="p-1 rounded-lg transition-transform transform hover:scale-125 focus:outline-none cursor-pointer"
                      aria-label={`Rate ${star} star`}
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          filled ? 'text-[#F57F17] fill-[#F57F17]' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
                {form.rating > 0 && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rating: 0 })}
                    className="ml-3 text-[11px] text-[#5F6F52] hover:text-[#D32F2F] hover:underline font-semibold"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Message / Suggestions */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                Feedback Message / Suggestions <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Share your thoughts, report an issue, or suggest features for AgriSaarthi AI..."
                className="w-full p-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all resize-none text-xs font-medium leading-relaxed"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full h-14 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 mt-2 transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
            >
              {submitting ? (
                <>
                  <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  <span>Submitting Feedback...</span>
                </>
              ) : (
                <>
                  <span>Submit Feedback</span>
                  <Send className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Info Column */}
        <div className="lg:col-span-4 flex flex-col gap-6 text-left">
          
          {/* Commitment Card */}
          <div className="bg-white p-6 rounded-[28px] border border-[#E5E7EB] shadow-sm flex flex-col gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center">
              <ThumbsUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1B4332]">Every Opinion Matters</h3>
              <p className="text-xs text-[#5F6F52] leading-relaxed mt-1">
                Our agronomy specialists and engineering teams review all feedback weekly to prioritize model updates and localized advisory accuracy.
              </p>
            </div>
          </div>

          {/* Privacy Guarantee Card */}
          <div className="bg-white p-6 rounded-[28px] border border-[#E5E7EB] shadow-sm flex flex-col gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#E0F2FE] text-[#0284C7] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-[#1B4332]">Safe &amp; Confidential</h3>
              <p className="text-xs text-[#5F6F52] leading-relaxed mt-1">
                Your submissions are handled with strict privacy protocols and never shared with third-party marketing services.
              </p>
            </div>
          </div>

          {/* Direct Support Card */}
          <div className="bg-[#F8FFF5] p-6 rounded-[28px] border border-[#C8E6C9] flex flex-col gap-3">
            <span className="text-[10px] uppercase font-mono font-bold text-[#2E7D32] tracking-wider">
              Need Direct Assistance?
            </span>
            <p className="text-xs text-[#5F6F52] leading-relaxed">
              If you have an urgent agricultural inquiry, you can email our support team directly:
            </p>
            <a 
              href="mailto:agrisaarthi6@gmail.com" 
              className="inline-flex items-center gap-2 text-xs font-bold text-[#2E7D32] hover:underline mt-1"
            >
              <Mail className="w-4 h-4 text-[#2E7D32]" />
              <span>agrisaarthi6@gmail.com</span>
            </a>
          </div>

        </div>

      </div>

    </div>
  );
}
