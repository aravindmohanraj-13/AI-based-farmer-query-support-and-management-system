import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { API_BASE_URL } from '../config/apiConfig';
import LogoutConfirmModal from './LogoutConfirmModal';
import { motion } from 'framer-motion';
import {
  HelpCircle, History, LayoutDashboard, Calendar,
  MessageSquare, TrendingUp, Smartphone, User, Settings,
  ChevronLeft, ChevronRight, Menu, CloudRain, ShieldAlert,
  ShoppingBag, Leaf, Landmark, Sprout, Sparkles, BookOpen,
  BarChart3, Bell, Users, UserCog, MessageSquareMore, Database,
  ShieldCheck, LogOut, X, Flower2
} from 'lucide-react';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { locale, t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    setLogoutError('');
    try {
      const result = await logout();
      if (result?.error) setLogoutError(result.error);
      setShowLogoutModal(false);
      setMobileOpen(false);
      navigate('/login', { replace: true });
    } catch {
      setLogoutError(t('logout.errorFallback', 'Could not complete logout cleanly.'));
    } finally {
      setIsLoggingOut(false);
    }
  };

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
  }, [user]);

  // Desktop Collapsed State
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem('agri_sidebar_collapsed') === 'true';
  });

  // Mobile Slide-in Drawer State
  const [mobileOpen, setMobileOpen] = useState(false);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    const fetchUnread = async () => {
      const token = localStorage.getItem('agri_jwt_token') || localStorage.getItem('agri_token');
      if (!token) return;
      try {
        const res = await fetch(`${API_BASE_URL}/expert/chat/notifications`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success && data.data) {
          const total = Object.values(data.data).reduce((sum, val) => sum + val, 0);
          setChatUnreadCount(total);
        }
      } catch (e) {
        // ignore
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 4000);
    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    const handleMobileToggle = () => setMobileOpen(prev => !prev);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('toggle-mobile-sidebar', handleMobileToggle);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('toggle-mobile-sidebar', handleMobileToggle);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  if (!user) return null;

  const handleToggle = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      localStorage.setItem('agri_sidebar_collapsed', String(next));
      return next;
    });
  };

  const getDashboardRoute = () => {
    if (!user) return '/app';
    if (user.role === 'admin') return '/admin';
    if (user.role === 'expert') return '/expert';
    if (user.role === 'buyer') return '/buyer-dashboard';
    return '/farmer';
  };

  const getMenuItems = () => {
    if (user.role === 'expert') {
      return [
        { to: '/expert', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { to: '/expert/queries', label: 'Assigned Queries', icon: HelpCircle },
        { to: '/expert/disease', label: 'Disease Diagnosis', icon: ShieldAlert },
        { to: '/expert/chat', label: 'Chat with Farmers', icon: MessageSquare },
        { to: '/expert/analytics', label: 'Analytics', icon: BarChart3 },
        { to: '/expert/notifications', label: 'Notifications', icon: Bell },
        { to: '/feedback', label: 'Feedback', icon: MessageSquare },
        { to: '/profile', label: 'Profile', icon: User }
      ];
    } else if (user.role === 'admin') {
      return [
        { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { to: '/admin/farmers', label: 'Farmer Management', icon: Users },
        { to: '/admin/experts', label: 'Expert Management', icon: UserCog },
        { to: '/admin/queries', label: 'Query Management', icon: MessageSquareMore },
        { to: '/admin/knowledge-gaps', label: 'Knowledge Gaps & ML', icon: Database },
        { to: '/seeds', label: 'Seed Availability', icon: Sprout },
        { to: '/admin/feedbacks', label: 'User Feedback', icon: MessageSquare },
        { to: '/profile', label: 'Profile Settings', icon: User }
      ];
    } else if (user.role === 'buyer') {
      return [
        { to: '/buyer-dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { to: '/prices', label: 'Price Tracker', icon: TrendingUp },
        { to: '/feedback', label: 'Feedback', icon: MessageSquare },
        { to: '/profile', label: 'Profile', icon: User }
      ];
    } else {
      return [
        { to: '/farmer', label: 'Dashboard', icon: LayoutDashboard, exact: true },
        { to: '/advisory', label: 'AI Advisory', icon: HelpCircle, exact: true },
        { to: '/history', label: 'Advisory History', icon: History },
        { to: '/seeds', label: 'Seed Availability', icon: Sprout },
        { to: '/flower-intelligence', label: 'Flower & Plant Intelligence', icon: Flower2 },
        { to: '/crop-recommendation', label: 'Crop Recommendation', icon: Leaf },
        { to: '/weather', label: 'Weather Forecast', icon: CloudRain },
        { to: '/marketplace', label: 'Marketplace', icon: ShoppingBag },
        { to: '/prices', label: 'Price Tracker', icon: TrendingUp },
        { to: '/schemes', label: 'Government Schemes', icon: Landmark },
        { to: '/reminders', label: 'Reminders', icon: Calendar },
        { to: '/farmer/chat', label: 'Chat with Expert', icon: MessageSquareMore },
        { to: '/farmer/notifications', label: 'Notifications', icon: Bell },
        { to: '/feedback', label: 'Feedback', icon: MessageSquare },
        { to: '/profile', label: 'Profile', icon: User }
      ];
    }
  };

  const menuItems = getMenuItems();

  const getTranslatedLabel = (label) => {
    const keyMap = {
      'Dashboard': user.role === 'expert' ? 'sidebar.dashboard' : user.role === 'farmer' ? 'sidebar.farmerPortal' : user.role === 'buyer' ? 'sidebar.buyerDashboard' : 'sidebar.adminPortal',
      'AI Advisory': 'sidebar.aiAdvisory',
      'Query History': 'sidebar.queryHistory',
      'Advisory History': 'sidebar.advisoryHistory',
      'Seed Availability': 'sidebar.seedAvailability',
      'Seed Management': 'sidebar.seedManagement',
      'Flower & Plant Intelligence': 'sidebar.flowerIntelligence',
      'Assigned Queries': 'sidebar.assignedQueries',
      'Crop Recommendation': 'sidebar.cropRecommendation',
      'Disease Detection': 'sidebar.diseaseDetection',
      'Disease Diagnosis': 'sidebar.diseaseDiagnosis',
      'Weather Forecast': 'sidebar.weatherForecast',
      'Marketplace': 'sidebar.marketplace',
      'Price Tracker': 'sidebar.priceTracker',
      'Government Schemes': 'sidebar.governmentSchemes',
      'Reminders': 'sidebar.reminders',
      'Farm Records': 'sidebar.farmRecords',
      'Community Forum': 'sidebar.communityForum',
      'Profile': 'sidebar.profile',
      'Profile Settings': 'sidebar.profileSettings',
      'Settings': 'sidebar.settings',
      'Farmer Management': 'sidebar.farmerManagement',
      'Expert Management': 'sidebar.expertManagement',
      'Query Management': 'sidebar.queryManagement',
      'Knowledge Gaps & ML': 'sidebar.knowledgeGapsMl',
      'User Feedback': 'sidebar.userFeedback',
      'Notifications': 'sidebar.notifications',
      'Chat with Farmers': 'sidebar.chatWithFarmers',
      'Chat with Expert': 'sidebar.chatWithExpert',
      'Analytics': 'sidebar.analytics',
      'Feedback': 'sidebar.feedback'
    };
    const key = keyMap[label];
    return key ? t(key, label) : label;
  };

  return (
    <>
      {/* Mobile Drawer Overlay Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-[#1B4332]/20 backdrop-blur-sm z-40 md:hidden"
        />
      )}

      {/* Sidebar aside wrapper */}
      <motion.aside
        animate={{ width: isCollapsed ? 80 : 256 }}
        transition={{ type: 'spring', damping: 22, stiffness: 120 }}
        role={mobileOpen ? 'dialog' : undefined}
        aria-modal={mobileOpen ? 'true' : undefined}
        aria-label={t('common.navigation', 'Navigation')}
        className={`fixed md:relative inset-y-0 left-0 z-50 md:z-40 bg-white border-r border-[#E5E7EB] flex flex-col h-[100dvh] md:h-full overflow-hidden max-w-[85vw] ${mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
          } transition-transform md:transition-none font-sans`}
      >

        {/* Header: Brand title or Toggle icon button */}
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} px-4 border-b border-[#E5E7EB] h-16 sm:h-20 shrink-0`}>
          {!isCollapsed && (
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 shrink-0 bg-[#E8F5E9] border border-[#C8E6C9] rounded-xl flex items-center justify-center shadow-inner">
                <Sprout className="w-5 h-5 text-[#2E7D32]" />
              </div>
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col shrink-0"
              >
                <span className="text-sm font-extrabold tracking-wider text-[#1B4332] font-mono">
                  AgriSaarthi <span className="text-[#2E7D32]">AI</span>
                </span>
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] font-mono font-bold tracking-wider self-start mt-0.5">
                  v1.2
                </span>
              </motion.div>
            </div>
          )}

          {/* Mobile Drawer Close Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label={t('common.close', 'Close')}
            className="w-10 h-10 rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] text-[#5F6F52] hover:text-[#2E7D32] flex items-center justify-center md:hidden cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleToggle}
            className="w-12 h-12 rounded-2xl bg-[#F8FFF5] border border-[#E5E7EB] text-[#5F6F52] hover:text-[#2E7D32] hover:border-[#C8E6C9] flex items-center justify-center transition shadow-sm shrink-0 cursor-pointer hidden md:flex"
            title={isCollapsed ? t('sidebar.expandSidebar') : t('sidebar.collapseSidebar')}
            aria-label={isCollapsed ? t('sidebar.expandSidebar') : t('sidebar.collapseSidebar')}
          >
            <motion.div
              animate={{ rotate: isCollapsed ? 180 : 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-center"
            >
              <ChevronLeft className="w-5 h-5" />
            </motion.div>
          </button>
        </div>

        {/* Navigation Label */}
        <div className="px-4 pt-4 pb-2 shrink-0">
          {!isCollapsed ? (
            <span className="text-[10px] uppercase font-bold tracking-widest text-[#5F6F52]/60 block">
              {t('common.navigation')}
            </span>
          ) : (
            <div className="h-4 border-b border-[#E5E7EB]/50 w-full" />
          )}
        </div>

        {/* Scrollable list items */}
        <nav className="flex-1 px-3 py-1 flex flex-col gap-1 overflow-y-auto overflow-x-hidden scrollbar-none">
          {menuItems
            .filter(item => !item.allowedRoles || item.allowedRoles.includes(user.role))
            .map((item, idx) => {
              const label = getTranslatedLabel(item.label);
              // Matches exact dashboard or subpaths
              const isActive = item.exact
                ? location.pathname === item.to
                : location.pathname.startsWith(item.to);

              const isChatRoute = item.to === '/farmer/chat' || item.to === '/expert/chat' || item.to === '/expert/notifications' || item.to === '/farmer/notifications';

              return (
                <NavLink
                  key={idx}
                  to={item.to}
                  className={`group relative flex items-center gap-3 px-3 h-11 rounded-xl transition-all duration-300 border shrink-0 ${isActive
                      ? 'bg-[#F8FFF5] text-[#1B4332] border-[#C8E6C9]'
                      : 'text-[#5F6F52] hover:bg-[#F8FFF5] hover:text-[#2E7D32] border-transparent'
                    }`}
                >
                  <div className={`w-8 h-8 flex items-center justify-center shrink-0 rounded-lg relative transition-all duration-300 ${isActive
                      ? 'bg-[#2E7D32] text-white shadow-md'
                      : 'bg-transparent text-[#5F6F52]/70 group-hover:text-[#2E7D32]'
                    }`}>
                    <item.icon className="w-4.5 h-4.5" />
                    {isCollapsed && isChatRoute && chatUnreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 border border-white rounded-full animate-ping" />
                    )}
                  </div>

                  {!isCollapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-xs font-semibold tracking-wide truncate flex items-center justify-between w-full"
                    >
                      <span>{label}</span>
                      {isChatRoute && chatUnreadCount > 0 && (
                        <span className="bg-red-500 text-white text-[9px] font-bold rounded-full w-4.5 h-4.5 flex items-center justify-center animate-pulse shrink-0 ml-2">
                          {chatUnreadCount}
                        </span>
                      )}
                    </motion.span>
                  )}

                  {isCollapsed && (
                    <div className="absolute left-20 ml-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#1B4332] text-[10px] font-bold tracking-wide whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg hidden md:block">
                      {label}
                    </div>
                  )}
                </NavLink>
              );
            })}
          {/* Pinned settings block inline with uniform spacing */}
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `group relative flex items-center gap-3 px-3 h-11 rounded-xl transition-all duration-300 border shrink-0 ${isActive
                ? 'bg-[#F8FFF5] text-[#1B4332] border-[#C8E6C9]'
                : 'text-[#5F6F52] hover:bg-[#F8FFF5] hover:text-[#2E7D32] border-transparent'
              }`
            }
          >
            <div className={`w-8 h-8 flex items-center justify-center shrink-0 rounded-lg transition-all duration-300 ${location.pathname === '/settings'
                ? 'bg-[#2E7D32] text-white shadow-md'
                : 'bg-transparent text-[#5F6F52]/70 group-hover:text-[#2E7D32]'
              }`}>
              <Settings className="w-4.5 h-4.5" />
            </div>
            {!isCollapsed && (
              <span className="text-xs font-semibold tracking-wide">
                {getTranslatedLabel('Settings')}
              </span>
            )}

            {isCollapsed && (
              <div className="absolute left-20 ml-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#1B4332] text-[10px] font-bold tracking-wide whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg hidden md:block">
                {getTranslatedLabel('Settings')}
              </div>
            )}
          </NavLink>
        </nav>

        {/* Pinned Secure Logout Button (Desktop & Mobile Drawer) */}
        <div className="p-3 border-t border-[#E5E7EB] shrink-0">
          <button
            type="button"
            onClick={() => { setLogoutError(''); setShowLogoutModal(true); }}
            aria-label={t('common.logout', 'Logout')}
            className="group relative w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-[#D32F2F] hover:bg-[#FFEBEE] border border-transparent hover:border-[#FFCDD2] transition-all cursor-pointer font-semibold text-xs"
          >
            <div className="w-8 h-8 flex items-center justify-center shrink-0 rounded-lg">
              <LogOut className="w-4.5 h-4.5 text-[#D32F2F]" aria-hidden="true" />
            </div>
            {!isCollapsed && <span>{t('common.logout', 'Logout')}</span>}
            {isCollapsed && (
              <div className="absolute left-20 ml-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#E5E7EB] text-[#D32F2F] text-[10px] font-bold tracking-wide whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg hidden md:block">
                {t('common.logout', 'Logout')}
              </div>
            )}
          </button>
        </div>

      </motion.aside>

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
