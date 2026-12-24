import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { MessageSquare, Bell, AlertTriangle, ShieldAlert, Calendar, Clock } from 'lucide-react';

export default function FarmerNotifications() {
  const { token, user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [chatNotifications, setChatNotifications] = useState([]);
  const [emergencyAlerts, setEmergencyAlerts] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await api.getChatNotificationDetails(token);
      if (res.success) {
        setChatNotifications(res.data || []);
      }
      // Fetch emergency alerts for this farmer's district
      const emgRes = await api.getEmergencyAlerts(user?.district);
      if (emgRes.success && emgRes.data) {
        const matching = emgRes.data.filter(a => 
          a.district === 'All Districts' || 
          (a.district && a.district.toLowerCase() === (user?.district || '').toLowerCase())
        );
        setEmergencyAlerts(matching);
      }
      // Fetch crop management task reminders
      const remRes = await api.getReminders(token);
      if (remRes.success && Array.isArray(remRes.data)) {
        setReminders(remRes.data);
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
  }, [token, user]);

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

      <div className="bg-white border border-[#E5E7EB] rounded-3xl p-6 shadow-xl flex flex-col gap-5">
        {/* District Emergency Alerts */}
        {emergencyAlerts.length > 0 && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-red-50 border-2 border-red-300">
            <div className="flex items-center justify-between text-red-700 font-extrabold text-xs uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 animate-bounce" />
                Active District Emergency Advisories
              </span>
              <span className="px-2 py-0.5 rounded-full bg-red-200 text-red-800 text-[10px] font-mono">
                {user?.district || 'General Alert'}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {emergencyAlerts.map(emg => (
                <div key={emg.id || emg.alertCode} className="p-3.5 rounded-xl bg-white border border-red-200 shadow-sm flex flex-col gap-1 text-left">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-red-800 uppercase px-2 py-0.5 rounded bg-red-100">
                      🚨 {emg.severity || 'Emergency Alert'}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(emg.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-red-950 mt-1">{emg.title}</h4>
                  <p className="text-xs text-red-800 leading-relaxed">{emg.message}</p>
                  {emg.affectedCrops && (
                    <span className="text-[10px] font-mono text-red-600 font-bold mt-1">
                      Target Crops: {emg.affectedCrops}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Crop Task Reminders Section */}
        {reminders.length > 0 && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200">
            <div className="flex items-center justify-between text-emerald-800 font-extrabold text-xs uppercase tracking-wider">
              <span className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600" />
                Active Crop Management Reminders
              </span>
              <button 
                onClick={() => navigate('/reminders')}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
              >
                Manage Reminders ({reminders.length}) →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {reminders.map((rem) => {
                const todayStr = new Date().toISOString().split('T')[0];
                const isDueToday = (rem.date || '').split('T')[0] === todayStr;
                return (
                  <div 
                    key={rem.id}
                    onClick={() => navigate('/reminders')}
                    className={`p-3.5 rounded-xl border flex justify-between items-center gap-3 transition cursor-pointer ${
                      isDueToday 
                        ? 'bg-amber-50 border-amber-300 shadow-sm' 
                        : 'bg-white border-emerald-100 hover:border-emerald-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <div className={`p-2 rounded-lg mt-0.5 ${isDueToday ? 'bg-amber-200 text-amber-900' : 'bg-emerald-100 text-emerald-800'}`}>
                        <Clock className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-mono font-bold uppercase text-emerald-700">
                          {rem.crop}
                        </span>
                        <h5 className="text-xs font-bold text-slate-800">{rem.task}</h5>
                        <span className="text-[10px] text-slate-500 font-mono mt-0.5">
                          {isDueToday ? '⚡ Due Today' : `Scheduled: ${rem.date}`}
                        </span>
                      </div>
                    </div>
                    {isDueToday && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-200 text-amber-900 text-[10px] font-bold shrink-0 animate-pulse">
                        Due Today
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <div className="w-8 h-8 rounded-full border-3 border-slate-200 border-t-green-600 animate-spin"></div>
            <span className="text-xs text-slate-400 font-semibold">{t('common.loading') || 'Loading notifications...'}</span>
          </div>
        ) : chatNotifications.length === 0 && emergencyAlerts.length === 0 && reminders.length === 0 ? (
          <div className="text-center py-16 text-slate-400 text-xs font-semibold">
            {t('notifications.noNotifications') || 'No new notifications.'}
          </div>
        ) : (
          chatNotifications.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Expert Chat Messages
              </span>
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
          )
        )}
      </div>
    </div>
  );
}
