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
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    const todayStr = new Date().toISOString().split('T')[0];
    list.forEach(r => {
      if (r.date === todayStr && !r.triggered) {
        new Notification(`AgriSaarthi: Task Due Today!`, {
          body: `${r.crop} - ${r.task}`,
          icon: '/favicon.svg'
        });
        
        api.triggerReminder(r.id, token).then(() => {
          fetchReminders();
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
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
      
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
