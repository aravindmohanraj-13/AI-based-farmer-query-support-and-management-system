import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { I18nProvider } from './contexts/I18nContext';

// Pages
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import History from './pages/History';
import Reminders from './pages/Reminders';
import MarketPrices from './pages/MarketPrices';
import GovernmentSchemes from './pages/GovernmentSchemes';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import WeatherUpdates from './pages/WeatherUpdates';
import HelpSupport from './pages/HelpSupport';
import FeedbackPage from './pages/FeedbackPage';
import AdminDashboard from './pages/AdminDashboard';
import ExpertDashboard from './pages/ExpertDashboard';
import AskQuery from './pages/AskQuery';
import Marketplace from './pages/Marketplace';
import FarmerDashboard from './pages/FarmerDashboard';
import Onboarding from './pages/Onboarding';
import FarmerChat from './pages/FarmerChat';
import FarmerNotifications from './pages/FarmerNotifications';
import BuyerDashboard from './pages/BuyerDashboard';
import CropRecommendation from './pages/CropRecommendation';
import SeedAvailability from './pages/SeedAvailability';
import ExploreFlowers from './pages/flowers/ExploreFlowers';
import FlowerRecommendations from './pages/flowers/FlowerRecommendations';
import FlowerGuideDetail from './pages/flowers/FlowerGuideDetail';
import IdentifyMyPlant from './pages/flowers/IdentifyMyPlant';
import IdentificationHistory from './pages/flowers/IdentificationHistory';
import DiagnosePlantDisease from './pages/flowers/DiagnosePlantDisease';
import FertilizerCalculator from './pages/flowers/FertilizerCalculator';
import RecoveryDashboard from './pages/flowers/RecoveryDashboard';
import MyFlowerFarms from './pages/flowers/MyFlowerFarms';

// Layout wrappers
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import NetworkStatusBanner from './components/NetworkStatusBanner';
import { ThemeProvider } from './contexts/ThemeContext';

// Route protection guard
function ProtectedRoute({ children, allowedRoles }) {
  const { user, token, loading } = useAuth();

  // Prevent browser back-button / bfcache from exposing authenticated pages after logout
  React.useEffect(() => {
    const handlePageShow = (event) => {
      const storedToken = localStorage.getItem('agri_jwt_token');
      if ((event.persisted || !storedToken) && !storedToken) {
        window.location.replace('/login');
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  if (loading) {
    return (
      <div className="flex h-[100dvh] w-full items-center justify-center bg-slate-50">
        <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-green-600 animate-spin"></div>
      </div>
    );
  }

  if (!user || !token || !localStorage.getItem('agri_jwt_token')) {
    return <Navigate to="/login" replace />;
  }

  const isProfileDone = user.onboardingCompleted || user.profile_completed || user.isProfileCompleted;

  if (user.role === 'farmer' && !isProfileDone && window.location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/app" replace />;
  }

  return children;
}

// Redirector to appropriate dashboard based on user role
function AppDashboardRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-green-600 animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const isProfileDone = user.onboardingCompleted || user.profile_completed || user.isProfileCompleted;

  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'expert') return <Navigate to="/expert" replace />;
  if (user.role === 'buyer') return <Navigate to="/buyer-dashboard" replace />;
  if (user.role === 'farmer' && !isProfileDone) return <Navigate to="/onboarding" replace />;
  return <Navigate to="/farmer" replace />;
}

// Inner App with routing layout
function AppRoutes() {
  const renderDashboardLayout = (Component) => (
    <div className="min-h-screen h-[100dvh] flex flex-col overflow-hidden w-full max-w-full">
      <Navbar />
      <div className="flex-1 flex flex-row overflow-hidden min-w-0">
        <Sidebar />
        <main className="flex-1 min-w-0 p-3 sm:p-4 md:p-6 lg:p-8 overflow-y-auto overflow-x-hidden bg-slate-50">
          <Component />
        </main>
      </div>
    </div>
  );

  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Redirector */}
      <Route path="/app" element={<AppDashboardRedirect />} />

      <Route
        path="/onboarding"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            <Onboarding />
          </ProtectedRoute>
        }
      />

      {/* Protected Dashboards */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            {renderDashboardLayout(AdminDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/farmers"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            {renderDashboardLayout(AdminDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/experts"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            {renderDashboardLayout(AdminDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/queries"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            {renderDashboardLayout(AdminDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/feedbacks"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            {renderDashboardLayout(AdminDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/knowledge-gaps"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            {renderDashboardLayout(AdminDashboard)}
          </ProtectedRoute>
        }
      />



      <Route
        path="/expert"
        element={
          <ProtectedRoute allowedRoles={['expert']}>
            {renderDashboardLayout(ExpertDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/expert/queries"
        element={
          <ProtectedRoute allowedRoles={['expert']}>
            {renderDashboardLayout(ExpertDashboard)}
          </ProtectedRoute>
        }
      />
      <Route path="/expert/ai-assistant" element={<Navigate to="/expert" replace />} />

      <Route
        path="/expert/disease"
        element={
          <ProtectedRoute allowedRoles={['expert']}>
            {renderDashboardLayout(ExpertDashboard)}
          </ProtectedRoute>
        }
      />


      <Route
        path="/expert/chat"
        element={
          <ProtectedRoute allowedRoles={['expert']}>
            {renderDashboardLayout(ExpertDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/expert/analytics"
        element={
          <ProtectedRoute allowedRoles={['expert']}>
            {renderDashboardLayout(ExpertDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/expert/notifications"
        element={
          <ProtectedRoute allowedRoles={['expert']}>
            {renderDashboardLayout(ExpertDashboard)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(FarmerDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/crop-recommendation"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(CropRecommendation)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(ExploreFlowers)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/recommendations"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(FlowerRecommendations)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/guides/:slug"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(FlowerGuideDetail)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/identify"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(IdentifyMyPlant)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/diagnose"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(DiagnosePlantDisease)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/calculator"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(FertilizerCalculator)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/recovery"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(RecoveryDashboard)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/farms"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(MyFlowerFarms)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/flower-intelligence/history"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(IdentificationHistory)}
          </ProtectedRoute>
        }
      />
      <Route
        path="/farmer/chat"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(FarmerChat)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/advisory"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(AskQuery)}
          </ProtectedRoute>
        }
      />



      <Route
        path="/schemes"
        element={
          <ProtectedRoute>
            {renderDashboardLayout(GovernmentSchemes)}
          </ProtectedRoute>
        }
      />

      {/* Protected Action Pages */}
      <Route
        path="/history"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(History)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/seeds"
        element={
          <ProtectedRoute>
            {renderDashboardLayout(SeedAvailability)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/reminders"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(Reminders)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/farmer/notifications"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(FarmerNotifications)}
          </ProtectedRoute>
        }
      />



      <Route
        path="/prices"
        element={
          <ProtectedRoute allowedRoles={['farmer', 'buyer']}>
            {renderDashboardLayout(MarketPrices)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/marketplace"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(Marketplace)}
          </ProtectedRoute>
        }
      />

      {/* Buyer / Market Storekeeper Dashboard */}
      <Route
        path="/buyer-dashboard"
        element={
          <ProtectedRoute allowedRoles={['buyer']}>
            {renderDashboardLayout(BuyerDashboard)}
          </ProtectedRoute>
        }
      />



      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            {renderDashboardLayout(Profile)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/weather"
        element={
          <ProtectedRoute allowedRoles={['farmer']}>
            {renderDashboardLayout(WeatherUpdates)}
          </ProtectedRoute>
        }
      />



      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            {renderDashboardLayout(Settings)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/help-support"
        element={
          <ProtectedRoute>
            {renderDashboardLayout(HelpSupport)}
          </ProtectedRoute>
        }
      />

      <Route
        path="/feedback"
        element={
          <ProtectedRoute allowedRoles={['farmer', 'expert', 'buyer']}>
            {renderDashboardLayout(FeedbackPage)}
          </ProtectedRoute>
        }
      />

      {/* Redirects */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <Router>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <NetworkStatusBanner />
            <AppRoutes />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </Router>
  );
}
