import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { weatherService } from '../services/weather';
import { motion } from 'framer-motion';
import {
  CloudRain, Sprout, Calendar, TrendingUp, HelpCircle,
  ShieldAlert, Sparkles, CheckCircle2, ChevronRight,
  TrendingDown, Info, DollarSign, Landmark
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
          <div className="flex gap-2.5 mt-4">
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

        </div>

      </div>

    </div>
  );
}
