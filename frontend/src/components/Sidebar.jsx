import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { motion } from 'framer-motion';
import { 
  HelpCircle, History, LayoutDashboard, Calendar, 
  MessageSquare, TrendingUp, Smartphone, User, Settings,
  ChevronLeft, ChevronRight, Menu, CloudRain, ShieldAlert,
  ShoppingBag, Leaf, Landmark, Sprout, Sparkles, BookOpen,
  BarChart3, Bell, Users, UserCog, MessageSquareMore, Database,
  ShieldCheck, LogOut
} from 'lucide-react';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { locale, t } = useI18n();
  const location = useLocation();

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
      const token = localStorage.getItem('agri_token');
      if (!token) return;
      try {
        const res = await fetch('/api/expert/chat/notifications', {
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
    window.addEventListener('toggle-mobile-sidebar', handleMobileToggle);
    return () => window.removeEventListener('toggle-mobile-sidebar', handleMobileToggle);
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
    const enLabels = {
      'Dashboard': user.role === 'expert' ? 'Dashboard' : user.role === 'farmer' ? 'Farmer Portal' : user.role === 'buyer' ? 'Buyer Dashboard' : 'Admin Portal',
      'AI Advisory': 'AI Advisory',
      'Query History': 'Query History',
      'Advisory History': 'Advisory History',
      'Seed Availability': 'Seed Availability',
      'Seed Management': 'Seed Management',
      'Expert AI Assistant': 'Expert AI Assistant',
      'Assigned Queries': 'Assigned Queries',
      'Crop Recommendation': 'Crop Recommendation',
      'Disease Detection': 'Disease Control',
      'Weather Forecast': 'Weather Forecast',
      'Marketplace': 'Marketplace',
      'Price Tracker': 'Price Tracker',
      'Government Schemes': 'Govt Schemes',
      'Reminders': 'Reminders',
      'Farm Records': 'Farm Records',
      'Community Forum': 'Community Forum',
      'Profile': 'Profile Settings',
      'Settings': 'Settings',
      'Farmer Management': 'Farmer Management',
      'Expert Management': 'Expert Management',
      'Query Management': 'Query Management',
      'User Feedback': 'User Feedback',
      'Knowledge Base': 'Knowledge Base',
      'Knowledge Gaps & ML': 'Knowledge Gaps & ML',
      'Analytics & Reports': 'Analytics & Reports',
      'Notifications': 'Notifications',
      'System Settings': 'System Settings',
      'Profile Settings': 'Profile Settings',
      'AI Suggested Responses': 'AI Suggested Responses',
      'Disease Diagnosis': 'Disease Diagnosis',
      'Crop Recommendations': 'Crop Recommendations',
      'Chat with Farmers': 'Chat with Farmers',
      'Chat with Expert': 'Chat with Expert',
      'Analytics': 'Analytics',
      'Feedback': 'Feedback & Suggestions'
    };

    const mlLabels = {
      'Dashboard': user.role === 'expert' ? 'ഡാഷ്‌ബോർഡ്' : user.role === 'farmer' ? 'കർഷക പോർട്ടൽ' : 'അഡ്മിൻ പോർട്ടൽ',
      'AI Advisory': 'AI ഉപദേശം',
      'Query History': 'ഉപദേശ ചരിത്രം',
      'Advisory History': 'ഉപദേശ ചരിത്രം',
      'Seed Availability': 'വിത്ത് ലഭ്യത',
      'Seed Management': 'വിത്ത് മാനേജ്‌മെന്റ്',
      'Expert AI Assistant': 'വിദഗ്ദ്ധ AI അസിസ്റ്റന്റ്',
      'Assigned Queries': 'അസൈൻ ചെയ്ത ചോദ്യങ്ങൾ',
      'Crop Recommendation': 'വിള നിർദ്ദേശം',
      'Disease Detection': 'രോഗനിർണ്ണയം',
      'Weather Forecast': 'കാലാവസ്ഥ പ്രവചനം',
      'Marketplace': 'കാർഷിക വിപണി',
      'Price Tracker': 'വിപണി വിലകൾ',
      'Government Schemes': 'സർക്കാർ പദ്ധതികൾ',
      'Reminders': 'ഓർമ്മപ്പെടുത്തൽ',
      'Farm Records': 'ഫാം റെക്കോർഡുകൾ',
      'Community Forum': 'കർഷക കൂട്ടായ്മ',
      'Profile': 'പ്രൊഫൈൽ',
      'Settings': 'ക്രമീകരണങ്ങൾ',
      'Farmer Management': 'കർഷക മാനേജ്‌മെന്റ്',
      'Expert Management': 'വിദഗ്ദ്ധ മാനേജ്‌മെന്റ്',
      'Query Management': 'ചോദ്യ മാനേജ്‌മെന്റ്',
      'Knowledge Gaps & ML': 'വിവര വിടവുകൾ & ML',
      'User Feedback': 'ഫീഡ്‌ബാക്ക്',
      'Knowledge Base': 'വിവര ശേഖരം',
      'Analytics & Reports': 'വിശകലനവും റിപ്പോർട്ടുകളും',
      'Notifications': 'അറിയിപ്പുകൾ',
      'System Settings': 'സിസ്റ്റം ക്രമീകരണങ്ങൾ',
      'Profile Settings': 'പ്രൊഫൈൽ ക്രമീകരണങ്ങൾ',
      'AI Suggested Responses': 'AI നിർദ്ദേശങ്ങൾ',
      'Disease Diagnosis': 'രോഗനിർണ്ണയം',
      'Crop Recommendations': 'വിള നിർദ്ദേശങ്ങൾ',
      'Chat with Farmers': 'കർഷകരുമായി ചാറ്റ്',
      'Chat with Expert': 'വിദഗ്ദ്ധനുമായി ചാറ്റ്',
      'Analytics': 'വിശകലനം',
      'Feedback': 'ഫീഡ്‌ബാക്ക്'
    };

    const taLabels = {
      'Dashboard': user.role === 'expert' ? 'டாஷ்போர்டு' : user.role === 'farmer' ? 'உழவர் போர்டல்' : 'நிர்வாகி போர்டல்',
      'AI Advisory': 'AI ஆலோசனைகள்',
      'Query History': 'கேள்வி வரலாறு',
      'Crop Recommendation': 'பயிர் பரிந்துரை',
      'Disease Detection': 'நோய் கண்டறிதல்',
      'Weather Forecast': 'வானிலை முன்னறிவிப்பு',
      'Marketplace': 'பயிர் சந்தை',
      'Price Tracker': 'சந்தை விலை',
      'Government Schemes': 'அரசு திட்டங்கள்',
      'Reminders': 'நினைவூட்டல்கள்',
      'Farm Records': 'பண்ணை பதிவுகள்',
      'Community Forum': 'விவசாயிகள் மன்றம்',
      'Profile': 'சுயவிவரம்',
      'Settings': 'அமைப்புகள்',
      'Farmer Management': 'விவசாயிகள் மேலாண்மை',
      'Expert Management': 'நிபுணர்கள் மேலாண்மை',
      'Query Management': 'கேள்விகள் மேலாண்மை',
      'User Feedback': 'பயனர் கருத்து',
      'Knowledge Base': 'அறிவுத் தளம்',
      'Analytics & Reports': 'பகுப்பாய்வு மற்றும் அறிக்கைகள்',
      'Notifications': 'அறிவிப்புகள்',
      'System Settings': 'முறைமை அமைப்புகள்',
      'Profile Settings': 'சுயவிவர அமைப்புகள்',
      'AI Suggested Responses': 'AI பரிந்துரைகள்',
      'Disease Diagnosis': 'நோய் கண்டறிதல்',
      'Crop Recommendations': 'பயிர் பரிந்துரைகள்',
      'Chat with Farmers': 'விவசாயிகளுடன் அரட்டை',
      'Chat with Expert': 'நிபுணருடன் அரட்டை',
      'Analytics': 'பகுப்பாய்வு',
      'Feedback': 'கருத்து & பரிந்துரைகள்'
    };

    const teLabels = {
      'Dashboard': user.role === 'expert' ? 'డాష్‌ಬೋರ್డ్' : user.role === 'farmer' ? 'రైతు పోర్టల్' : 'అడ్మిన్ పోర్టల్',
      'AI Advisory': 'AI ఆటోమేటిక్ సలహా',
      'Query History': 'ప్రశ్నల చరిత్ర',
      'Crop Recommendation': 'పంట సిఫార్సులు',
      'Disease Detection': 'వ్యాధి నిర్ధారణ',
      'Weather Forecast': 'వాతావరణ హెచ్చరికలు',
      'Marketplace': 'పంటల బజారు',
      'Price Tracker': 'ధరల ట్రెండ్',
      'Government Schemes': 'ప్రభుత్వ పథకాలు',
      'Reminders': 'రిమైండర్లు',
      'Farm Records': 'పంట రికార్డులు',
      'Community Forum': 'రైతుల ఫోరమ్',
      'Profile': 'ప్రొఫైల్ సెట్టింగ్స్',
      'Settings': 'సెట్టింగ్స్',
      'Farmer Management': 'రైతుల నిర్వహణ',
      'Expert Management': 'నిపుణుల నిర్వహణ',
      'Query Management': 'ప్రశ్నల నిర్వహణ',
      'User Feedback': 'వినియోగదారుల అభిప్రాయం',
      'Knowledge Base': 'జ్ఞాన కేంద్రం',
      'Notifications': 'నోటిఫికేషన్లు',
      'Chat with Farmers': 'రైతులతో చాట్',
      'Chat with Expert': 'నిపుణుడితో చాట్',
      'Analytics': 'విశ్లేషణ',
      'Feedback': 'అభిప్రాయం & సూచనలు'
    };

    const hiLabels = {
      'Dashboard': user.role === 'expert' ? 'डैशबोर्ड' : user.role === 'farmer' ? 'किसान पोर्टल' : 'एडमिन पोर्टल',
      'AI Advisory': 'AI सलाहकार',
      'Query History': 'सलाह इतिहास',
      'Crop Recommendation': 'फसल सलाह',
      'Disease Detection': 'रोग नियंत्रण',
      'Weather Forecast': 'मौसम पूर्वानुमान',
      'Marketplace': 'मंडी बाजार',
      'Price Tracker': 'मंडी भाव',
      'Government Schemes': 'सरकारी योजनाएं',
      'Reminders': 'अनुस्मारक',
      'Farm Records': 'कृषि रिकॉर्ड',
      'Community Forum': 'किसान मंच',
      'Profile': 'मेरी प्रोफ़ाइल',
      'Settings': 'सेटिंग्स',
      'Farmer Management': 'किसान प्रबंधन',
      'Expert Management': 'विशेषज्ञ प्रबंधन',
      'Query Management': 'प्रश्न प्रबंधन',
      'User Feedback': 'उपयोगकर्ता प्रतिक्रिया',
      'Knowledge Base': 'ज्ञानकोश',
      'Notifications': 'अधिसूचनाएं',
      'Chat with Farmers': 'किसानों से बातचीत',
      'Chat with Expert': 'विशेषज्ञ से बातचीत',
      'Analytics': 'विश्लेषण',
      'Feedback': 'प्रतिक्रिया और सुझाव'
    };

    const knLabels = {
      'Dashboard': user.role === 'expert' ? 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್' : user.role === 'farmer' ? 'ರೈತರ ಪೋರ್ಟಲ್' : 'ಅಡ್ಮಿನ್ ಪೋರ್ಟಲ್',
      'AI Advisory': 'AI ಸಲಹೆ',
      'Query History': 'ಸಲಹೆ ಇತಿಹಾಸ',
      'Crop Recommendation': 'ಬೆಳೆ ಸಲಹೆ',
      'Disease Detection': 'ರೋಗ ನಿಯಂತ್ರಣ',
      'Weather Forecast': 'ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ',
      'Marketplace': 'ಮಾರುಕಟ್ಟೆ',
      'Price Tracker': 'ಬೆಲೆ ಟ್ರ್ಯಾಕರ್',
      'Government Schemes': 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು',
      'Reminders': 'ಜ್ಞಾಪನೆಗಳು',
      'Farm Records': 'ಕೃಷಿ ದಾಖಲೆಗಳು',
      'Community Forum': 'ರೈತರ ವೇದಿಕೆ',
      'Profile': 'ಪ್ರೊಫೈಲ್ ಸೆಟ್ಟಿಂಗ್ಸ್',
      'Settings': 'ಸೆಟ್ಟಿಂಗ್ಸ್',
      'Farmer Management': 'ರೈತರ ನಿರ್ವಹಣೆ',
      'Expert Management': 'ತಜ್ಞರ ನಿರ್ವಹಣೆ',
      'Query Management': 'ಪ್ರಶ್ನೆ ನಿರ್ವಹಣೆ',
      'User Feedback': 'ಬಳಕೆದಾರರ ಪ್ರತಿಕ್ರಿಯೆ',
      'Knowledge Base': 'ಮಾಹಿತಿ ಕೇಂದ್ರ',
      'Notifications': 'ಅಧಿಸೂಚನೆಗಳು',
      'Chat with Farmers': 'ರೈತರೊಂದಿಗೆ ಚಾಟ್',
      'Chat with Expert': 'ತಜ್ಞರೊಂದಿಗೆ ಚಾಟ್',
      'Analytics': 'ವಿಶ್ಲೇಷಣೆ',
      'Feedback': 'ಪ್ರತಿಕ್ರಿಯೆ ಮತ್ತು ಸಲಹೆಗಳು'
    };

    const currentLabels = locale === 'ml' ? mlLabels : locale === 'ta' ? taLabels : locale === 'te' ? teLabels : locale === 'hi' ? hiLabels : locale === 'kn' ? knLabels : enLabels;
    return currentLabels[label] || label;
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
        className={`fixed md:relative inset-y-0 left-0 z-40 bg-white border-r border-[#E5E7EB] flex flex-col h-screen md:h-full overflow-hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        } transition-transform md:transition-none font-sans`}
      >
        
        {/* Header: Brand title or Toggle icon button */}
        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'} px-4 border-b border-[#E5E7EB] h-20 shrink-0`}>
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
          
          <button
            onClick={handleToggle}
            className="w-12 h-12 rounded-2xl bg-[#F8FFF5] border border-[#E5E7EB] text-[#5F6F52] hover:text-[#2E7D32] hover:border-[#C8E6C9] flex items-center justify-center transition shadow-sm shrink-0 cursor-pointer hidden md:flex"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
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
                  className={`group relative flex items-center gap-3 px-3 h-11 rounded-xl transition-all duration-300 border shrink-0 ${
                    isActive
                      ? 'bg-[#F8FFF5] text-[#1B4332] border-[#C8E6C9]'
                      : 'text-[#5F6F52] hover:bg-[#F8FFF5] hover:text-[#2E7D32] border-transparent'
                  }`}
                >
                  <div className={`w-8 h-8 flex items-center justify-center shrink-0 rounded-lg relative transition-all duration-300 ${
                    isActive 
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
                `group relative flex items-center gap-3 px-3 h-11 rounded-xl transition-all duration-300 border shrink-0 ${
                  isActive
                    ? 'bg-[#F8FFF5] text-[#1B4332] border-[#C8E6C9]'
                    : 'text-[#5F6F52] hover:bg-[#F8FFF5] hover:text-[#2E7D32] border-transparent'
                }`
              }
            >
              <div className={`w-8 h-8 flex items-center justify-center shrink-0 rounded-lg transition-all duration-300 ${
                location.pathname === '/settings' 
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

      </motion.aside>
    </>
  );
}
