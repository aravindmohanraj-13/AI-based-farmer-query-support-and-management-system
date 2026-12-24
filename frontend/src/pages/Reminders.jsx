import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { Calendar, Bell, Plus, Trash2, CheckCircle, Clock } from 'lucide-react';

export default function Reminders() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  
  // Form input states
  const [crop, setCrop] = useState('Coconut');
  const [task, setTask] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const crops = [
    'Coconut', 'Paddy', 'Rubber', 'Banana', 'Pepper', 'Cardamom', 'Coffee', 'Tea',
    'Ginger', 'Turmeric', 'Arecanut', 'Cashew', 'Cocoa', 'Tapioca', 'Jackfruit',
    'Mango', 'Pineapple', 'Nutmeg', 'Vanilla', 'Onion', 'Tomato', 'Brinjal',
    'Okra', 'Chilli', 'Cabbage', 'Cauliflower', 'Cucumber', 'Bitter Gourd',
    'Ash Gourd', 'Pumpkin', 'Green Gram', 'Black Gram', 'Cowpea', 'Groundnut',
    'Sesame', 'Sugarcane'
  ];

  const cropEmojis = {
    coconut: '🌴',
    paddy: '🌾',
    rubber: '🌳',
    banana: '🍌',
    pepper: '🌶️',
    cardamom: '🌿',
    coffee: '☕',
    tea: '🍃',
    ginger: '🌱',
    turmeric: '💛',
    arecanut: '🥥',
    cashew: '🥜',
    cocoa: '🍫',
    tapioca: '🥔',
    jackfruit: '🍈',
    mango: '🥭',
    pineapple: '🍍',
    nutmeg: '🌰',
    vanilla: '🌸',
    onion: '🧅',
    tomato: '🍅',
    brinjal: '🍆',
    okra: '🥖',
    chilli: '🌶️',
    cabbage: '🥬',
    cauliflower: '🥦',
    cucumber: '🥒',
    'bitter gourd': '🥒',
    'ash gourd': '🍈',
    pumpkin: '🎃',
    'green gram': '🌱',
    'black gram': '🌱',
    cowpea: '🌱',
    groundnut: '🥜',
    sesame: '🌱',
    sugarcane: '🎋'
  };

  const [toastNotification, setToastNotification] = useState(null);

  const playNotificationChime = () => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.45);
    } catch (e) {
      console.warn('Audio chime warning:', e);
    }
  };

  const triggerBrowserNotification = (title, body) => {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon: '/favicon.svg'
        });
      } catch (e) {
        console.warn('Browser notification error:', e);
      }
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, {
            body,
            icon: '/favicon.svg'
          });
        }
      });
    }
  };

  const fetchReminders = async () => {
    if (!token) return;
    try {
      const res = await api.getReminders(token);
      if (res.success) {
        setReminders(res.data);
        checkAndTriggerNotifications(res.data);
        const total = Math.ceil(res.data.length / 6);
        if (currentPage > total && total > 0) {
          setCurrentPage(total);
        }
      }
    } catch (error) {
      console.error('Error fetching reminders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchReminders();
    }
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [token]);

  const checkAndTriggerNotifications = (list) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayTasks = list.filter(r => (r.date || '').split('T')[0] === todayStr);

    if (todayTasks.length > 0 && !sessionStorage.getItem('agri_reminded_today')) {
      sessionStorage.setItem('agri_reminded_today', '1');
      playNotificationChime();
      const first = todayTasks[0];
      const title = '🚨 AgriSaarthi: Task Due Today!';
      const body = `${first.crop} — ${first.task}`;
      triggerBrowserNotification(title, body);
      setToastNotification({
        show: true,
        title,
        body,
        isDueToday: true,
        crop: first.crop,
        task: first.task,
        date: todayStr
      });
      setTimeout(() => setToastNotification(null), 7000);
    }

    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    list.forEach(r => {
      const rDate = (r.date || '').split('T')[0];
      if (rDate === todayStr && !r.triggered) {
        triggerBrowserNotification('AgriSaarthi: Task Due Today!', `${r.crop} - ${r.task}`);
        api.triggerReminder(r.id, token).then(() => {
          window.dispatchEvent(new Event('remindersUpdated'));
        }).catch(err => console.error(err));
      }
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!task.trim()) return;

    try {
      const res = await api.addReminder({ crop, task, date }, token);
      if (res.success) {
        setTask('');
        fetchReminders();

        // 1. Determine if due today or scheduled
        const todayStr = new Date().toISOString().split('T')[0];
        const isToday = date === todayStr;
        const title = isToday ? '🚨 AgriSaarthi: Task Due Today!' : '🔔 AgriSaarthi: Reminder Set!';
        const body = `${crop} — ${task} (${isToday ? 'Due Today' : `Scheduled for ${date}`})`;

        // 2. Play audible sound chime
        playNotificationChime();

        // 3. Trigger native desktop browser notification
        triggerBrowserNotification(title, body);

        // 4. Show on-screen floating notification banner
        setToastNotification({
          show: true,
          title,
          body,
          isDueToday: isToday,
          crop,
          task,
          date
        });
        setTimeout(() => {
          setToastNotification(null);
        }, 7000);

        // 5. Instantly notify header navbar bell
        window.dispatchEvent(new Event('remindersUpdated'));
      }
    } catch (error) {
      console.error('Error adding reminder:', error);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api.deleteReminder(id, token);
      if (res.success) {
        fetchReminders();
        window.dispatchEvent(new Event('remindersUpdated'));
      }
    } catch (error) {
      console.error('Error deleting reminder:', error);
    }
  };

  const itemsPerPage = 6;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = reminders.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(reminders.length / itemsPerPage);

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full relative">
      
      {/* Floating Notification Toast */}
      {toastNotification && (
        <div className="fixed top-20 right-6 z-50 p-4 rounded-2xl bg-[#1B4332] text-white shadow-2xl border-2 border-emerald-400 flex items-start gap-3.5 max-w-sm animate-bounce-short transition">
          <div className={`p-2.5 rounded-xl ${toastNotification.isDueToday ? 'bg-amber-500 animate-pulse' : 'bg-emerald-600'} shrink-0 shadow-md`}>
            <Bell className="w-5 h-5 text-white" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className={`text-[11px] font-black uppercase tracking-wider ${toastNotification.isDueToday ? 'text-amber-300' : 'text-emerald-300'}`}>
                {toastNotification.title}
              </span>
              <button 
                onClick={() => setToastNotification(null)} 
                className="text-white/60 hover:text-white text-xs cursor-pointer ml-2 p-1"
                title="Dismiss"
              >
                ✕
              </button>
            </div>
            <p className="text-sm font-extrabold text-white mt-1 leading-snug">
              {cropEmojis[toastNotification.crop?.toLowerCase()] || '🌱'} {toastNotification.crop} — {toastNotification.task}
            </p>
            <div className="flex items-center gap-2 mt-1.5 text-[10px] font-mono text-emerald-200/90">
              <span className="px-2 py-0.5 rounded-md bg-white/10 font-bold">
                {toastNotification.isDueToday ? '⚡ Due Today' : `📅 Date: ${toastNotification.date}`}
              </span>
            </div>
          </div>
        </div>
      )}
      
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-extrabold tracking-tight text-gradient-green flex items-center gap-3">
          <Calendar className="w-8 h-8 text-emerald-600" />
          <span>{t('reminders.title')}</span>
        </h1>
        <p className="text-slate-500 text-sm">{t('reminders.desc')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Form */}
        <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4 self-start">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-3">
            {t('reminders.addTask')}
          </span>
          
          <form onSubmit={handleAdd} className="flex flex-col gap-4 text-xs font-semibold">
            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('reminders.selectCrop')}</label>
              <select
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full input-field"
              >
                {crops.map(c => (
                  <option key={c} value={c}>
                    {cropEmojis[c.toLowerCase()] || '🌱'} {t(`crops.${c.toLowerCase()}`, c)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('reminders.taskName')}</label>
              <input
                type="text"
                required
                value={task}
                onChange={(e) => setTask(e.target.value)}
                placeholder="e.g. Apply Bordeaux mixture paste"
                className="w-full input-field"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">{t('reminders.reminderDate')}</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full input-field"
              />
            </div>

            <button type="submit" className="w-full py-2.5 rounded-xl btn-primary text-slate-100 font-semibold cursor-pointer">
              {t('reminders.setReminder')}
            </button>
          </form>
        </div>

        {/* Right Column: List */}
        <div className="md:col-span-2 glass-panel rounded-3xl p-6 flex flex-col gap-4">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-800 font-bold border-b border-slate-200 pb-3">
            {t('reminders.activeSchedule')}
          </span>

          {loading ? (
            <div className="text-slate-500 text-sm text-center py-6">{t('common.loading')}</div>
          ) : reminders.length === 0 ? (
            <div className="text-slate-500 text-center py-12 flex flex-col items-center justify-center gap-3">
              <Bell className="w-12 h-12 text-emerald-500/20 animate-bounce" />
              <p className="font-semibold text-slate-400">{t('reminders.noReminders')}</p>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {currentItems.map(r => {
                  const isDue = r.date === new Date().toISOString().split('T')[0];
                  return (
                    <div key={r.id} className={`p-4 rounded-2xl border flex justify-between gap-3 text-xs ${
                      isDue ? 'border-amber-300 bg-amber-50/50 text-slate-800' : 'border-slate-200 bg-slate-50/30 text-slate-800'
                    }`}>
                      <div className="flex flex-col gap-1">
                        <span className="font-mono text-[10px] text-emerald-700 uppercase font-semibold">
                          {cropEmojis[r.crop.toLowerCase()] || '🌱'} {t(`crops.${r.crop.toLowerCase()}`, r.crop)} • {r.date}
                        </span>
                        <p className="font-bold text-slate-800">{r.task}</p>
                        
                        {isDue ? (
                          <span className="text-[10px] text-amber-600 font-semibold flex items-center gap-1 mt-1">
                            <Clock className="w-3.5 h-3.5" /> {t('reminders.dueToday')}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-1">
                            <CheckCircle className="w-3.5 h-3.5" /> {t('reminders.scheduled')}
                          </span>
                        )}
                      </div>
                      
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer self-start"
                      >
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-2 border-t border-slate-100 mt-2">
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition cursor-pointer text-xs font-bold"
                  >
                    {t('common.back', 'Previous')}
                  </button>
                  {[...Array(totalPages)].map((_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs transition cursor-pointer ${
                          currentPage === pageNum
                            ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/10'
                            : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition cursor-pointer text-xs font-bold"
                  >
                    {t('common.next', 'Next')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
