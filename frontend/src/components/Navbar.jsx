import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { Sprout, LogOut, User, Globe, Bell, Menu, Settings, HelpCircle, Search, Sun, Moon, MessageSquare, AlertTriangle, X } from 'lucide-react';
import { api } from '../services/api';
import LogoutConfirmModal from './LogoutConfirmModal';

export default function Navbar() {
  const { user, token, logout } = useAuth();
  const { locale, t, changeLanguage, languages } = useI18n();
  const navigate = useNavigate();

  const getNavbarLabel = (key) => t(`navbar.${key}`);
  
  const [todayReminders, setTodayReminders] = useState([]);
  const [districtEmergencies, setDistrictEmergencies] = useState([]);
  const [dismissedEmergencyId, setDismissedEmergencyId] = useState(null);
  const [showBellDropdown, setShowBellDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [globalSearch, setGlobalSearch] = useState('');

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    setLogoutError('');
    try {
      const result = await logout();
      if (result?.error) {
        setLogoutError(result.error);
      }
      setShowLogoutModal(false);
      navigate('/login', { replace: true });
    } catch {
      setLogoutError(t('logout.errorFallback', 'Could not complete logout cleanly.'));
    } finally {
      setIsLoggingOut(false);
    }
  };

  const profileRef = useRef(null);
  const bellRef = useRef(null);

  useEffect(() => {
    if (!user || user.role !== 'farmer') return;

    const loadData = async () => {
      // 1. Reminders from API & Local cache fallback
      let reminderList = [];
      if (token) {
        try {
          const res = await api.getReminders(token);
          if (res && res.success && Array.isArray(res.data)) {
            reminderList = res.data;
            localStorage.setItem('agri_reminders', JSON.stringify(reminderList));
          }
        } catch (e) {
          console.warn('[Navbar] Reminder sync notice:', e);
        }
      }

      if (reminderList.length === 0) {
        reminderList = JSON.parse(localStorage.getItem('agri_reminders') || '[]');
      }

      const todayStr = new Date().toISOString().split('T')[0];
      const filtered = reminderList.filter(r => {
        const rDate = r.date ? r.date.split('T')[0] : '';
        return rDate === todayStr;
      });
      setTodayReminders(filtered);

      // 2. District Emergency Alerts
      try {
        const emgRes = await api.getEmergencyAlerts(user.district);
        if (emgRes.success && emgRes.data) {
          const matching = emgRes.data.filter(a => 
            a.district === 'All Districts' || 
            (a.district && a.district.toLowerCase() === (user.district || '').toLowerCase())
          );
          setDistrictEmergencies(matching);
        }
      } catch (err) {}
    };

    loadData();
    const interval = setInterval(loadData, 4000);
    window.addEventListener('remindersUpdated', loadData);

    return () => {
      clearInterval(interval);
      window.removeEventListener('remindersUpdated', loadData);
    };
  }, [user, token]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target)) {
        setShowBellDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getRoleLabel = (role) => {
    if (role === 'farmer') return t('common.roleFarmer');
    if (role === 'expert') return t('common.roleExpert');
    if (role === 'buyer') return t('common.roleBuyer');
    return t('common.roleAdmin');
  };

  const handleDropdownNavigate = (path) => {
    setShowProfileDropdown(false);
    navigate(path);
  };

  // Find user avatar
  const [userAvatar, setUserAvatar] = useState('');
  useEffect(() => {
    if (!user) return;
    const users = JSON.parse(localStorage.getItem('agri_users') || '[]');
    const dbUser = users.find(u => u.id === user.id);
    if (dbUser && dbUser.avatar) {
      setUserAvatar(dbUser.avatar);
    } else {
      setUserAvatar('');
    }
  }, [user, showProfileDropdown]);

  return (
    <>
      {/* High-visibility District Emergency Notification Bar for Farmers */}
      {user && user.role === 'farmer' && districtEmergencies.length > 0 && dismissedEmergencyId !== districtEmergencies[0].id && (
        <div className="bg-gradient-to-r from-red-600 via-rose-600 to-amber-700 text-white px-6 py-2.5 shadow-md flex items-center justify-between text-xs z-50 sticky top-0 border-b border-red-800 animate-fade-in font-sans">
          <div className="flex items-center gap-3 max-w-6xl mx-auto flex-1">
            <span className="p-1 rounded-lg bg-white/20 shrink-0 animate-bounce">
              <AlertTriangle className="w-4 h-4 text-amber-200" />
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-full bg-black/30 font-mono font-bold text-[10px] uppercase text-amber-200 border border-white/20">
                🚨 {districtEmergencies[0].severity || t('navbar.emergencyAlert')} • {districtEmergencies[0].district}
              </span>
              <span className="font-bold underline text-white">{districtEmergencies[0].title}:</span>
              <span className="font-medium text-white/95">{districtEmergencies[0].message}</span>
            </div>
          </div>
          <button
            onClick={() => setDismissedEmergencyId(districtEmergencies[0].id)}
            className="p-1 rounded-lg bg-black/20 hover:bg-black/40 text-white/80 hover:text-white cursor-pointer ml-3 shrink-0 transition"
            title={t('navbar.dismissAlert')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <nav className="bg-white border-b border-[#E5E7EB] px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3 sticky top-0 z-40 h-16 sm:h-20 shadow-sm font-sans w-full max-w-full">
      
      {/* Brand logo & Mobile Drawer Toggle */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        {user && (
          <button 
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-mobile-sidebar'))}
            className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] text-[#5F6F52] hover:text-[#2E7D32] hover:border-[#C8E6C9] md:hidden cursor-pointer shrink-0 transition"
            title={t('navbar.toggleSidebar')}
            aria-label={t('navbar.toggleSidebar')}
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        
        {/* Welcome user message */}
        {user && (
          <div className="hidden sm:flex flex-col min-w-0">
            <span className="text-sm font-bold text-[#1B4332] truncate">
              {getNavbarLabel('welcomeBack')}, {user.fullName.split(' ')[0]} 👋
            </span>
            <span className="text-[10px] text-[#5F6F52] mt-0.5 truncate">
              {getNavbarLabel('subtitle')}
            </span>
          </div>
        )}
      </div>

      {/* Center Search Bar */}
      {user && (
        <div className="hidden lg:flex items-center relative w-72 xl:w-96 min-w-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5F6F52]/60 w-4.5 h-4.5" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder={getNavbarLabel('searchPlaceholder')}
            className="w-full h-11 pl-11 pr-4 bg-[#F8FFF5] border border-[#E5E7EB] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 rounded-2xl text-[#1B4332] text-xs placeholder:text-[#5F6F52]/50 focus:outline-none transition-all duration-200"
          />
        </div>
      )}

      {/* Profile & Actions */}
      <div className="flex items-center gap-2 sm:gap-3 relative shrink-0">
        
        {/* Language selector (always accessible in top nav) */}
        <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 min-h-[40px] rounded-xl bg-[#F8FFF5] border border-[#C8E6C9] text-[#2E7D32] text-xs font-bold shadow-sm hover:border-[#2E7D32] transition max-w-[130px] sm:max-w-none">
          <Globe className="w-4 h-4 shrink-0 text-[#2E7D32]" />
          <select
            value={locale}
            onChange={(e) => changeLanguage(e.target.value)}
            className="bg-transparent text-[#2E7D32] border-none outline-none cursor-pointer text-xs font-bold font-sans pr-0.5 sm:pr-1 max-w-[92px] sm:max-w-none truncate"
            title={t('common.selectLanguage')}
            aria-label={t('common.selectLanguage')}
          >
            {(languages || [
              { code: 'en', nativeName: 'English' },
              { code: 'ta', nativeName: 'தமிழ்' },
              { code: 'te', nativeName: 'తెలుగు' },
              { code: 'hi', nativeName: 'हिन्दी' },
              { code: 'kn', nativeName: 'ಕನ್ನಡ' },
              { code: 'ml', nativeName: 'മലയാളം' },
              { code: 'tanglish', nativeName: 'Tanglish (தமிழ்)' }
            ]).map(lang => (
              <option key={lang.code} value={lang.code} className="bg-white text-[#1B4332]">
                {lang.nativeName}
              </option>
            ))}
          </select>
        </div>

        {/* Notifications Bell */}
        {user && user.role === 'farmer' && (
          <div ref={bellRef} className="relative">
            <button
              onClick={() => setShowBellDropdown(!showBellDropdown)}
              className={`p-2.5 rounded-xl border transition cursor-pointer relative flex items-center justify-center shadow-sm ${
                districtEmergencies.length > 0
                  ? 'bg-red-50 border-red-300 text-red-600 hover:bg-red-100 animate-pulse'
                  : 'bg-[#F8FFF5] border-[#E5E7EB] text-[#5F6F52] hover:text-[#2E7D32] hover:border-[#C8E6C9]'
              }`}
              title={t('navbar.notifications')}
            >
              <Bell className="w-4.5 h-4.5" />
              {(todayReminders.length > 0 || districtEmergencies.length > 0) && (
                <span className="absolute top-1.5 right-1.5 bg-[#D32F2F] text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
                  {districtEmergencies.length > 0 ? '!' : todayReminders.length}
                </span>
              )}
            </button>

            {showBellDropdown && (
              <div className="absolute right-0 mt-3.5 w-[calc(100vw-1.5rem)] max-w-xs sm:w-80 bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-col gap-3 text-xs shadow-xl z-50">
                {/* Emergency Alerts Section */}
                {districtEmergencies.length > 0 && (
                  <div className="flex flex-col gap-2 border-b border-red-100 pb-3">
                    <span className="font-bold text-red-600 flex items-center justify-between text-[11px] uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                        {t('navbar.districtEmergencyAlert')}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-mono font-bold text-[9px]">
                        {user.district || t('navbar.urgent')}
                      </span>
                    </span>

                    {districtEmergencies.map(emg => (
                      <div key={emg.id || emg.alertCode} className="p-3 rounded-xl bg-red-50 border border-red-200 text-left flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-bold text-red-800 uppercase tracking-wide">
                            🚨 {emg.severity || t('navbar.emergencyAlert')}
                          </span>
                          <span className="text-[9px] text-red-500 font-mono">
                            {new Date(emg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs font-bold text-red-950 mt-0.5">{emg.title}</p>
                        <p className="text-[11px] text-red-700 leading-snug">{emg.message}</p>
                        {emg.affectedCrops && (
                          <div className="text-[9px] font-mono text-red-600 mt-1 font-semibold">
                            {t('navbar.cropsLabel')}: {emg.affectedCrops}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Due Today Reminders */}
                <span className="font-bold border-b border-[#E5E7EB] pb-2 text-[#2E7D32] flex items-center justify-between">
                  <span>{t('reminders.dueToday')}</span>
                  <span className="text-[10px] font-mono text-[#5F6F52]">{todayReminders.length} {getNavbarLabel('pending')}</span>
                </span>
                
                {todayReminders.length === 0 && districtEmergencies.length === 0 ? (
                  <span className="text-[#5F6F52] text-center py-2">{t('reminders.noReminders')}</span>
                ) : (
                  todayReminders.length > 0 && (
                    <div className="flex flex-col gap-2 max-h-[160px] overflow-y-auto pr-1">
                      {todayReminders.map(r => (
                        <div key={r.id} className="p-2.5 rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] text-left">
                          <span className="text-[9px] text-[#2E7D32] font-mono font-bold uppercase">{r.crop}</span>
                          <p className="text-[#1B4332] mt-0.5 font-semibold leading-normal">{r.task}</p>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {/* User profile details & Avatar */}
        {user ? (
          <div ref={profileRef} className="relative flex items-center">
            <button
              onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              className="flex items-center gap-3 hover:opacity-90 transition cursor-pointer"
            >
              <div className="hidden md:flex flex-col text-right">
                <span className="text-xs font-bold text-[#1B4332]">{user.fullName || user.username}</span>
                <span className="text-[10px] text-[#2E7D32] capitalize font-bold">{getRoleLabel(user.role)}</span>
              </div>
              
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#2E7D32] to-[#4CAF50] flex items-center justify-center border border-[#C8E6C9] overflow-hidden shadow-md">
                {userAvatar ? (
                  <img src={userAvatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <User className="w-5 h-5 text-white" />
                )}
              </div>
            </button>

            {/* ProfileDropdown panel */}
            {showProfileDropdown && (
              <div className="absolute right-0 top-12 mt-2 w-56 bg-white border border-[#E5E7EB] rounded-2xl p-3 flex flex-col gap-1 shadow-xl z-50 text-xs font-semibold text-[#1B4332]">
                <button
                  onClick={() => handleDropdownNavigate('/profile')}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F8FFF5] hover:text-[#2E7D32] text-left cursor-pointer transition"
                >
                  <User className="w-4 h-4 text-[#2E7D32]" />
                  <span>{getNavbarLabel('myProfile')}</span>
                </button>

                <button
                  onClick={() => handleDropdownNavigate('/settings')}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F8FFF5] hover:text-[#2E7D32] text-left cursor-pointer transition"
                >
                  <Settings className="w-4 h-4 text-[#2E7D32]" />
                  <span>{getNavbarLabel('settings')}</span>
                </button>

                <button
                  onClick={() => handleDropdownNavigate('/help-support')}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F8FFF5] hover:text-[#2E7D32] text-left cursor-pointer transition"
                >
                  <HelpCircle className="w-4 h-4 text-[#2E7D32]" />
                  <span>{getNavbarLabel('helpSupport')}</span>
                </button>

                {user.role === 'admin' ? (
                  <button
                    onClick={() => handleDropdownNavigate('/admin/feedbacks')}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F8FFF5] hover:text-[#2E7D32] text-left cursor-pointer transition"
                  >
                    <MessageSquare className="w-4 h-4 text-[#2E7D32]" />
                    <span>{t('navbar.userFeedback')}</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleDropdownNavigate('/feedback')}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F8FFF5] hover:text-[#2E7D32] text-left cursor-pointer transition"
                  >
                    <MessageSquare className="w-4 h-4 text-[#2E7D32]" />
                    <span>{getNavbarLabel('feedback')}</span>
                  </button>
                )}

                <div className="border-t border-[#E5E7EB] my-2" />

                <button
                  type="button"
                  onClick={() => { setShowProfileDropdown(false); setLogoutError(''); setShowLogoutModal(true); }}
                  className="flex items-center gap-2.5 px-3 py-2.5 min-h-[44px] rounded-xl hover:bg-[#FFEBEE] hover:text-[#D32F2F] text-left cursor-pointer transition text-[#D32F2F]"
                >
                  <LogOut className="w-4 h-4 text-[#D32F2F]" />
                  <span>{getNavbarLabel('logout')}</span>
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </nav>

    <LogoutConfirmModal
      isOpen={showLogoutModal}
      onCancel={() => { if (!isLoggingOut) setShowLogoutModal(false); }}
      onConfirm={handleConfirmLogout}
      isLoggingOut={isLoggingOut}
      errorMessage={logoutError}
    />
  </>
  );
}
