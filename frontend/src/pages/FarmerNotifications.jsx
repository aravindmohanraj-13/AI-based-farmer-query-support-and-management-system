import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { MessageSquare, Bell } from 'lucide-react';

export default function FarmerNotifications() {
  const { token } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [chatNotifications, setChatNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await api.getChatNotificationDetails(token);
      if (res.success) {
        setChatNotifications(res.data || []);
      }
    } catch (e) {
      console.error('Error fetching notifications:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 3000);
    return () => clearInterval(interval);
  }, [token]);

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full pb-10">
      <div className="flex flex-col gap-1.5 border-b border-[#10D28C]/10 pb-5">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
          <Bell className="w-8 h-8 text-green-600 animate-pulse" />
          <span>{t('notifications.title') || 'Notifications Log'}</span>
        </h1>
        <p className="text-slate-500 text-sm font-semibold">
          Review incoming chat notifications and expert replies.
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-3xl p-6 shadow-xl flex flex-col gap-4">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-green-600 animate-spin"></div>
            <span className="text-xs text-slate-400 font-semibold">{t('common.loading') || 'Loading notifications...'}</span>
          </div>
        ) : chatNotifications.length === 0 ? (
          <div className="text-center py-16 text-slate-400 text-xs font-semibold">
            {t('notifications.noNotifications') || 'No new notifications.'}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {chatNotifications.map((notif) => (
              <div 
                key={notif.id} 
                onClick={() => {
                  localStorage.setItem('agri_chat_selected_user', notif.partnerId);
                  navigate('/farmer/chat');
                }}
                className="p-4 rounded-2xl border flex justify-between items-center gap-4 bg-[#E8F5E9] border-[#2E7D32] text-[#1B4332] cursor-pointer hover:bg-[#C8E6C9]/40 transition animate-pulse"
              >
                <div className="flex items-center gap-2.5">
                  <MessageSquare className="w-4 h-4 text-[#2E7D32]" />
                  <span className="text-xs font-bold">
                    New message from {notif.senderName}: "{notif.messageText}"
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-semibold whitespace-nowrap">
                  {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
