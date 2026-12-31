import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { weatherService } from '../services/weather';
import { motion } from 'framer-motion';
import {
  CloudRain, Sprout, Calendar, TrendingUp, HelpCircle,
  ShieldAlert, Sparkles, CheckCircle2, ChevronRight,
  TrendingDown, Info, DollarSign, Landmark, MessageSquare,
  Building2, Store, MapPin, Phone, Copy, Check, X, ShieldCheck, Award, Flower2
} from 'lucide-react';

export default function FarmerDashboard() {
  const { user, token } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  // Dashboard state variables
  const [queriesCount, setQueriesCount] = useState({ total: 0, resolved: 0, pending: 0 });
  const [reminders, setReminders] = useState([]);
  const [priceTrends, setPriceTrends] = useState([]);
  const [weatherForecast, setWeatherForecast] = useState([]);
  const [featuredSeeds, setFeaturedSeeds] = useState([]);
  const [seedFilter, setSeedFilter] = useState('All');
  const [selectedDashboardSeed, setSelectedDashboardSeed] = useState(null);
  const [phoneCopied, setPhoneCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadDashboardData = async () => {
    if (!user || !token) return;
    setLoading(true);
    try {
      // 1. Fetch Query Statistics
      const statsRes = await api.getQueryStats(token);
      if (statsRes.success && statsRes.data) {
        setQueriesCount(statsRes.data);
      } else {
        // Fallback to client-side calculation from history
        const historyRes = await api.getHistory(token);
        if (historyRes.success) {
          const list = historyRes.data || [];
          const total = list.length;
          const resolved = list.filter(q => 
            ['resolved_ai', 'resolved_expert', 'resolved', 'AI_RESOLVED', 'RESOLVED'].includes(q.status)
          ).length;
          const pending = total - resolved;
          setQueriesCount({ total, resolved, pending });
        }
      }

      // 2. Fetch Reminders
      const remindersRes = await api.getReminders(token);
      if (remindersRes.success) {
        setReminders(remindersRes.data || []);
      }

      // 3. Fetch Standard prices trends
      const priceRes = await api.getMarketPrices('', user.district || 'Kottayam');
      if (priceRes.success) {
        // Group by crop and take latest price
        const latestPrices = [];
        const seenCrops = new Set();
        priceRes.data.forEach(p => {
          if (!seenCrops.has(p.crop.toLowerCase())) {
            seenCrops.add(p.crop.toLowerCase());
            latestPrices.push(p);
          }
        });
        setPriceTrends(latestPrices.slice(0, 4));
      }

      // 4. Fetch Weather forecast
      const forecast = weatherService.getForecast(user.district || 'Kottayam');
      setWeatherForecast(forecast);

      // 5. Fetch Live Verified Seeds for Farmer's District
      try {
        const seedsRes = await api.getSeeds({ district: user.district || '' });
        if (seedsRes.success && seedsRes.data && seedsRes.data.length > 0) {
          setFeaturedSeeds(seedsRes.data);
        } else {
          // Fallback to general state seeds
          const allSeedsRes = await api.getSeeds();
          if (allSeedsRes.success && allSeedsRes.data) {
            setFeaturedSeeds(allSeedsRes.data.slice(0, 6));
          }
        }
      } catch (err) {
        console.error('Error fetching seeds for farmer dashboard:', err);
      }

    } catch (e) {
      console.error('Error loading dashboard stats:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && token) {
      loadDashboardData();
    }
  }, [user, token]);

  const toggleReminderStatus = (id) => {
    // Toggles visual status for presentation, real reminders use api delete or update
    setReminders(prev => prev.map(r => r.id === id ? { ...r, due: !r.due } : r));
  };

  const copyPhoneNumber = (phone) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setPhoneCopied(true);
    setTimeout(() => setPhoneCopied(false), 3000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-40">
        <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-green-600 animate-spin"></div>
      </div>
    );
  }

  // Get current day weather
  const currentDayWeather = weatherForecast[0] || { temp: 28, humidity: 80, condition: 'Clear' };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto text-[#1B4332] animate-fade-in font-sans">
      
      {/* Welcome Banner Card */}
      <div className="relative bg-white rounded-3xl overflow-hidden p-6 flex flex-col md:flex-row justify-between items-start md:items-center shadow-md border border-[#E5E7EB]">
        {/* Glow decoration */}
        <div className="absolute -top-24 -left-24 w-60 h-60 bg-[#E8F5E9]/50 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-[#E3F2FD]/40 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex flex-col gap-1.5 z-10">
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#1B4332] tracking-tight">
            {t('dashboard.helloUser', { name: user?.fullName || '' })}
          </h2>
          <p className="text-xs text-[#5F6F52] max-w-lg mt-0.5">
            {t('dashboard.districtConfigured', { district: user?.district || 'Palakkad' })}
          </p>
          <div className="flex flex-wrap gap-2.5 mt-4">
            <Link
              to="/advisory"
              className="h-10 px-5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white flex items-center justify-center text-xs font-bold transition-all shadow-sm transform active:scale-95"
            >
              {t('dashboard.consultAi')}
            </Link>
            <Link
              to="/recommendation"
              className="h-10 px-5 rounded-xl bg-white border border-[#E5E7EB] text-[#1B4332] hover:bg-[#F8FFF5] hover:border-[#2E7D32] flex items-center justify-center text-xs font-bold transition-all shadow-sm"
            >
              {t('dashboard.analyzeCrops')}
            </Link>
            <Link
              to="/flower-intelligence"
              className="h-10 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-[#1B4332] hover:bg-[#2E7D32] hover:text-white flex items-center gap-1.5 text-xs font-bold transition-all shadow-sm"
            >
              <Flower2 className="w-3.5 h-3.5" />
              <span>{t('sidebar.flowerIntelligence', 'Flower Intelligence')}</span>
            </Link>
            <Link
              to="/feedback"
              className="h-10 px-4 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] hover:bg-[#2E7D32] hover:text-white flex items-center gap-1.5 text-xs font-bold transition-all shadow-sm"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Feedback</span>
            </Link>
          </div>
        </div>

        {/* Quick Weather Forecast Header info */}
        <div className="mt-4 md:mt-0 flex items-center gap-3.5 bg-[#F8FFF5] border border-[#C8E6C9] p-4 rounded-2xl z-10 w-full md:w-auto shadow-inner">
          <div className="w-12 h-12 bg-white border border-[#C8E6C9] rounded-xl flex items-center justify-center text-[#2E7D32] shrink-0 shadow-sm">
            <CloudRain className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <span className="text-[10px] text-[#5F6F52] font-mono font-bold tracking-wider block uppercase">{t('dashboard.localWeather')}</span>
            <span className="text-sm font-extrabold text-[#1B4332] mt-0.5">{currentDayWeather.temp}°C, {currentDayWeather.condition}</span>
            <span className="text-[10px] text-[#5F6F52] block mt-0.5">{t('dashboard.humidity')}: {currentDayWeather.humidity}%</span>
          </div>
        </div>
      </div>

      {/* Grid containing core statistic counts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-[#E5E7EB] flex flex-col p-5 hover:border-[#C8E6C9] transition duration-300 shadow-md">
          <span className="text-[10px] uppercase font-bold tracking-wider text-[#2E7D32]">{t('dashboard.cropAdvisoryQueries')}</span>
          <h3 className="text-3xl font-extrabold text-[#1B4332] mt-2">{queriesCount.total}</h3>
          <div className="flex justify-between mt-3 text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-3">
            <span>{t('dashboard.resolved')}: <strong className="text-[#2E7D32]">{queriesCount.resolved}</strong></span>
            <span>{t('dashboard.pending')}: <strong className="text-[#F9A825]">{queriesCount.pending}</strong></span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] flex flex-col p-5 hover:border-[#C8E6C9] transition duration-300 shadow-md">
          <span className="text-[10px] uppercase font-bold tracking-wider text-[#2E7D32]">{t('dashboard.cropManagementReminders')}</span>
          <h3 className="text-3xl font-extrabold text-[#1B4332] mt-2">{reminders.length}</h3>
          <div className="flex justify-between mt-3 text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-3">
            <span>{t('dashboard.pendingToday')}: <strong className="text-[#F9A825]">{reminders.filter(r => !r.due).length}</strong></span>
            <Link to="/reminders" className="text-[#2E7D32] hover:underline font-bold">{t('dashboard.manage')}</Link>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] flex flex-col p-5 hover:border-[#C8E6C9] transition duration-300 shadow-md">
          <span className="text-[10px] uppercase font-bold tracking-wider text-[#2E7D32]">{t('dashboard.soilConditionCheck')}</span>
          <h3 className="text-sm font-extrabold text-[#1B4332] mt-4 uppercase font-mono tracking-wide">{t('dashboard.soilOptimal')}</h3>
          <div className="flex justify-between mt-5 text-xs text-[#5F6F52] border-t border-[#E5E7EB] pt-3">
            <span className="truncate">{t('dashboard.primaryCrop')}: <strong>{user?.primaryCrop || t('dashboard.noneListed')}</strong></span>
            <Link to="/profile" className="text-[#2E7D32] hover:underline font-bold shrink-0">{t('dashboard.profile')}</Link>
          </div>
        </div>
      </div>

      {/* Live Certified Seed Availability & Verified Sellers Section */}
      <div className="bg-white rounded-3xl border border-[#DCEFD9] p-6 flex flex-col gap-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCEFD9] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shadow-xs shrink-0">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  Live Certified Seed Availability &amp; Sellers
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                  {user?.district ? `${user.district} Region` : 'Kerala Official'}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Authentic details of verified Government Seed Farms (KAU, Krishi Bhavan) and Licensed Private Seed Dealers.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex p-1 rounded-xl bg-[#F8FFF5] border border-[#DCEFD9] text-xs font-bold">
              {['All', 'Government', 'Private'].map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSeedFilter(type)}
                  className={`px-3 py-1 rounded-lg text-xs transition cursor-pointer ${
                    seedFilter === type
                      ? 'bg-[#2E7D32] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type === 'All' ? 'All Sellers' : type}
                </button>
              ))}
            </div>

            <Link
              to="/seeds"
              className="text-xs font-bold text-[#2E7D32] hover:text-[#1B5E20] flex items-center gap-1 shrink-0"
            >
              <span>Explore All 14 Districts</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Seeds Grid */}
        {featuredSeeds.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-xs bg-[#F8FFF5] rounded-2xl border border-[#DCEFD9]">
            Loading certified seed sources in your district...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredSeeds
              .filter(s => seedFilter === 'All' || (s.sourceType || '').toLowerCase() === seedFilter.toLowerCase())
              .slice(0, 6)
              .map(seed => {
                const isGovt = seed.sourceType === 'Government';
                const hasPhone = Boolean(seed.phone && seed.phone.trim().length >= 6);

                return (
                  <div
                    key={seed.id}
                    onClick={() => setSelectedDashboardSeed(seed)}
                    className="p-4 rounded-2xl bg-[#F8FFF5] border border-[#DCEFD9] hover:border-[#2E7D32]/50 hover:shadow-md transition flex flex-col justify-between gap-3 cursor-pointer group"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Sprout className="w-3.5 h-3.5 text-[#2E7D32]" />
                          <span>{seed.cropName}</span>
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                          isGovt 
                            ? 'bg-emerald-100 text-emerald-800 border-emerald-200' 
                            : 'bg-blue-100 text-blue-800 border-blue-200'
                        }`}>
                          {seed.sourceType}
                        </span>
                      </div>
                      <h4 className="font-extrabold text-slate-900 text-sm line-clamp-1 group-hover:text-[#2E7D32] transition">
                        {seed.varietyName}
                      </h4>
                      <span className="text-[11px] text-slate-500 font-medium">
                        Type: <strong className="text-slate-700">{seed.seedType || 'Certified Seed'}</strong>
                      </span>
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-[#DCEFD9] flex flex-col gap-1 text-[11px]">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5 truncate">
                        {isGovt ? <Building2 className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" /> : <Store className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                        <span className="truncate">{seed.sourceName}</span>
                      </div>
                      <div className="text-slate-500 flex items-center gap-1 truncate text-[10px]">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{seed.location ? `${seed.location}, ` : ''}{seed.district}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-[#DCEFD9]">
                      {hasPhone ? (
                        <a
                          href={`tel:${seed.phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[11px] font-bold text-[#2E7D32] hover:underline flex items-center gap-1"
                        >
                          <Phone className="w-3 h-3 text-[#2E7D32]" />
                          <span>{seed.phone}</span>
                        </a>
                      ) : (
                        <span className="text-[10px] text-slate-400 italic">Verify with center</span>
                      )}

                      <button
                        type="button"
                        onClick={() => setSelectedDashboardSeed(seed)}
                        className="px-3 py-1.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold transition shadow-2xs"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Main dashboard widgets grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Reminders & Price trends */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          
          {/* Reminders / Today's Tasks */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col shadow-md">
            <h3 className="text-base font-bold text-[#1B4332] flex items-center gap-2 mb-4 border-b border-[#E5E7EB] pb-3">
              <Calendar className="w-5 h-5 text-[#2E7D32]" />
              {t('dashboard.todaysReminders')}
            </h3>

            {reminders.length === 0 ? (
              <div className="text-center py-8 text-[#5F6F52]">
                <Info className="w-8 h-8 mx-auto mb-2 text-[#5F6F52]/50" />
                <p className="text-xs">{t('dashboard.noTasksToday')}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 max-h-60 overflow-y-auto pr-1">
                {reminders.map((rem) => (
                  <div
                    key={rem.id}
                    onClick={() => toggleReminderStatus(rem.id)}
                    className="p-3.5 rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] hover:border-[#C8E6C9] flex items-center justify-between cursor-pointer transition-colors shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-5 h-5 rounded-full border border-[#C8E6C9] flex items-center justify-center shrink-0 ${
                        rem.due ? 'bg-[#2E7D32] text-white border-[#2E7D32]' : 'bg-white'
                      }`}>
                        {rem.due && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                      </div>
                      <div>
                        <span className="text-[9px] uppercase font-mono font-bold tracking-wider text-[#2E7D32] block">{rem.crop}</span>
                        <p className={`text-xs mt-0.5 ${rem.due ? 'line-through text-[#5F6F52]/60' : 'text-[#1B4332]'}`}>
                          {rem.task}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Price Trends Widget */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col shadow-md">
            <h3 className="text-base font-bold text-[#1B4332] flex items-center gap-2 mb-4 border-b border-[#E5E7EB] pb-3">
              <TrendingUp className="w-5 h-5 text-[#2E7D32]" />
              {t('dashboard.marketPriceTrends', { district: user?.district || 'Palakkad' })}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {priceTrends.map((p, i) => (
                <div key={i} className="p-4 rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] flex items-center justify-between shadow-sm hover:border-[#C8E6C9] transition-all">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-white border border-[#C8E6C9] rounded-lg flex items-center justify-center text-[#2E7D32] shrink-0 font-extrabold text-xs uppercase font-mono shadow-sm">
                      {p.crop[0]}
                    </div>
                    <div>
                      <span className="text-xs font-bold text-[#1B4332]">{p.crop}</span>
                      <span className="text-[10px] text-[#5F6F52] block mt-0.5">{t('dashboard.updated')}: {new Date(p.date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-extrabold text-[#2E7D32]">₹{p.price} / kg</span>
                    <span className="text-[9px] text-[#5F6F52] block mt-0.5">{t('dashboard.average')}</span>
                  </div>
                </div>
              ))}
            </div>

            <Link
              to="/prices"
              className="text-xs font-bold text-[#2E7D32] hover:underline flex items-center gap-1 mt-4 self-start"
            >
              <span>{t('dashboard.viewFullCharts')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

        {/* Right Column: AI recommendations, Schemes & Soil */}
        <div className="flex flex-col gap-6">
          
          {/* AI Advisor Crop health Recommendations */}
          <div className="bg-[#E8F5E9] rounded-3xl border border-[#C8E6C9] p-6 flex flex-col relative overflow-hidden shadow-md">
            {/* Glow decoration */}
            <div className="absolute -top-12 -right-12 w-24 h-24 bg-[#C8E6C9]/40 rounded-full blur-2xl pointer-events-none"></div>

            <h3 className="text-xs font-bold text-[#2E7D32] uppercase tracking-wider font-mono flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-[#2E7D32]" />
              {t('dashboard.aiAdvisoryRecommendation')}
            </h3>
            
            <p className="text-xs text-[#1B4332] leading-relaxed font-semibold">
              {t('dashboard.aiAdvisoryTip', { district: user?.district || 'Palakkad' })}
            </p>
          </div>

          {/* Soil Insights */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col shadow-md">
            <h3 className="text-xs font-bold text-[#1B4332] uppercase tracking-wider font-mono flex items-center gap-2 mb-3">
              <Sprout className="w-4 h-4 text-[#2E7D32]" />
              {t('dashboard.soilHealthInsights')}
            </h3>
            <div className="flex flex-col gap-2.5">
              <div className="flex justify-between items-center bg-[#F8FFF5] p-2.5 rounded-xl border border-[#E5E7EB] shadow-sm">
                <span className="text-xs text-[#5F6F52]">{t('dashboard.currentPh')}</span>
                <span className="text-xs font-bold text-[#1B4332] font-mono">6.5 ({t('dashboard.soilOptimal')})</span>
              </div>
              <div className="flex justify-between items-center bg-[#F8FFF5] p-2.5 rounded-xl border border-[#E5E7EB] shadow-sm">
                <span className="text-xs text-[#5F6F52]">{t('dashboard.soilCondition')}</span>
                <span className="text-xs font-bold text-[#2E7D32] font-mono">{t('dashboard.optimal')}</span>
              </div>
              <p className="text-[10px] text-[#1B4332] leading-normal mt-1 bg-[#E8F5E9] p-2 rounded-lg border border-[#C8E6C9] font-medium">
                {t('dashboard.compostTip')}
              </p>
            </div>
          </div>

          {/* Government Scheme Highlights */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col shadow-md">
            <h3 className="text-xs font-bold text-[#1B4332] uppercase tracking-wider font-mono flex items-center gap-2 mb-3">
              <Landmark className="w-4 h-4 text-[#2E7D32]" />
              {t('dashboard.governmentSchemes')}
            </h3>
            <div className="flex flex-col gap-3">
              <div className="p-3 bg-[#F8FFF5] border border-[#E5E7EB] rounded-xl hover:border-[#C8E6C9] transition-all cursor-pointer shadow-sm">
                <span className="text-[9px] uppercase font-mono font-bold text-[#2E7D32]">{t('dashboard.coconutBoardPackage')}</span>
                <h4 className="text-xs font-bold text-[#1B4332] mt-1">{t('dashboard.coconutBoardDesc')}</h4>
              </div>
              <div className="p-3 bg-[#F8FFF5] border border-[#E5E7EB] rounded-xl hover:border-[#C8E6C9] transition-all cursor-pointer shadow-sm">
                <span className="text-[9px] uppercase font-mono font-bold text-[#2E7D32]">{t('dashboard.stateHorticulture')}</span>
                <h4 className="text-xs font-bold text-[#1B4332] mt-1">{t('dashboard.stateHorticultureDesc')}</h4>
              </div>
            </div>
            <Link
              to="/schemes"
              className="text-xs font-bold text-[#2E7D32] hover:underline flex items-center gap-1 mt-4 self-start"
            >
              <span>{t('dashboard.browseActiveSchemes')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Feedback & Suggestions Card */}
          <div className="bg-gradient-to-br from-[#F8FFF5] to-[#E8F5E9] rounded-2xl border border-[#C8E6C9] p-5 flex flex-col shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-[#1B4332] uppercase tracking-wider font-mono flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#2E7D32]" />
                Feedback &amp; Suggestions
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2E7D32] text-white">We Value You</span>
            </div>
            <p className="text-xs text-[#5F6F52] leading-relaxed mb-3">
              Help us improve AgriSaarthi AI and farmer support services with your suggestions or experience.
            </p>
            <Link
              to="/flower-intelligence"
              className="h-10 px-4 rounded-xl bg-emerald-50 border border-emerald-200 text-[#1B4332] hover:bg-[#2E7D32] hover:text-white flex items-center gap-1.5 text-xs font-bold transition-all shadow-sm"
            >
              <Flower2 className="w-3.5 h-3.5" />
              <span>{t('sidebar.flowerIntelligence', 'Flower Intelligence')}</span>
            </Link>
            <Link
              to="/feedback"
              className="h-9 px-4 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold flex items-center justify-center gap-1.5 self-start transition-all shadow-sm"
            >
              <span>Share Your Feedback</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

        </div>

      </div>

      {/* ---------------------------------------------------- */}
      {/* SEED DETAILS MODAL (CENTERED PORTAL) */}
      {/* ---------------------------------------------------- */}
      {selectedDashboardSeed && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setSelectedDashboardSeed(null)}
        >
          <div 
            className="relative w-full max-w-xl bg-white rounded-3xl border border-[#DCEFD9] p-6 sm:p-8 shadow-2xl text-slate-800 flex flex-col gap-5 text-xs max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-start border-b border-[#DCEFD9] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shadow-xs shrink-0">
                  <Sprout className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900">{selectedDashboardSeed.cropName}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                      selectedDashboardSeed.sourceType === 'Government'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-blue-100 text-blue-800 border-blue-300'
                    }`}>
                      {selectedDashboardSeed.sourceType === 'Government' ? '🏛️ Official Government Hub' : '🏢 Licensed Private Seller'}
                    </span>
                  </div>
                  <p className="text-slate-600 font-bold text-sm mt-0.5">{selectedDashboardSeed.varietyName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDashboardSeed(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Details */}
            <div className="flex flex-col gap-4 font-medium">
              {/* Quick Specs Grid */}
              <div className="grid grid-cols-2 gap-3 bg-[#F8FFF5] p-3.5 rounded-2xl border border-[#DCEFD9]">
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Seller Classification</span>
                  <span className="font-extrabold text-slate-900 text-xs">
                    {selectedDashboardSeed.sourceType === 'Government' ? 'State Seed Farm / Krishi Bhavan' : 'Authorized Seed Distributor'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Certified Seed Class</span>
                  <span className="font-extrabold text-slate-900 text-xs">{selectedDashboardSeed.seedType || 'Certified High-Yielding'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">District</span>
                  <span className="font-extrabold text-slate-900 text-xs">{selectedDashboardSeed.district} District</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Location / Taluk</span>
                  <span className="font-extrabold text-slate-900 text-xs">{selectedDashboardSeed.location || 'Central Station'}</span>
                </div>
              </div>

              {/* Official Center / Agency */}
              <div>
                <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block mb-1">
                  Verified Seller / Center Name
                </span>
                <p className="font-extrabold text-slate-900 bg-slate-50 p-3 rounded-xl border border-[#DCEFD9] flex items-center gap-2 text-sm">
                  {selectedDashboardSeed.sourceType === 'Government' ? (
                    <Building2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                  ) : (
                    <Store className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                  <span>{selectedDashboardSeed.sourceName}</span>
                </p>
              </div>

              {/* Full Address */}
              {selectedDashboardSeed.address && (
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block mb-1">
                    Official Facility Address
                  </span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-[#DCEFD9] leading-relaxed text-xs flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <span>{selectedDashboardSeed.address}</span>
                  </p>
                </div>
              )}

              {/* Verification & Live Stock Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <ShieldCheck className="w-5 h-5 text-[#2E7D32] shrink-0" />
                  <div>
                    <span className="font-bold text-emerald-900 block text-xs">Official Certified Source</span>
                    <span className="text-[10px] text-emerald-700 font-mono">Dept. of Agriculture Approved</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <Award className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <span className="font-bold text-blue-900 block text-xs">
                      {selectedDashboardSeed.brand || (selectedDashboardSeed.sourceType === 'Government' ? 'KAU / KSSDA Batch' : 'Govt. Licensed Dealer')}
                    </span>
                    <span className="text-[10px] text-blue-700 font-mono">Authentic Certified Lot</span>
                  </div>
                </div>
              </div>

              {/* Farmer Procurement Guide */}
              <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-950 text-xs leading-relaxed space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-amber-900 text-[11px] uppercase tracking-wide">
                  <Info className="w-3.5 h-3.5 text-amber-700" />
                  <span>Farmer Procurement Instructions</span>
                </div>
                <p className="text-[11px] text-amber-900">
                  {selectedDashboardSeed.sourceType === 'Government'
                    ? '• For subsidized rates, present your Farmer ID / Aadhaar card at your Ward Krishi Bhavan or the Seed Farm direct sales counter.'
                    : '• Available directly across the counter at authorized store. Always verify certification tag and lot expiration date before purchase.'}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap justify-between items-center gap-3 pt-3 border-t border-[#DCEFD9]">
              <button
                type="button"
                onClick={() => setSelectedDashboardSeed(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                {selectedDashboardSeed.phone && selectedDashboardSeed.phone.trim().length >= 6 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => copyPhoneNumber(selectedDashboardSeed.phone)}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                      title="Copy Phone Number"
                    >
                      {phoneCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                      <span>{phoneCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <a
                      href={`tel:${selectedDashboardSeed.phone}`}
                      className="px-5 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold flex items-center gap-2 shadow-sm cursor-pointer transition active:scale-95"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call {selectedDashboardSeed.phone}</span>
                    </a>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 italic">Contact via Local Krishi Bhavan</span>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
