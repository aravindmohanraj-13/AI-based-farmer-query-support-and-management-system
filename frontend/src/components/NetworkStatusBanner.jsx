import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';

export default function NetworkStatusBanner() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [syncState, setSyncState] = useState(null); // { type: 'syncing' | 'synced', count: number }

  useEffect(() => {
    const handleOffline = () => {
      setIsOnline(false);
      setSyncState(null);
    };

    const handleOnline = async () => {
      setIsOnline(true);
      try {
        const queued = JSON.parse(localStorage.getItem('agri_queries') || '[]').filter(q => q.synced === false);
        if (queued.length > 0 && token) {
          setSyncState({ type: 'syncing', count: queued.length });
          const res = await api.syncOfflineQueries(token);
          if (res?.success && res.count > 0) {
            setSyncState({ type: 'synced', count: res.count });
            setTimeout(() => setSyncState(null), 5000);
          } else {
            setSyncState(null);
          }
        }
      } catch {
        setSyncState(null);
      }
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [token]);

  if (isOnline && !syncState) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 right-4 z-50 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 transition-all ${
        !isOnline
          ? 'bg-amber-50 border-amber-300 text-amber-900'
          : 'bg-emerald-50 border-emerald-300 text-emerald-900'
      }`}
    >
      {!isOnline ? (
        <>
          <WifiOff className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{t('network.offlineBanner')}</span>
        </>
      ) : (
        <>
          {syncState.type === 'syncing' ? (
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-700 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          )}
          <span>
            {syncState.type === 'syncing'
              ? t('network.syncingQueries', { count: syncState.count })
              : t('network.syncedQueries', { count: syncState.count })}
          </span>
        </>
      )}
    </div>
  );
}
