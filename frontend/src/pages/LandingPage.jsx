import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { 
  Sprout, ArrowRight, BrainCircuit, Users, LineChart, Cpu, ShieldAlert, 
  Send, CloudSun, Leaf, ScanEye, TrendingUp, Sparkles, CheckCircle2, 
  ShieldCheck, MapPin, Phone, Mail, Clock, Star, ChevronDown, Menu, X, 
  Bot, Globe, Headphones, UserCheck, ArrowDown
} from 'lucide-react';
import { api } from '../services/api';
import heroImage from '../assets/hero.png';
import aboutFarmerImage from '../assets/about_farmer.jpg';
import { landingTranslations } from '../locales/landingTranslations';

export default function LandingPage() {
  const { user } = useAuth();
  const { locale, changeLanguage, t } = useI18n();
  const navigate = useNavigate();

  // Helper function to resolve translated text with robust fallback
  const tl = (key, fallback = '') => {
    const val = t(`landing.${key}`);
    if (val && val !== `landing.${key}`) return val;
    return landingTranslations[locale]?.[key] || landingTranslations['en']?.[key] || fallback;
  };

  // Mobile menu toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

  // Scrolled navbar state for sticky elevation
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Contact / Feedback form state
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
        setStatus({ success: true, message: 'Thank you! Your feedback has been received by our agricultural support team.' });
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

  const scrollToSection = (id) => {
    setMobileMenuOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const languageOptions = [
    { code: 'en', label: 'English', native: 'English' },
    { code: 'ta', label: 'Tamil', native: 'தமிழ்' },
    { code: 'ml', label: 'Malayalam', native: 'മലയാളം' },
    { code: 'kn', label: 'Kannada', native: 'ಕನ್ನಡ' },
    { code: 'te', label: 'Telugu', native: 'తెలుగు' },
    { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  ];

  const currentLang = languageOptions.find(l => l.code === locale) || languageOptions[0];

  return (
    <div className="min-h-screen bg-[#F8FFF5] text-[#1B4332] flex flex-col font-sans selection:bg-[#C8E6C9] selection:text-[#1B4332]">
      
      {/* 1. TOP ANNOUNCEMENT STRIP */}
      <div className="bg-[#1B4332] text-white/90 text-xs py-2 px-4 text-center border-b border-[#2E7D32]/30 flex items-center justify-center gap-3">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Sprout className="w-3.5 h-3.5 text-[#81C784]" />
          <span>{tl('announcement', 'Government Aligned AI Advisory & Digital Farmer Support Portal')}</span>
        </span>
        <span className="hidden md:inline-block text-white/40">•</span>
        <a 
          href="mailto:agrisaarthi6@gmail.com" 
          className="hidden md:inline-flex items-center gap-1.5 text-[#C8E6C9] hover:text-white transition-colors"
        >
          <Mail className="w-3 h-3 text-[#81C784]" />
          <span>agrisaarthi6@gmail.com</span>
        </a>
      </div>

      {/* 2. STICKY PROFESSIONAL NAVIGATION BAR */}
      <header className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-white/95 backdrop-blur-md shadow-md border-b border-[#E5E7EB] py-3' 
          : 'bg-[#F8FFF5]/95 backdrop-blur-sm border-b border-[#E5E7EB]/80 py-4'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          
          {/* Logo & Brand */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] p-2.5 rounded-2xl shadow-md flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
              <Sprout className="w-6 h-6 text-white" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-xl font-black tracking-tight text-[#1B4332] leading-tight flex items-center gap-1.5">
                AgriSaarthi <span className="text-[#2E7D32]">AI</span>
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5F6F52]">
                {tl('tagline', 'Farmer Advisory & Support')}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-[#1B4332]">
            <button onClick={() => scrollToSection('home')} className="hover:text-[#2E7D32] transition-colors cursor-pointer">
              {tl('navHome', 'Home')}
            </button>
            <button onClick={() => scrollToSection('about')} className="hover:text-[#2E7D32] transition-colors cursor-pointer">
              {tl('navAbout', 'About')}
            </button>
            <button onClick={() => scrollToSection('features')} className="hover:text-[#2E7D32] transition-colors cursor-pointer">
              {tl('navFeatures', 'Features')}
            </button>
            <button onClick={() => scrollToSection('how-it-works')} className="hover:text-[#2E7D32] transition-colors cursor-pointer">
              {tl('navHowItWorks', 'How It Works')}
            </button>
            <button onClick={() => scrollToSection('app')} className="hover:text-[#2E7D32] transition-colors cursor-pointer">
              {tl('navApp', 'AgriSaarthi App')}
            </button>
            <button onClick={() => scrollToSection('testimonials')} className="hover:text-[#2E7D32] transition-colors cursor-pointer">
              {tl('navTestimonials', 'Testimonials')}
            </button>
            <button onClick={() => scrollToSection('contact')} className="hover:text-[#2E7D32] transition-colors cursor-pointer">
              {tl('navContact', 'Contact')}
            </button>
          </nav>

          {/* Right Action Buttons */}
          <div className="hidden lg:flex items-center gap-3">
            {/* Language Toggle Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setLangDropdownOpen(!langDropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-[#1B4332] bg-white border border-[#E5E7EB] hover:border-[#2E7D32] transition-colors cursor-pointer shadow-sm"
              >
                <Globe className="w-3.5 h-3.5 text-[#2E7D32]" />
                <span>{currentLang.native}</span>
                <ChevronDown className="w-3 h-3 text-[#5F6F52]" />
              </button>

              {langDropdownOpen && (
                <div className="absolute right-0 mt-2 w-40 bg-white border border-[#E5E7EB] rounded-2xl shadow-xl py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-1 text-[10px] uppercase font-bold text-[#5F6F52] border-b border-[#E5E7EB] mb-1">
                    {tl('selectLanguage', 'Select Language')}
                  </div>
                  {languageOptions.map((item) => (
                    <button
                      key={item.code}
                      onClick={() => {
                        changeLanguage(item.code);
                        setLangDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold flex items-center justify-between hover:bg-[#E8F5E9] transition-colors ${
                        locale === item.code ? 'text-[#2E7D32] font-bold bg-[#F0FDF4]' : 'text-[#1B4332]'
                      }`}
                    >
                      <span>{item.native}</span>
                      <span className="text-[10px] text-[#5F6F52] uppercase font-mono">{item.code}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {user ? (
              <button
                onClick={handleEnterApp}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer transform hover:-translate-y-0.5 text-xs"
              >
                <span>{tl('goToDashboard', 'Go to Dashboard')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => navigate('/login')}
                  className="px-4 py-2.5 rounded-xl font-bold text-xs text-[#1B4332] hover:text-[#2E7D32] hover:bg-white border border-transparent hover:border-[#E5E7EB] transition-all cursor-pointer"
                >
                  {tl('login', 'Login')}
                </button>
                <button
                  onClick={() => navigate('/register')}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer transform hover:-translate-y-0.5"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{tl('register', 'Register')}</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2.5 rounded-xl text-[#1B4332] hover:bg-[#E8F5E9] transition-colors cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-[#E5E7EB] px-6 py-6 flex flex-col gap-4 animate-in slide-in-from-top-4 duration-200 shadow-xl">
            <nav className="flex flex-col gap-3 text-sm font-bold text-[#1B4332] border-b border-[#E5E7EB] pb-4 text-left">
              <button onClick={() => scrollToSection('home')} className="py-1 hover:text-[#2E7D32] text-left">{tl('navHome', 'Home')}</button>
              <button onClick={() => scrollToSection('about')} className="py-1 hover:text-[#2E7D32] text-left">{tl('navAbout', 'About')}</button>
              <button onClick={() => scrollToSection('features')} className="py-1 hover:text-[#2E7D32] text-left">{tl('navFeatures', 'Features')}</button>
              <button onClick={() => scrollToSection('how-it-works')} className="py-1 hover:text-[#2E7D32] text-left">{tl('navHowItWorks', 'How It Works')}</button>
              <button onClick={() => scrollToSection('app')} className="py-1 hover:text-[#2E7D32] text-left">{tl('navApp', 'AgriSaarthi App')}</button>
              <button onClick={() => scrollToSection('testimonials')} className="py-1 hover:text-[#2E7D32] text-left">{tl('navTestimonials', 'Testimonials')}</button>
              <button onClick={() => scrollToSection('contact')} className="py-1 hover:text-[#2E7D32] text-left">{tl('navContact', 'Contact')}</button>
            </nav>

            {/* Mobile Language Selector */}
            <div className="flex flex-col gap-2 pt-1">
              <span className="text-[11px] font-bold uppercase text-[#5F6F52]">{tl('selectLanguage', 'Language')}</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {languageOptions.map((item) => (
                  <button
                    key={item.code}
                    onClick={() => {
                      changeLanguage(item.code);
                      setMobileMenuOpen(false);
                    }}
                    className={`py-1.5 px-2 rounded-xl text-xs font-semibold border text-center ${
                      locale === item.code 
                        ? 'border-[#2E7D32] bg-[#E8F5E9] text-[#1B4332] font-bold' 
                        : 'border-[#E5E7EB] text-[#5F6F52]'
                    }`}
                  >
                    {item.native}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Authentication Buttons */}
            <div className="flex flex-col gap-2.5 pt-3">
              {user ? (
                <button
                  onClick={handleEnterApp}
                  className="w-full py-3 rounded-xl font-bold bg-[#2E7D32] text-white flex items-center justify-center gap-2"
                >
                  <span>{tl('goToDashboard', 'Go to Dashboard')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    onClick={() => navigate('/login')}
                    className="w-full py-2.5 rounded-xl font-bold bg-white border border-[#E5E7EB] text-[#1B4332] text-center"
                  >
                    {tl('signIn', 'Sign In')}
                  </button>
                  <button
                    onClick={() => navigate('/register')}
                    className="w-full py-3 rounded-xl font-bold bg-[#2E7D32] text-white text-center shadow-md flex items-center justify-center gap-2"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{tl('createFarmerAccount', 'Create Farmer Account')}</span>
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* 3. HERO SECTION */}
      <section id="home" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16 lg:py-20 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Hero Left Content */}
          <div className="lg:col-span-7 flex flex-col gap-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] text-xs font-extrabold self-start shadow-sm">
              <Cpu className="w-4 h-4 text-[#2E7D32]" />
              <span>{tl('heroBadge', 'Smart AI Agricultural Advisory')}</span>
            </div>

            {/* Hero Heading */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-5xl font-black tracking-tight text-[#1B4332] leading-[1.18]">
              {tl('heroTitle1', 'AI-Based Farmer Support')} <br className="hidden sm:inline" />
              <span className="text-[#2E7D32]">{tl('heroTitle2', '& Advisory System')}</span>
            </h1>

            {/* Hero Description */}
            <p className="text-[#5F6F52] text-sm md:text-base lg:text-lg leading-relaxed max-w-xl">
              {tl('heroDesc', 'Empowering farmers with AI-powered agricultural guidance, crop disease detection, weather insights, market information, and expert advisory services. Access reliable farming support through a simple and user-friendly platform.')}
            </p>

            {/* Hero Action Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={() => user ? handleEnterApp() : navigate('/login')}
                className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl font-extrabold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer text-sm"
              >
                <span>{user ? tl('openDashboard', 'Open Dashboard') : tl('signInNow', 'Sign In Now')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => navigate('/register')}
                className="flex items-center gap-2 px-6 py-3.5 rounded-2xl font-bold bg-white border border-[#E5E7EB] hover:border-[#2E7D32] text-[#1B4332] hover:bg-[#F0FDF4] shadow-sm hover:shadow transition-all duration-300 cursor-pointer text-sm"
              >
                <span>{tl('createAccount', 'Create an Account')}</span>
              </button>

              <button
                onClick={() => scrollToSection('features')}
                className="inline-flex items-center gap-1.5 px-4 py-3.5 rounded-2xl font-semibold text-xs text-[#2E7D32] hover:bg-[#E8F5E9]/60 transition-colors cursor-pointer"
              >
                <span>{tl('exploreFeaturesBtn', 'Explore Features')}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Benefits Checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-[#E5E7EB] text-xs font-semibold text-[#1B4332]">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                <span>{tl('verifiedAdvisories', 'Verified Crop Advisories')}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                <span>{tl('diseaseScanner', 'Instant Disease Scanner')}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                <span>{tl('languagesSupported', '6 Indian Languages')}</span>
              </div>
            </div>
          </div>

          {/* Hero Right Visual Column */}
          <div className="lg:col-span-5 flex justify-center items-center relative">
            <div className="absolute -inset-4 bg-gradient-to-tr from-[#2E7D32]/15 via-[#C8E6C9]/30 to-[#E3F2FD]/50 rounded-[40px] blur-2xl opacity-75"></div>
            
            <div className="relative bg-white p-3 rounded-[32px] shadow-2xl border border-[#E5E7EB] w-full max-w-md overflow-hidden transform hover:scale-[1.01] transition-transform duration-500">
              <img
                src={heroImage}
                alt="AI-Based Farmer Support System Illustration"
                className="w-full object-cover aspect-square rounded-[24px]"
              />

              {/* Floating Feature Badges */}
              <div className="absolute top-6 left-6 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-lg border border-[#E5E7EB] flex items-center gap-2 text-xs font-bold text-[#1B4332] animate-bounce-subtle">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32] animate-pulse"></span>
                <Bot className="w-4 h-4 text-[#2E7D32]" />
                <span>{tl('floatingCropAdvice', '24/7 AI Crop Advice')}</span>
              </div>

              <div className="absolute bottom-6 right-6 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-lg border border-[#E5E7EB] flex items-center gap-2 text-xs font-bold text-[#1B4332]">
                <CloudSun className="w-4 h-4 text-[#F57F17]" />
                <span>{tl('floatingWeatherAlerts', 'Real-Time Weather Alerts')}</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 4. PROMINENT REGISTRATION CALL-TO-ACTION */}
      <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="relative overflow-hidden bg-gradient-to-r from-[#1B4332] via-[#245D3B] to-[#2E7D32] rounded-[32px] p-8 md:p-12 text-white shadow-2xl">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-80 h-80 rounded-full bg-white/5 blur-2xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-80 h-80 rounded-full bg-[#81C784]/10 blur-2xl pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8 text-left">
            <div className="flex flex-col gap-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#C8E6C9] text-xs font-bold self-start border border-white/15">
                <ShieldCheck className="w-3.5 h-3.5 text-[#81C784]" />
                <span>{tl('freeRegistration', 'Free Registration for Farmers')}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white leading-tight">
                {tl('ctaTitle', 'Register to Access a Wide Range of Agricultural Advisories and Services')}
              </h2>
              <p className="text-white/85 text-xs sm:text-sm md:text-base leading-relaxed">
                {tl('ctaDesc', 'Create your AgriSaarthi AI account to access personalized agricultural guidance, crop health information, weather insights, and farmer support services.')}
              </p>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <button
                onClick={() => navigate('/register')}
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-black bg-[#C8E6C9] hover:bg-white text-[#1B4332] shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-0.5 cursor-pointer text-sm"
              >
                <span>{tl('registerNow', 'Register Now')}</span>
                <ArrowRight className="w-4 h-4 text-[#1B4332]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. EXPLORE FEATURES SECTION */}
      <section id="features" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="text-center max-w-3xl mx-auto flex flex-col gap-3 mb-14">
          <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] text-xs font-extrabold mx-auto">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{tl('suiteBadge', 'Digital Agriculture Suite')}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332]">
            {tl('featuresTitle', 'Explore Features')}
          </h2>
          <p className="text-sm sm:text-base text-[#5F6F52] leading-relaxed">
            {tl('featuresSubtitle', 'Intuitive and modern digital services designed to support farmers.')}
          </p>
        </div>

        {/* 6 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 text-left">
          
          {/* Feature 1: AI Farming Assistant */}
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/40 transition-all duration-300 flex flex-col justify-between group transform hover:-translate-y-1">
            <div className="flex flex-col gap-4">
              <div className="w-14 h-14 bg-[#E8F5E9] rounded-2xl flex items-center justify-center text-[#2E7D32] shadow-inner group-hover:bg-[#2E7D32] group-hover:text-white transition-colors duration-300">
                <Bot className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">{tl('feature1Title', 'AI Farming Assistant')}</h3>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed">
                {tl('feature1Desc', 'Farmers can ask agriculture-related questions anytime in text or speech. Provides relevant farming guidance, crop protection steps, and conversational advice using our specialized AI model.')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center justify-between">
              <span className="text-xs font-bold text-[#2E7D32] flex items-center gap-1 group-hover:gap-2 transition-all">
                <span>{tl('feature1Action', 'Ask AI Questions')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-[#5F6F52] bg-[#F8FFF5] px-2.5 py-1 rounded-md border border-[#E5E7EB]">
                {tl('feature1Tag', 'Interactive')}
              </span>
            </div>
          </div>

          {/* Feature 2: Plant Disease Detection */}
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/40 transition-all duration-300 flex flex-col justify-between group transform hover:-translate-y-1">
            <div className="flex flex-col gap-4">
              <div className="w-14 h-14 bg-[#E0F2FE] rounded-2xl flex items-center justify-center text-[#0284C7] shadow-inner group-hover:bg-[#0284C7] group-hover:text-white transition-colors duration-300">
                <ScanEye className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">{tl('feature2Title', 'Plant Disease Detection')}</h3>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed">
                {tl('feature2Desc', 'Upload crop or leaf photos from your phone. Computer vision identifies diseases, estimates severity, and provides immediate advisory treatment options to save your yield.')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center justify-between">
              <span className="text-xs font-bold text-[#0284C7] flex items-center gap-1 group-hover:gap-2 transition-all">
                <span>{tl('feature2Action', 'Upload & Diagnose')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-[#5F6F52] bg-[#F8FFF5] px-2.5 py-1 rounded-md border border-[#E5E7EB]">
                {tl('feature2Tag', 'Vision AI')}
              </span>
            </div>
          </div>

          {/* Feature 3: Weather Insights */}
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/40 transition-all duration-300 flex flex-col justify-between group transform hover:-translate-y-1">
            <div className="flex flex-col gap-4">
              <div className="w-14 h-14 bg-[#FEF3C7] rounded-2xl flex items-center justify-center text-[#D97706] shadow-inner group-hover:bg-[#D97706] group-hover:text-white transition-colors duration-300">
                <CloudSun className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">{tl('feature3Title', 'Weather Insights')}</h3>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed">
                {tl('feature3Desc', 'Display available local weather data, rainfall forecasts, humidity, and temperature trends to support critical weather-based sowing, spraying, and irrigation decisions.')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center justify-between">
              <span className="text-xs font-bold text-[#D97706] flex items-center gap-1 group-hover:gap-2 transition-all">
                <span>{tl('feature3Action', 'View Forecasts')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-[#5F6F52] bg-[#F8FFF5] px-2.5 py-1 rounded-md border border-[#E5E7EB]">
                {tl('feature3Tag', 'Real-Time')}
              </span>
            </div>
          </div>

          {/* Feature 4: Market Information */}
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/40 transition-all duration-300 flex flex-col justify-between group transform hover:-translate-y-1">
            <div className="flex flex-col gap-4">
              <div className="w-14 h-14 bg-[#DCFCE7] rounded-2xl flex items-center justify-center text-[#15803D] shadow-inner group-hover:bg-[#15803D] group-hover:text-white transition-colors duration-300">
                <TrendingUp className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">{tl('feature4Title', 'Market Information')}</h3>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed">
                {tl('feature4Desc', 'Provide agricultural market-related information and price trends where available to support farmers in understanding crop selling opportunities and evaluating mandi trade value.')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center justify-between">
              <span className="text-xs font-bold text-[#15803D] flex items-center gap-1 group-hover:gap-2 transition-all">
                <span>{tl('feature4Action', 'Analyze Prices')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-[#5F6F52] bg-[#F8FFF5] px-2.5 py-1 rounded-md border border-[#E5E7EB]">
                {tl('feature4Tag', 'Mandi Data')}
              </span>
            </div>
          </div>

          {/* Feature 5: Personalized RAG Advisory */}
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/40 transition-all duration-300 flex flex-col justify-between group transform hover:-translate-y-1">
            <div className="flex flex-col gap-4">
              <div className="w-14 h-14 bg-[#F3E8FF] rounded-2xl flex items-center justify-center text-[#7E22CE] shadow-inner group-hover:bg-[#7E22CE] group-hover:text-white transition-colors duration-300">
                <Sparkles className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">{tl('feature5Title', 'Personalized RAG Advisory')}</h3>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed">
                {tl('feature5Desc', 'Retrieval-Augmented Generation tailors advice using farmer details such as crop type, district, soil profile, and land size. Connects directly to our structured agricultural repository.')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center justify-between">
              <span className="text-xs font-bold text-[#7E22CE] flex items-center gap-1 group-hover:gap-2 transition-all">
                <span>{tl('feature5Action', 'Personalized Guidance')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-[#5F6F52] bg-[#F8FFF5] px-2.5 py-1 rounded-md border border-[#E5E7EB]">
                {tl('feature5Tag', 'RAG Engine')}
              </span>
            </div>
          </div>

          {/* Feature 6: Farmer-to-Marketer & Expert Communication */}
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md hover:shadow-xl hover:border-[#2E7D32]/40 transition-all duration-300 flex flex-col justify-between group transform hover:-translate-y-1">
            <div className="flex flex-col gap-4">
              <div className="w-14 h-14 bg-[#ECFDF5] rounded-2xl flex items-center justify-center text-[#059669] shadow-inner group-hover:bg-[#059669] group-hover:text-white transition-colors duration-300">
                <Users className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">{tl('feature6Title', 'Expert & Marketer Network')}</h3>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed">
                {tl('feature6Desc', 'Connect directly with verified agricultural officers, extension scientists, and registered buyers. Facilitates case escalations for complex crises and opens marketplace avenues.')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center justify-between">
              <span className="text-xs font-bold text-[#059669] flex items-center gap-1 group-hover:gap-2 transition-all">
                <span>{tl('feature6Action', 'Connect with Experts')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <span className="text-[10px] font-mono font-bold uppercase text-[#5F6F52] bg-[#F8FFF5] px-2.5 py-1 rounded-md border border-[#E5E7EB]">
                {tl('feature6Tag', 'Community')}
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* 6. ABOUT AGRISAARTHI AI SECTION */}
      <section id="about" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 border-t border-[#E5E7EB]/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: About Content */}
          <div className="lg:col-span-7 flex flex-col gap-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] text-xs font-extrabold self-start">
              <Leaf className="w-3.5 h-3.5" />
              <span>{tl('aboutBadge', 'About The Platform')}</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332] leading-tight">
              {tl('aboutTitle', 'About AgriSaarthi AI')}
            </h2>

            <p className="text-sm sm:text-base text-[#5F6F52] leading-relaxed">
              {tl('aboutDesc', 'AgriSaarthi AI is an agricultural support platform designed to help farmers access digital farming guidance, crop health information, weather insights, and other agricultural services through an easy-to-use interface.')}
            </p>

            {/* Informational feature points */}
            <div className="flex flex-col gap-4 pt-2">
              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                <div className="p-2 rounded-xl bg-[#E8F5E9] text-[#2E7D32] shrink-0 mt-0.5">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#1B4332]">{tl('aboutPoint1Title', 'Accessible in Regional Indian Languages')}</h4>
                  <p className="text-xs text-[#5F6F52] mt-0.5 leading-relaxed">
                    {tl('aboutPoint1Desc', 'Designed for vernacular accessibility across Tamil, Malayalam, Kannada, Telugu, Hindi, and English so every cultivator can use it without barrier.')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                <div className="p-2 rounded-xl bg-[#E8F5E9] text-[#2E7D32] shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#1B4332]">{tl('aboutPoint2Title', 'Agronomic Standards & Safe Guidance')}</h4>
                  <p className="text-xs text-[#5F6F52] mt-0.5 leading-relaxed">
                    {tl('aboutPoint2Desc', 'Advisories are grounded in recognized agricultural research to ensure crop safety, natural soil preservation, and sensible fertilizer management.')}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                <div className="p-2 rounded-xl bg-[#E8F5E9] text-[#2E7D32] shrink-0 mt-0.5">
                  <Headphones className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-[#1B4332]">{tl('aboutPoint3Title', 'Human Specialist Escalation')}</h4>
                  <p className="text-xs text-[#5F6F52] mt-0.5 leading-relaxed">
                    {tl('aboutPoint3Desc', 'Whenever an unusual crop hazard is detected or confidence is uncertain, the platform automatically routes the case to qualified agricultural specialists.')}
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => navigate('/register')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all text-xs cursor-pointer"
              >
                <span>{tl('joinToday', 'Join AgriSaarthi AI Today')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Right Column: Agriculture image */}
          <div className="lg:col-span-5 flex justify-center items-center relative">
            <div className="relative bg-white p-3 rounded-[32px] shadow-xl border border-[#E5E7EB] overflow-hidden w-full max-w-md">
              <img
                src={aboutFarmerImage}
                alt="Farmer working in agricultural crop field with digital tablet"
                className="w-full object-cover aspect-[4/3] rounded-[24px]"
              />
              <div className="p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent absolute inset-x-3 bottom-3 rounded-b-[24px] text-white text-left">
                <span className="text-[10px] uppercase tracking-wider font-mono font-bold text-[#81C784]">{tl('digitalAgriTag', 'Digital Agriculture')}</span>
                <h4 className="text-sm font-bold text-white mt-0.5">{tl('connectingFarms', 'Connecting Farms with Intelligent Technology')}</h4>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 7. HOW IT WORKS SECTION */}
      <section id="how-it-works" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 bg-[#F0FDF4]/60 rounded-[40px] my-6">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-3 mb-14">
          <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-xs font-extrabold mx-auto">
            <span>{tl('processBadge', 'Easy 4-Step Process')}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332]">
            {tl('howTitle', 'How It Works')}
          </h2>
          <p className="text-sm sm:text-base text-[#5F6F52] leading-relaxed">
            {tl('howSubtitle', 'Simple and straightforward steps to unlock modern agricultural guidance.')}
          </p>
        </div>

        {/* 4 Process Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
          
          {/* Step 1 */}
          <div className="bg-white p-7 rounded-3xl border border-[#E5E7EB] shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden">
            <span className="text-4xl font-black font-mono text-[#E8F5E9] absolute top-4 right-5 select-none pointer-events-none">
              01
            </span>
            <div className="flex flex-col gap-3 z-10">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shadow-inner">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-[#1B4332]">{tl('step1Title', 'Step 1: Register')}</h3>
              <p className="text-xs text-[#5F6F52] leading-relaxed">
                {tl('step1Desc', 'Farmers create an account on the platform with verified mobile number and email.')}
              </p>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-white p-7 rounded-3xl border border-[#E5E7EB] shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden">
            <span className="text-4xl font-black font-mono text-[#E8F5E9] absolute top-4 right-5 select-none pointer-events-none">
              02
            </span>
            <div className="flex flex-col gap-3 z-10">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shadow-inner">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-[#1B4332]">{tl('step2Title', 'Step 2: Complete Profile')}</h3>
              <p className="text-xs text-[#5F6F52] leading-relaxed">
                {tl('step2Desc', 'Farmers provide relevant information, such as farming location, crop, and other available profile details.')}
              </p>
            </div>
          </div>

          {/* Step 3 */}
          <div className="bg-white p-7 rounded-3xl border border-[#E5E7EB] shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden">
            <span className="text-4xl font-black font-mono text-[#E8F5E9] absolute top-4 right-5 select-none pointer-events-none">
              03
            </span>
            <div className="flex flex-col gap-3 z-10">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shadow-inner">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-[#1B4332]">{tl('step3Title', 'Step 3: Access AI Advisory')}</h3>
              <p className="text-xs text-[#5F6F52] leading-relaxed">
                {tl('step3Desc', 'Farmers can use the available agricultural advisory and support services anytime.')}
              </p>
            </div>
          </div>

          {/* Step 4 */}
          <div className="bg-white p-7 rounded-3xl border border-[#E5E7EB] shadow-sm hover:shadow-md transition-all flex flex-col justify-between relative overflow-hidden">
            <span className="text-4xl font-black font-mono text-[#E8F5E9] absolute top-4 right-5 select-none pointer-events-none">
              04
            </span>
            <div className="flex flex-col gap-3 z-10">
              <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shadow-inner">
                <Headphones className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-[#1B4332]">{tl('step4Title', 'Step 4: Get Support')}</h3>
              <p className="text-xs text-[#5F6F52] leading-relaxed">
                {tl('step4Desc', 'Farmers can use the relevant available features or contact support when needed.')}
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* 8. AGRISAARTHI APP SECTION */}
      <section id="app" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        <div className="bg-white rounded-[36px] border border-[#E5E7EB] p-8 md:p-14 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-12 text-left">
          
          <div className="flex flex-col gap-5 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F5E9] text-[#2E7D32] text-xs font-bold self-start">
              <Sprout className="w-3.5 h-3.5" />
              <span>{tl('appBadge', 'Multi-Platform Access')}</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332]">
              {tl('appTitle', 'AgriSaarthi App for Web & Mobile')}
            </h2>

            <p className="text-sm sm:text-base text-[#5F6F52] leading-relaxed">
              {tl('appDesc', 'Designed specifically for ease of access in farming communities. Works seamlessly across desktop computers, tablets, and smartphones, with low-bandwidth optimization and offline PWA capability.')}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#1B4332]">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                <span>{tl('featureLeaf', 'Camera Leaf Scanner')}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#1B4332]">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                <span>{tl('featureVoice', 'Voice Speech Input')}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#1B4332]">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                <span>{tl('featureBandwidth', 'Low Bandwidth Optimized')}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#1B4332]">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                <span>{tl('featureSms', 'SMS Alert Integration')}</span>
              </div>
            </div>

            <div className="flex items-center gap-4 pt-4">
              <button
                onClick={() => user ? handleEnterApp() : navigate('/login')}
                className="px-6 py-3.5 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md transition-all text-xs cursor-pointer flex items-center gap-2"
              >
                <span>{tl('launchApp', 'Launch Web Application')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Visual Showcase Card */}
          <div className="bg-gradient-to-br from-[#F8FFF5] via-[#E8F5E9] to-[#E3F2FD] p-6 rounded-3xl border border-[#C8E6C9] flex flex-col gap-4 max-w-sm w-full shadow-inner text-left">
            <div className="flex items-center justify-between pb-3 border-b border-[#C8E6C9]">
              <span className="text-xs font-bold text-[#1B4332]">{tl('liveConsole', 'AgriSaarthi Live Console')}</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#2E7D32] text-white font-bold">{tl('online', 'ONLINE')}</span>
            </div>
            <div className="space-y-3 text-xs">
              <div className="bg-white p-3.5 rounded-2xl border border-[#E5E7EB] shadow-sm flex items-center gap-3">
                <Leaf className="w-5 h-5 text-[#2E7D32] shrink-0" />
                <div>
                  <div className="font-bold text-[#1B4332]">{tl('cropHealthStatus', 'Crop Health Status')}</div>
                  <div className="text-[11px] text-[#5F6F52]">{tl('paddyBlastSafe', 'Paddy Blast: Early Detection Safe')}</div>
                </div>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-[#E5E7EB] shadow-sm flex items-center gap-3">
                <CloudSun className="w-5 h-5 text-[#F57F17] shrink-0" />
                <div>
                  <div className="font-bold text-[#1B4332]">{tl('weatherUpdate', 'Weather Update')}</div>
                  <div className="text-[11px] text-[#5F6F52]">{tl('moderateRainExpected', 'Moderate Rain expected in 48 hours')}</div>
                </div>
              </div>
              <div className="bg-white p-3.5 rounded-2xl border border-[#E5E7EB] shadow-sm flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-[#15803D] shrink-0" />
                <div>
                  <div className="font-bold text-[#1B4332]">{tl('mandiPrices', 'Mandi Prices')}</div>
                  <div className="text-[11px] text-[#5F6F52]">{tl('bullishMarket', 'Rubber / Pepper Market Bullish')}</div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 9. TESTIMONIALS SECTION */}
      <section id="testimonials" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 border-t border-[#E5E7EB]/80">
        <div className="text-center max-w-2xl mx-auto flex flex-col gap-3 mb-14">
          <div className="inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] text-xs font-extrabold mx-auto">
            <Star className="w-3.5 h-3.5 fill-[#2E7D32]" />
            <span>{tl('testBadge', 'Community Feedback')}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332]">
            {tl('testTitle', 'Farmer & Specialist Experiences')}
          </h2>
          <p className="text-sm sm:text-base text-[#5F6F52] leading-relaxed">
            {tl('testSubtitle', 'Feedback and representative experiences from agricultural platform evaluations.')}
          </p>
        </div>

        {/* Testimonials Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          
          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md flex flex-col justify-between">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-1 text-[#F57F17]">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#F57F17]" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed italic">
                {tl('test1Quote', '"The disease detection tool helped me quickly identify leaf infection on my paddy before it spread further. Having guidance in Malayalam makes it easy for everyday field use."')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#E8F5E9] text-[#2E7D32] font-bold flex items-center justify-center text-sm">
                RK
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-[#1B4332]">{tl('test1Author', 'Ramanathan K.')}</h4>
                <p className="text-[11px] text-[#5F6F52]">{tl('test1Role', 'Paddy Cultivator, Palakkad')}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md flex flex-col justify-between">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-1 text-[#F57F17]">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#F57F17]" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed italic">
                {tl('test2Quote', '"AgriSaarthi bridges the communication gap between research specialists and active farmers. Automated summaries save time during crisis referrals."')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#E0F2FE] text-[#0284C7] font-bold flex items-center justify-center text-sm">
                MT
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-[#1B4332]">{tl('test2Author', 'Dr. Mathew Thomas')}</h4>
                <p className="text-[11px] text-[#5F6F52]">{tl('test2Role', 'Agronomy Specialist, Kottayam')}</p>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-[#E5E7EB] shadow-md flex flex-col justify-between">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-1 text-[#F57F17]">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-[#F57F17]" />
                ))}
              </div>
              <p className="text-xs sm:text-sm text-[#5F6F52] leading-relaxed italic">
                {tl('test3Quote', '"Checking localized rain forecasts and market trends before harvesting helped us avoid damage during unseasonal rainfall. A practical tool for cultivators."')}
              </p>
            </div>
            <div className="pt-6 mt-6 border-t border-[#F3F4F6] flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#FEF3C7] text-[#D97706] font-bold flex items-center justify-center text-sm">
                MS
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-[#1B4332]">{tl('test3Author', 'Murugan S.')}</h4>
                <p className="text-[11px] text-[#5F6F52]">{tl('test3Role', 'Vegetable & Spice Grower, Idukki')}</p>
              </div>
            </div>
          </div>

        </div>

        <p className="text-center text-[11px] text-[#5F6F52] mt-6">
          {tl('testDisclaimer', '* Representative sample feedback based on project platform evaluations.')}
        </p>
      </section>

      {/* 10. CONTACT & FEEDBACK SECTION */}
      <section id="contact" className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 border-t border-[#E5E7EB]/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 text-left">
          
          {/* Left Column: Contact details */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] text-xs font-extrabold self-start">
              <Mail className="w-3.5 h-3.5" />
              <span>{tl('contactBadge', 'Support & Contact')}</span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-[#1B4332]">
              {tl('contactTitle', 'Get in Touch with Our Team')}
            </h2>

            <p className="text-sm text-[#5F6F52] leading-relaxed">
              {tl('contactDesc', 'Have questions regarding advisory services, plant disease diagnosis, or feedback on our platform? Our agricultural team is ready to assist you.')}
            </p>

            <div className="flex flex-col gap-4 pt-2">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm hover:border-[#81C784] transition-colors">
                <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] uppercase font-bold text-[#5F6F52]">{tl('supportEmail', 'Support Email')}</div>
                  <a 
                    href="mailto:agrisaarthi6@gmail.com" 
                    className="font-bold text-sm text-[#1B4332] hover:text-[#2E7D32] hover:underline"
                  >
                    agrisaarthi6@gmail.com
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-white border border-[#E5E7EB] shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] uppercase font-bold text-[#5F6F52]">{tl('operationalHours', 'Operational Hours')}</div>
                  <div className="font-bold text-sm text-[#1B4332]">{tl('operationalHoursVal', 'Monday – Saturday, 7:00 AM – 7:00 PM IST')}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Working Feedback Form */}
          <div className="lg:col-span-7 bg-white p-8 md:p-10 rounded-[32px] border border-[#E5E7EB] shadow-xl flex flex-col gap-6">
            <div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">{tl('sendMessageTitle', 'Send Us a Message or Suggestion')}</h3>
              <p className="text-xs text-[#5F6F52] mt-1">
                {tl('sendMessageDesc', 'Your feedback directly helps improve crop advisories and system capabilities.')}
              </p>
            </div>

            {status.message && (
              <div className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
                status.success 
                  ? 'bg-[#E8F5E9] border-[#C8E6C9] text-[#2E7D32]' 
                  : 'bg-red-50 border-red-200 text-red-600'
              }`}>
                {status.success ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <ShieldAlert className="w-4 h-4 shrink-0" />}
                <span>{status.message}</span>
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="flex flex-col gap-4 text-xs font-semibold">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                    {tl('fullNameLabel', 'Full Name')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={tl('enterName', 'Enter your name...')}
                    className="w-full h-12 px-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                    {tl('emailAddressLabel', 'Email Address')} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="farmer@example.com"
                    className="w-full h-12 px-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                  {tl('mobileOptional', 'Mobile Number (Optional)')}
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="e.g. 9876543210"
                  className="w-full h-12 px-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-bold text-[#5F6F52] tracking-wider">
                  {tl('messageLabel', 'Message / Advisory Inquiry')} <span className="text-red-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder={tl('describeInquiry', 'Describe your inquiry, crop question, or suggestion for AgriSaarthi...')}
                  className="w-full p-4 rounded-2xl bg-white border border-[#E5E7EB] text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition-all resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-13 rounded-2xl font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-md hover:shadow-lg transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 mt-2 transform active:scale-95 disabled:opacity-50"
              >
                {submitting ? (
                  <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                ) : (
                  <>
                    <span>{tl('submitMessage', 'Submit Message')}</span>
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>

        </div>
      </section>

      {/* 11. PROFESSIONAL FOOTER */}
      <footer className="bg-[#1B4332] text-white/80 border-t border-[#2E7D32]/30 pt-16 pb-8 text-left">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
            
            {/* Brand column */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-[#2E7D32] p-2.5 rounded-2xl flex items-center justify-center shadow-lg">
                  <Sprout className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold tracking-tight text-white">AgriSaarthi AI</span>
              </div>
              <p className="text-xs text-white/70 leading-relaxed max-w-sm">
                {tl('footerDesc', 'Empowering farmers with AI-driven agricultural advisory, plant pathology diagnosis, localized weather alerts, and expert agronomic consultations across India.')}
              </p>
              <div className="text-xs text-[#81C784] font-semibold flex items-center gap-1.5 pt-1">
                <ShieldCheck className="w-4 h-4" />
                <span>{tl('govtAligned', 'Govt-Aligned Digital Agriculture Initiative')}</span>
              </div>
            </div>

            {/* Quick Links */}
            <div className="lg:col-span-2 flex flex-col gap-3">
              <h4 className="text-xs uppercase font-mono font-bold tracking-wider text-white">{tl('navHome', 'Navigation')}</h4>
              <ul className="flex flex-col gap-2 text-xs">
                <li><button onClick={() => scrollToSection('home')} className="hover:text-white transition-colors cursor-pointer">{tl('navHome', 'Home')}</button></li>
                <li><button onClick={() => scrollToSection('about')} className="hover:text-white transition-colors cursor-pointer">{tl('navAbout', 'About')}</button></li>
                <li><button onClick={() => scrollToSection('features')} className="hover:text-white transition-colors cursor-pointer">{tl('navFeatures', 'Features')}</button></li>
                <li><button onClick={() => scrollToSection('how-it-works')} className="hover:text-white transition-colors cursor-pointer">{tl('navHowItWorks', 'How It Works')}</button></li>
                <li><button onClick={() => scrollToSection('testimonials')} className="hover:text-white transition-colors cursor-pointer">{tl('navTestimonials', 'Testimonials')}</button></li>
                <li><button onClick={() => scrollToSection('contact')} className="hover:text-white transition-colors cursor-pointer">{tl('navContact', 'Contact')}</button></li>
              </ul>
            </div>

            {/* Services */}
            <div className="lg:col-span-3 flex flex-col gap-3">
              <h4 className="text-xs uppercase font-mono font-bold tracking-wider text-white">{tl('advisoryServices', 'Advisory Services')}</h4>
              <ul className="flex flex-col gap-2 text-xs text-white/70">
                <li>{tl('srv1', '• AI Farming Chatbot & Voice Query')}</li>
                <li>{tl('srv2', '• Plant Disease Detection & Cure')}</li>
                <li>{tl('srv3', '• Localized Weather Forecasts')}</li>
                <li>{tl('srv4', '• Real-Time Mandi Price Indicators')}</li>
                <li>{tl('srv5', '• Personalized RAG Advisory Engine')}</li>
                <li>{tl('srv6', '• Agronomist & Expert Case Escalation')}</li>
              </ul>
            </div>

            {/* Regional Languages Supported */}
            <div className="lg:col-span-3 flex flex-col gap-3">
              <h4 className="text-xs uppercase font-mono font-bold tracking-wider text-white">{tl('supportedLanguagesTitle', 'Supported Languages')}</h4>
              <p className="text-xs text-white/70 leading-relaxed">
                {tl('supportedLanguagesDesc', 'Full multilingual support across 6 Indian languages for seamless voice and text communication:')}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {languageOptions.map(l => (
                  <button
                    key={l.code}
                    onClick={() => changeLanguage(l.code)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      locale === l.code ? 'bg-[#2E7D32] border-[#81C784] text-white font-bold' : 'bg-white/5 border-white/10 text-white/80 hover:bg-white/10'
                    }`}
                  >
                    {l.native}
                  </button>
                ))}
              </div>
            </div>

          </div>

          {/* Bottom Copyright Strip */}
          <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-white/60">
            <div>
              {tl('copyright', '© 2026 AgriSaarthi AI. All rights reserved.')}
            </div>
            <div className="flex items-center gap-6">
              <span>{tl('privacyPolicy', 'Privacy Policy')}</span>
              <span>{tl('termsOfAdvisory', 'Terms of Advisory')}</span>
              <span>{tl('farmerDataSecurity', 'Farmer Data Security')}</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
}
