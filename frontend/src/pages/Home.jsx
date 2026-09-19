import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import AskQuery from './AskQuery';
import ExpertDashboard from './ExpertDashboard';
import AdminDashboard from './AdminDashboard';

export default function Home() {
  const { user, loading } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full border-4 border-emerald-950 border-t-emerald-400 animate-spin"></div>
          <span className="text-sm font-semibold text-emerald-400 font-mono tracking-widest uppercase">{t('common.loading')}</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Dynamic top navigation */}
      <Navbar />

      {/* Main body viewport */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* Left navigation drawer */}
        <Sidebar />

        {/* Dynamic page contents */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {user.role === 'farmer' && <AskQuery />}
          {user.role === 'expert' && <ExpertDashboard />}
          {user.role === 'admin' && <AdminDashboard />}
        </main>
        
      </div>
    </div>
  );
}
