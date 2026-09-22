import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { Sprout, LogOut, User, Globe, Bell, Menu, Settings, HelpCircle, Search, Sun, Moon } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { locale, t, changeLanguage } = useI18n();
  const navigate = useNavigate();

  const getNavbarLabel = (key) => {
    const labels = {
      en: {
        welcomeBack: "Welcome back",
        subtitle: "Optimizing farm advisory yields today.",
        searchPlaceholder: "Search farmers, crops, schemes...",
        pending: "Pending",
        myProfile: "My Profile",
        settings: "Settings",
        helpSupport: "Help & Support",
        logout: "Logout"
      },
      ml: {
        welcomeBack: "വീണ്ടും സ്വാഗതം",
        subtitle: "ഫാം ഉപദേശങ്ങൾ മെച്ചപ്പെടുത്തുന്നു.",
        searchPlaceholder: "കർഷകർ, വിളകൾ, പദ്ധതികൾ എന്നിവ തിരയുക...",
        pending: "ബാക്കി",
        myProfile: "എന്റെ പ്രൊഫൈൽ",
        settings: "ക്രമീകരണങ്ങൾ",
        helpSupport: "സഹായവും പിന്തുണയും",
        logout: "ലോഗ് ഔട്ട്"
      },
      ta: {
        welcomeBack: "மீண்டும் வருக",
        subtitle: "பண்ணை ஆலோசனைகளை மேம்படுத்துதல்.",
        searchPlaceholder: "விவசாயிகள், பயிர்கள், திட்டங்களைத் தேடுங்கள்...",
        pending: "நிலுவையில் உள்ளது",
        myProfile: "என் சுயவிவரம்",
        settings: "அமைப்புகள்",
        helpSupport: "உதவி & ஆதரவு",
        logout: "வெளியேறு"
      },
      te: {
        welcomeBack: "తిరిగి స్వాగతం",
        subtitle: "వ్యవసాయ సలహాలను మెరుగుపరుస్తుంది.",
        searchPlaceholder: "రైతులు, పంటలు, పథకాలను వెతకండి...",
        pending: "పెండింగ్",
        myProfile: "నా ప్రొఫైల్",
        settings: "సెట్టింగ్స్",
        helpSupport: "సహాయం & మద్దతు",
        logout: "లాగ్ అవుట్"
      },
      hi: {
        welcomeBack: "फिर से स्वागत है",
        subtitle: "कृषि सलाह को बेहतर बनाना।",
        searchPlaceholder: "किसानों, फसलों, योजनाओं को खोजें...",
        pending: "लंबित",
        myProfile: "मेरी प्रोफ़ाइल",
        settings: "सेटिंग्स",
        helpSupport: "सहायता और सहायता",
        logout: "लॉग आउट"
      },
      kn: {
        welcomeBack: "ಮರಳಿ ಸ್ವಾಗತ",
        subtitle: "ಇಂದು ಕೃಷಿ ಸಲಹೆಗಳ ಇಳುವರಿಯನ್ನು ಉತ್ತಮಗೊಳಿಸುವುದು.",
        searchPlaceholder: "ರೈತರು, ಬೆಳೆಗಳು, ಯೋಜನೆಗಳನ್ನು ಹುಡುಕಿ...",
        pending: "ಬಾಕಿ ಉಳಿದಿರುವ",
        myProfile: "ನನ್ನ ಪ್ರೊಫೈಲ್",
        settings: "ಸೆಟ್ಟಿಂಗ್ಸ್",
        helpSupport: "ಸಹಾಯ ಮತ್ತು ಬೆಂಬಲ",
        logout: "ಲಾಗ್ ಔಟ್"
      }
    };
    const currentLocale = labels[locale] || labels['en'];
    return currentLocale[key] || key;
  };
  
  const [todayReminders, setTodayReminders] = useState([]);
  const [showBellDropdown, setShowBellDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');

  const profileRef = useRef(null);
  const bellRef = useRef(null);

  useEffect(() => {
    if (!user || user.role !== 'farmer') return;

    const loadTodayReminders = () => {
      const allReminders = JSON.parse(localStorage.getItem('agri_reminders') || '[]');
      const todayStr = new Date().toISOString().split('T')[0];
      const filtered = allReminders.filter(r => r.user_id === user.id && r.date === todayStr);
      setTodayReminders(filtered);
    };

    loadTodayReminders();
    const interval = setInterval(loadTodayReminders, 10000);
    return () => clearInterval(interval);
  }, [user]);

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
    <nav className="bg-white border-b border-[#E5E7EB] px-6 py-4 flex items-center justify-between sticky top-0 z-50 h-20 shadow-sm font-sans">
      
      {/* Brand logo & Mobile Drawer Toggle */}
      <div className="flex items-center gap-3">
        {user && (
          <button 
            onClick={() => window.dispatchEvent(new CustomEvent('toggle-mobile-sidebar'))}
            className="p-2.5 rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] text-[#5F6F52] hover:text-[#2E7D32] hover:border-[#C8E6C9] md:hidden cursor-pointer shrink-0 transition"
            title="Toggle Sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        
        {/* Welcome user message */}
        {user && (
          <div className="hidden sm:flex flex-col">
            <span className="text-sm font-bold text-[#1B4332]">
              {getNavbarLabel('welcomeBack')}, {user.fullName.split(' ')[0]} 👋
            </span>
            <span className="text-[10px] text-[#5F6F52] mt-0.5">
              {getNavbarLabel('subtitle')}
            </span>
          </div>
        )}
      </div>

      {/* Center Search Bar */}
      {user && (
        <div className="hidden md:flex items-center relative w-80 max-w-xs xl:w-96">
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
      <div className="flex items-center gap-4 relative">
        
        {/* Language selector */}
        {user && (
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F8FFF5] border border-[#C8E6C9] text-[#2E7D32] text-xs font-bold shadow-sm hover:border-[#2E7D32] transition">
            <Globe className="w-4 h-4 shrink-0 text-[#2E7D32]" />
            <select
              value={locale}
              onChange={(e) => changeLanguage(e.target.value)}
              className="bg-transparent text-[#2E7D32] border-none outline-none cursor-pointer text-xs font-bold font-sans pr-1"
              title="Select Platform Language"
            >
              <option value="en" className="bg-white text-[#1B4332]">English</option>
              <option value="ta" className="bg-white text-[#1B4332]">தமிழ் (Tamil - TA)</option>
              <option value="ml" className="bg-white text-[#1B4332]">മലയാളം (Malayalam - ML)</option>
              <option value="kn" className="bg-white text-[#1B4332]">ಕನ್ನಡ (Kannada - KN)</option>
              <option value="te" className="bg-white text-[#1B4332]">తెలుగు (Telugu - TE)</option>
              <option value="hi" className="bg-white text-[#1B4332]">हिन्दी (Hindi - HI)</option>
            </select>
          </div>
        )}

        {/* Notifications Bell */}
        {user && user.role === 'farmer' && (
          <div ref={bellRef} className="relative">
            <button
              onClick={() => setShowBellDropdown(!showBellDropdown)}
              className="p-2.5 rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] text-[#5F6F52] hover:text-[#2E7D32] hover:border-[#C8E6C9] transition cursor-pointer relative flex items-center justify-center shadow-sm"
            >
              <Bell className="w-4.5 h-4.5" />
              {todayReminders.length > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-[#D32F2F] text-white text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
                  {todayReminders.length}
                </span>
              )}
            </button>

            {showBellDropdown && (
              <div className="absolute right-0 mt-3.5 w-72 bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-col gap-3 text-xs shadow-xl z-50">
                <span className="font-bold border-b border-[#E5E7EB] pb-2 text-[#2E7D32] flex items-center justify-between">
                  <span>{t('reminders.dueToday')}</span>
                  <span className="text-[10px] font-mono text-[#5F6F52]">{todayReminders.length} {getNavbarLabel('pending')}</span>
                </span>
                
                {todayReminders.length === 0 ? (
                  <span className="text-[#5F6F52] text-center py-2">{t('reminders.noReminders')}</span>
                ) : (
                  <div className="flex flex-col gap-2 max-h-[180px] overflow-y-auto pr-1">
                    {todayReminders.map(r => (
                      <div key={r.id} className="p-2.5 rounded-xl bg-[#F8FFF5] border border-[#E5E7EB] text-left">
                        <span className="text-[9px] text-[#2E7D32] font-mono font-bold uppercase">{r.crop}</span>
                        <p className="text-[#1B4332] mt-0.5 font-semibold leading-normal">{r.task}</p>
                      </div>
                    ))}
                  </div>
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

                <div className="border-t border-[#E5E7EB] my-2" />

                <button
                  onClick={() => { setShowProfileDropdown(false); logout(); }}
                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#FFEBEE] hover:text-[#D32F2F] text-left cursor-pointer transition text-[#D32F2F]"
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
  );
}
