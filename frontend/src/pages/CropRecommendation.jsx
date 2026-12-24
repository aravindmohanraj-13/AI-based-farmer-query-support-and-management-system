import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { weatherService } from '../services/weather';
import {
  Sprout, Leaf, MapPin, Droplets, Thermometer, CloudRain, Sun, Cloud,
  Calendar, AlertTriangle, ArrowRight, RefreshCw, CheckCircle2,
  ExternalLink, Sparkles, HelpCircle, ShoppingBag, ShieldCheck,
  ChevronDown, Layers, Info, Check, Clock, AlertCircle, Edit3
} from 'lucide-react';

export default function CropRecommendation() {
  const { user, token } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  // Farmer Profile & Farming Details
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Farming Season Selection (Default based on current month)
  const getCurrentSeasonDefault = () => {
    const month = new Date().getMonth(); // 0-11
    if (month >= 5 && month <= 9) return 'Kharif / Monsoon'; // June - Oct
    if (month >= 9 || month <= 2) return 'Rabi / Winter'; // Oct - March
    return 'Summer / Zaid'; // March - June
  };

  const [selectedSeason, setSelectedSeason] = useState(getCurrentSeasonDefault());

  // Weather Information
  const [currentDistrict, setCurrentDistrict] = useState('Kottayam');
  const [weatherForecast, setWeatherForecast] = useState([]);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // AI Recommendation State
  const [recommendationsData, setRecommendationsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  // 1. Load Farmer Profile
  useEffect(() => {
    const loadFarmerDetails = async () => {
      setProfileLoading(true);
      try {
        if (token) {
          const res = await api.getProfile(token);
          if (res && res.success && res.data) {
            setProfile(res.data);
            const dist = res.data.district || user?.district || 'Kottayam';
            setCurrentDistrict(dist);
          } else {
            // Fallback to auth context user
            setProfile(user || {});
            setCurrentDistrict(user?.district || 'Kottayam');
          }
        } else {
          setProfile(user || {});
          setCurrentDistrict(user?.district || 'Kottayam');
        }
      } catch (e) {
        console.warn('Unable to load farmer profile for crop recommendation:', e);
        setProfile(user || {});
      } finally {
        setProfileLoading(false);
      }
    };

    loadFarmerDetails();
  }, [token, user]);

  // 2. Load Local Weather for District
  useEffect(() => {
    if (!currentDistrict) return;
    setWeatherLoading(true);
    try {
      const forecast = weatherService.getForecast(currentDistrict);
      setWeatherForecast(forecast || []);
    } catch (e) {
      console.warn('Weather service error:', e);
    } finally {
      setWeatherLoading(false);
    }
  }, [currentDistrict]);

  // Today's weather
  const todayWeather = useMemo(() => {
    if (weatherForecast && weatherForecast.length > 0) {
      return weatherForecast[0];
    }
    return { temp: 28, humidity: 80, rainfall: 25, condition: 'Cloudy / Humid' };
  }, [weatherForecast]);

  // Check for missing farming details
  const missingDetails = useMemo(() => {
    const missing = [];
    const p = profile || user || {};
    if (!p.soilType) missing.push('Soil Type');
    if (!p.irrigationType) missing.push('Irrigation Source');
    if (!p.farmSize) missing.push('Farm Land Size');
    if (!p.primaryCrop) missing.push('Current / Primary Crop');
    return missing;
  }, [profile, user]);

  // 3. Trigger AI Recommendation
  const handleGetRecommendations = async () => {
    if (loading) return; // Prevent duplicate requests
    setLoading(true);
    setErrorMessage('');
    setLoadingStep(1);

    // Multi-stage loading step animation
    const stepTimer1 = setTimeout(() => setLoadingStep(2), 500);
    const stepTimer2 = setTimeout(() => setLoadingStep(3), 1100);
    const stepTimer3 = setTimeout(() => setLoadingStep(4), 1800);

    try {
      const p = profile || user || {};
      const payload = {
        location: currentDistrict || p.district || 'Kottayam',
        season: selectedSeason,
        weatherData: {
          temp: todayWeather.temp,
          humidity: todayWeather.humidity,
          rainfall: todayWeather.rainfall,
          condition: todayWeather.condition
        },
        language: p.language || 'en'
      };

      const res = await api.getCropRecommendations(payload, token);

      if (res && res.success && Array.isArray(res.recommendations) && res.recommendations.length > 0) {
        setRecommendationsData(res);
        // Save to sessionStorage for persistence during tab navigation
        try {
          sessionStorage.setItem('agri_crop_recommendations', JSON.stringify(res));
        } catch (e) {
          // ignore storage error
        }
      } else {
        setErrorMessage(res?.message || 'Unable to generate crop recommendations right now. Please try again.');
      }
    } catch (err) {
      console.error('Error fetching crop recommendations:', err);
      setErrorMessage('Unable to generate crop recommendations right now. Please try again.');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      clearTimeout(stepTimer3);
      setLoading(false);
      setLoadingStep(0);
    }
  };

  // Restore cached recommendation on mount if present
  useEffect(() => {
    try {
      const cached = sessionStorage.getItem('agri_crop_recommendations');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.recommendations)) {
          setRecommendationsData(parsed);
        }
      }
    } catch (e) {
      // ignore
    }
  }, []);

  // Action: Ask AI About This Crop -> navigates to /advisory with crop query context
  const handleAskAiAboutCrop = (cropName) => {
    const soil = profile?.soilType || 'local';
    const query = `Please provide a comprehensive advisory, planting schedule, and nutrient management guide for cultivating ${cropName} in my ${soil} soil during the ${selectedSeason} season.`;
    navigate('/advisory', {
      state: {
        initialQuery: query,
        crop: cropName
      }
    });
  };

  // Action: Find Seeds -> navigates to /marketplace with crop prefiltered
  const handleFindSeeds = (cropName) => {
    // Open marketplace with search parameter
    navigate(`/marketplace?search=${encodeURIComponent(cropName)}`);
  };

  const getWeatherIcon = (cond) => {
    const c = (cond || '').toLowerCase();
    if (c.includes('rain') || c.includes('shower') || c.includes('monsoon')) {
      return <CloudRain className="w-6 h-6 text-teal-500" />;
    }
    if (c.includes('cloud') || c.includes('humid') || c.includes('mist')) {
      return <Cloud className="w-6 h-6 text-slate-500" />;
    }
    return <Sun className="w-6 h-6 text-amber-500" />;
  };

  const getSuitabilityBadge = (suitability) => {
    const s = (suitability || '').toLowerCase();
    if (s.includes('highly')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-sm">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          Highly Suitable
        </span>
      );
    }
    if (s.includes('potential') || s.includes('marginal')) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-300 shadow-sm">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
          Potentially Suitable
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-teal-100 text-teal-800 border border-teal-300 shadow-sm">
        <Check className="w-3.5 h-3.5 text-teal-600" />
        Suitable
      </span>
    );
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12 font-sans text-[#1B4332]">
      
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-[#1B4332] via-[#2D6A4F] to-[#40916C] rounded-3xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wide w-fit">
              <Sprout className="w-3.5 h-3.5 text-emerald-300" />
              <span>AI-ASSISTED AGRO-CLIMATIC CROP ADVISOR</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Crop Recommendation
            </h1>
            <p className="text-xs md:text-sm text-emerald-100 max-w-2xl leading-relaxed">
              Personalized crop suggestions generated by agricultural AI based on your soil type, land size, irrigation capacity, seasonal calendar, and real-time regional weather.
            </p>
          </div>

          <div className="shrink-0 flex items-center">
            <button
              onClick={handleGetRecommendations}
              disabled={loading}
              className="px-6 py-3.5 rounded-2xl bg-white hover:bg-emerald-50 text-[#1B4332] font-black text-xs md:text-sm flex items-center gap-2.5 transition shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-[#2E7D32]" />
                  <span>Analyzing Conditions...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#2E7D32]" />
                  <span>Get Crop Recommendations</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Top Grid: Farming Details & Weather Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Farming Details Summary (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#2E7D32] flex items-center justify-center">
                  <Leaf className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-[#1B4332]">Your Farming Details</h2>
                  <p className="text-[11px] text-[#5F6F52]">Active agricultural parameters from your farmer profile</p>
                </div>
              </div>
              <button
                onClick={() => navigate('/profile')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#2E7D32] border border-gray-200 text-xs font-bold transition cursor-pointer"
                title="Edit parameters in profile"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Profile</span>
              </button>
            </div>

            {/* Farming Parameters Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-[#F8FFF5] rounded-2xl p-3 border border-[#E8F5E9]">
                <div className="text-[10px] font-bold uppercase text-[#5F6F52] tracking-wider">Location / District</div>
                <div className="font-extrabold text-[#1B4332] text-sm mt-0.5 flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />
                  <span>{currentDistrict || 'Kottayam'}</span>
                </div>
              </div>

              <div className="bg-[#F8FFF5] rounded-2xl p-3 border border-[#E8F5E9]">
                <div className="text-[10px] font-bold uppercase text-[#5F6F52] tracking-wider">Farm Land Size</div>
                <div className="font-extrabold text-[#1B4332] text-sm mt-0.5">
                  {profile?.farmSize || user?.farmSize ? `${profile?.farmSize || user?.farmSize} Acres` : '2.5 Acres (Default)'}
                </div>
              </div>

              <div className="bg-[#F8FFF5] rounded-2xl p-3 border border-[#E8F5E9]">
                <div className="text-[10px] font-bold uppercase text-[#5F6F52] tracking-wider">Soil Type</div>
                <div className="font-extrabold text-[#1B4332] text-sm mt-0.5">
                  {profile?.soilType || user?.soilType || 'Loamy / Alluvial'}
                </div>
              </div>

              <div className="bg-[#F8FFF5] rounded-2xl p-3 border border-[#E8F5E9]">
                <div className="text-[10px] font-bold uppercase text-[#5F6F52] tracking-wider">Irrigation Source</div>
                <div className="font-extrabold text-[#1B4332] text-sm mt-0.5 flex items-center gap-1">
                  <Droplets className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  <span>{profile?.irrigationType || user?.irrigationType || 'Open Well'}</span>
                </div>
              </div>

              <div className="bg-[#F8FFF5] rounded-2xl p-3 border border-[#E8F5E9]">
                <div className="text-[10px] font-bold uppercase text-[#5F6F52] tracking-wider">Current Primary Crop</div>
                <div className="font-extrabold text-[#1B4332] text-sm mt-0.5 truncate">
                  {profile?.primaryCrop || user?.primaryCrop || 'Coconut'}
                </div>
              </div>

              <div className="bg-[#F8FFF5] rounded-2xl p-3 border border-[#E8F5E9]">
                <div className="text-[10px] font-bold uppercase text-[#5F6F52] tracking-wider">Farming Type</div>
                <div className="font-extrabold text-[#1B4332] text-sm mt-0.5 truncate">
                  {profile?.farmingType || 'Integrated Mixed'}
                </div>
              </div>
            </div>
          </div>

          {/* Missing Details Warning Banner */}
          {missingDetails.length > 0 && (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Some farming parameters ({missingDetails.join(', ')}) are unconfigured. Providing them in your profile sharpens AI accuracy.
                </span>
              </div>
              <button
                onClick={() => navigate('/profile')}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] shrink-0 transition cursor-pointer"
              >
                Update Farming Details
              </button>
            </div>
          )}
        </div>

        {/* Current Weather & Season Card (1 col) */}
        <div className="bg-white rounded-3xl p-6 border border-[#E5E7EB] shadow-sm flex flex-col justify-between gap-5">
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CloudRain className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-[#1B4332]">Current Weather</h3>
                  <p className="text-[11px] text-[#5F6F52]">{currentDistrict} Micro-climate</p>
                </div>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                Live Data
              </span>
            </div>

            {/* Weather Metrics */}
            <div className="flex items-center justify-between bg-slate-50 rounded-2xl p-4 border border-gray-200">
              <div className="flex items-center gap-3">
                {getWeatherIcon(todayWeather.condition)}
                <div>
                  <div className="text-2xl font-black text-[#1B4332]">{todayWeather.temp}°C</div>
                  <div className="text-[11px] font-bold text-gray-600 capitalize">{todayWeather.condition}</div>
                </div>
              </div>

              <div className="flex flex-col gap-1 text-right text-xs">
                <div className="flex items-center justify-end gap-1 text-[#5F6F52]">
                  <Droplets className="w-3.5 h-3.5 text-blue-500" />
                  <span className="font-bold text-[#1B4332]">{todayWeather.humidity}%</span>
                  <span className="text-[10px]">Humidity</span>
                </div>
                <div className="flex items-center justify-end gap-1 text-[#5F6F52]">
                  <CloudRain className="w-3.5 h-3.5 text-teal-500" />
                  <span className="font-bold text-[#1B4332]">{todayWeather.rainfall} mm</span>
                  <span className="text-[10px]">Rainfall</span>
                </div>
              </div>
            </div>

            {/* Season Selector */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase font-bold text-[#5F6F52] tracking-wider">
                Target Farming Season
              </label>
              <div className="relative">
                <select
                  value={selectedSeason}
                  onChange={(e) => setSelectedSeason(e.target.value)}
                  className="w-full h-11 pl-10 pr-9 bg-slate-50 border border-gray-200 rounded-xl text-xs font-bold text-[#1B4332] focus:outline-none focus:border-[#2E7D32] appearance-none cursor-pointer"
                >
                  <option value="Kharif / Monsoon">Kharif / Monsoon (June – October)</option>
                  <option value="Rabi / Winter">Rabi / Winter (October – March)</option>
                  <option value="Summer / Zaid">Summer / Zaid (March – June)</option>
                  <option value="Year-Round Perennial">Year-Round Perennial</option>
                </select>
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-700" />
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
              </div>
            </div>
          </div>

          <p className="text-[10px] text-gray-400 italic">
            * Weather inputs automatically update when changing cultivation district.
          </p>
        </div>
      </div>

      {/* 3. Error Alert */}
      {errorMessage && (
        <div className="flex items-center justify-between p-4 rounded-2xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs font-semibold shadow-sm">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={handleGetRecommendations}
            className="px-3.5 py-1.5 rounded-xl bg-[#D32F2F] hover:bg-red-700 text-white font-bold transition cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* 4. Multi-Stage Loading State */}
      {loading && (
        <div className="bg-white rounded-3xl p-8 border border-emerald-100 shadow-md flex flex-col items-center justify-center text-center gap-5">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-[#2E7D32] relative">
            <RefreshCw className="w-8 h-8 animate-spin" />
            <Sparkles className="w-4 h-4 text-amber-500 absolute -top-1 -right-1" />
          </div>

          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="text-base font-extrabold text-[#1B4332]">
              Analyzing Your Farm Parameters...
            </h3>
            <p className="text-xs text-[#5F6F52]">
              The AI is cross-referencing your soil type, farm size, water sources, and regional rainfall with optimal crop candidates.
            </p>
          </div>

          {/* Stepper Checklist */}
          <div className="flex flex-col gap-2 text-xs font-semibold text-left w-full max-w-sm bg-slate-50 p-4 rounded-2xl border border-gray-100">
            <div className={`flex items-center gap-2.5 ${loadingStep >= 1 ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
              <CheckCircle2 className={`w-4 h-4 ${loadingStep >= 1 ? 'text-[#2E7D32]' : 'text-gray-300'}`} />
              <span>Farming details & soil characteristics</span>
            </div>
            <div className={`flex items-center gap-2.5 ${loadingStep >= 2 ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
              <CheckCircle2 className={`w-4 h-4 ${loadingStep >= 2 ? 'text-[#2E7D32]' : 'text-gray-300'}`} />
              <span>Location ({currentDistrict}) agro-climatic zone</span>
            </div>
            <div className={`flex items-center gap-2.5 ${loadingStep >= 3 ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
              <CheckCircle2 className={`w-4 h-4 ${loadingStep >= 3 ? 'text-[#2E7D32]' : 'text-gray-300'}`} />
              <span>Local temperature, humidity & rainfall forecast</span>
            </div>
            <div className={`flex items-center gap-2.5 ${loadingStep >= 4 ? 'text-emerald-700 font-bold' : 'text-gray-400'}`}>
              <CheckCircle2 className={`w-4 h-4 ${loadingStep >= 4 ? 'text-[#2E7D32]' : 'text-gray-300'}`} />
              <span>{selectedSeason} seasonal planting calendar</span>
            </div>
          </div>
        </div>
      )}

      {/* 5. AI Recommendations Results */}
      {!loading && recommendationsData && (
        <div className="flex flex-col gap-6 animate-fade-in">
          
          {/* Summary & Disclaimer Banner */}
          <div className="bg-[#F8FFF5] rounded-3xl p-6 border border-[#C8E6C9] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
            <div className="flex flex-col gap-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#2E7D32] uppercase tracking-wider">
                <Sparkles className="w-4 h-4" />
                <span>AI Crop Recommendation Analysis Completed</span>
              </div>
              <p className="text-xs text-[#1B4332] font-semibold leading-relaxed">
                {recommendationsData.summary}
              </p>
              <p className="text-[11px] text-[#5F6F52] italic mt-1">
                ⚠️ {recommendationsData.disclaimer || 'These recommendations are AI-assisted agricultural suggestions based on available farm and weather inputs. They do not guarantee crop success or yield.'}
              </p>
            </div>

            <button
              onClick={handleGetRecommendations}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-[#C8E6C9] text-xs font-bold text-[#1B4332] flex items-center gap-2 shrink-0 transition cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#2E7D32]" />
              <span>Regenerate Recommendations</span>
            </button>
          </div>

          {/* Crop Recommendation Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendationsData.recommendations.map((rec, idx) => (
              <div
                key={rec.cropName || idx}
                className="bg-white rounded-3xl border border-[#E5E7EB] hover:border-[#2E7D32]/40 p-6 flex flex-col justify-between gap-5 shadow-sm hover:shadow-xl transition-all duration-300 group"
              >
                <div className="flex flex-col gap-4">
                  {/* Card Header: Crop Name & Suitability */}
                  <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <span className="text-[10px] font-bold text-[#5F6F52] uppercase tracking-wider">Recommended Crop</span>
                      <h3 className="text-xl font-black text-[#1B4332] tracking-tight group-hover:text-[#2E7D32] transition">
                        {rec.cropName}
                      </h3>
                    </div>
                    {getSuitabilityBadge(rec.suitability)}
                  </div>

                  {/* Why Recommended: Bullet Points */}
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-bold text-[#5F6F52] uppercase tracking-wider">Why Recommended:</span>
                    <ul className="flex flex-col gap-1.5 text-xs text-[#1B4332]">
                      {Array.isArray(rec.whyRecommended) && rec.whyRecommended.map((pt, pIdx) => (
                        <li key={pIdx} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2E7D32] shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Environmental Parameters: Weather & Season */}
                  <div className="bg-slate-50 rounded-2xl p-3.5 flex flex-col gap-2 text-xs border border-gray-100">
                    <div>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#5F6F52] uppercase">
                        <CloudRain className="w-3 h-3 text-blue-500" />
                        <span>Weather Consideration:</span>
                      </div>
                      <p className="text-xs text-gray-700 mt-0.5 leading-relaxed font-medium">
                        {rec.weatherConsideration}
                      </p>
                    </div>

                    <div className="border-t border-gray-200/60 pt-2">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#5F6F52] uppercase">
                        <Calendar className="w-3 h-3 text-emerald-600" />
                        <span>Season Consideration:</span>
                      </div>
                      <p className="text-xs text-gray-700 mt-0.5 leading-relaxed font-medium">
                        {rec.seasonConsideration}
                      </p>
                    </div>
                  </div>

                  {/* Quick Specs: Water Requirement & Growing Period */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8FFF5] p-3 rounded-2xl border border-emerald-100">
                    <div>
                      <div className="text-[10px] font-bold text-[#5F6F52] uppercase tracking-wider">Water Need</div>
                      <div className="font-extrabold text-[#1B4332] text-xs mt-0.5 flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-blue-500 shrink-0" />
                        <span className="truncate">{rec.waterRequirement || 'Moderate'}</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-[#5F6F52] uppercase tracking-wider">Growing Period</div>
                      <div className="font-extrabold text-[#1B4332] text-xs mt-0.5 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                        <span className="truncate">{rec.growingPeriod || 'Annual'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Important Considerations */}
                  {rec.importantConsiderations && (
                    <div className="text-xs text-amber-900 bg-amber-50/60 p-3 rounded-xl border border-amber-200/70 flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                      <span className="leading-relaxed">
                        <strong className="font-bold">Important:</strong> {rec.importantConsiderations}
                      </span>
                    </div>
                  )}
                </div>

                {/* 6. Integration Action Buttons */}
                <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
                  <div className="grid grid-cols-2 gap-2">
                    {/* Ask AI About This Crop Button */}
                    <button
                      onClick={() => handleAskAiAboutCrop(rec.cropName)}
                      className="h-10 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition hover:shadow cursor-pointer"
                      title="Open AI Advisory for detailed cultivation plan"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
                      <span>Ask AI</span>
                    </button>

                    {/* Find Seeds Button */}
                    <button
                      onClick={() => handleFindSeeds(rec.cropName)}
                      className="h-10 rounded-xl bg-white border border-[#2E7D32] hover:bg-emerald-50 text-[#2E7D32] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                      title="Find seeds and planting materials"
                    >
                      <Sprout className="w-3.5 h-3.5" />
                      <span>Find Seeds</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. Empty Initial State (Before First Click) */}
      {!loading && !recommendationsData && !errorMessage && (
        <div className="bg-white rounded-3xl p-10 border border-gray-100 text-center flex flex-col items-center justify-center gap-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-[#2E7D32] flex items-center justify-center mb-1">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-base font-extrabold text-[#1B4332]">
            Ready to Generate Personalized Crop Recommendations
          </h3>
          <p className="text-xs text-[#5F6F52] max-w-lg leading-relaxed">
            Click below to analyze your cultivation district ({currentDistrict}), farm soil ({profile?.soilType || 'Loamy'}), water irrigation source, and the active {selectedSeason} season with our agricultural AI model.
          </p>
          <button
            onClick={handleGetRecommendations}
            className="px-6 py-3 rounded-2xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold text-xs shadow-md transition hover:shadow-lg active:scale-95 flex items-center gap-2 cursor-pointer mt-2"
          >
            <Sparkles className="w-4 h-4 text-emerald-200" />
            <span>Generate Crop Recommendations</span>
          </button>
        </div>
      )}
    </div>
  );
}
