import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { Smartphone, Send } from 'lucide-react';
import Translate from '../components/Translate';

export default function SmsSimulator() {
  const { t } = useI18n();
  const [messages, setMessages] = useState([
    { sender: 'system', text: 'Welcome to AgriSaarthi SMS Gateway. Type shortcodes e.g. DISEASE COCONUT KOTTAYAM to receive text alerts.', time: 'System' }
  ]);
  const [inputText, setInputText] = useState('');

  const parseSmsCommand = (text) => {
    const clean = text.trim().toUpperCase();
    const parts = clean.split(/\s+/);
    const command = parts[0] || '';
    
    if (command === 'DISEASE') {
      const crop = parts[1] || 'COCONUT';
      const district = parts[2] || 'KOTTAYAM';
      
      const kbList = JSON.parse(localStorage.getItem('agri_knowledgebase') || '[]');
      const match = kbList.find(kb => kb.crop.toUpperCase() === crop && kb.category.toUpperCase() === 'CROP DISEASE');
      
      if (match) {
        return `[AGRISAARTHI ADVISORY]\nCrop: ${match.crop}\nProblem: ${match.problem}\nRx: ${match.solution}\nPrev: ${match.prevention}`;
      } else {
        return `[AGRISAARTHI ADVISORY]\nNo exact disease records for ${crop}. Keep basin dry, clear weeds, apply organic manure. Call local Krishi Bhavan.`;
      }
    }
    
    if (command === 'PRICE') {
      const crop = parts[1] || 'COCONUT';
      const district = parts[2] || 'KOTTAYAM';
      
      const prices = JSON.parse(localStorage.getItem('agri_market_prices') || '[]');
      const match = prices.find(p => p.crop.toUpperCase() === crop && p.district.toUpperCase() === district);
      
      if (match) {
        return `[AGRISAARTHI MARKET]\nCrop: ${match.crop}\nDistrict: ${match.district}\nRate: ₹${match.price}/kg\nReported: ${match.date}`;
      } else {
        return `[AGRISAARTHI MARKET]\nPrice details unavailable for ${crop} in ${district}. Standard rate estimate: ₹40-50/kg.`;
      }
    }
    
    if (command === 'WEATHER') {
      const district = parts[1] || 'KOTTAYAM';
      
      const forecasts = {
        KOTTAYAM: "Temp 27C, Humidity 88%, Heavy Rain/Monsoon.",
        PALAKKAD: "Temp 33C, Humidity 62%, Warm & Dry.",
        WAYANAD: "Temp 23C, Humidity 92%, Monsoon Mist."
      };
      
      const report = forecasts[district] || "Temp 28C, Humidity 80%, Passing Clouds.";
      return `[AGRISAARTHI WEATHER]\nDistrict: ${district}\nForecast: ${report}\nStay safe during field spraying!`;
    }

    return `[AGRISAARTHI SYSTEM]\nInvalid shortcode format. Guidelines:\n- DISEASE <CROP> <DISTRICT>\n- PRICE <CROP> <DISTRICT>\n- WEATHER <DISTRICT>`;
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    const userMsg = {
      sender: 'user',
      text: inputText,
      time: timeStr
    };

    const replyText = parseSmsCommand(inputText);
    const replyMsg = {
      sender: 'ai',
      text: replyText,
      time: timeStr
    };

    setMessages(prev => [...prev, userMsg, replyMsg]);
    setInputText('');
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
      
      {/* Title */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-extrabold tracking-tight text-gradient-green flex items-center gap-3">
          <Smartphone className="w-8 h-8 text-emerald-400" />
          <span>{t('sms.title')}</span>
        </h1>
        <p className="text-slate-400 text-sm">{t('sms.desc')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Guidelines */}
        <div className="md:col-span-4 glass-panel rounded-3xl p-6 flex flex-col gap-4 text-xs">
          <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-emerald-950/20 pb-3">
            {t('sms.instructions')}
          </span>
          <div className="flex flex-col gap-3 text-slate-400 leading-relaxed font-semibold">
            <p>{t('sms.ex1')}</p>
            <p>{t('sms.ex2')}</p>
            <p>{t('sms.ex3')}</p>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/10 font-mono text-[10px] text-emerald-400">
            <span>Example:</span>
            <div className="mt-1 font-bold">DISEASE BANANA KOTTAYAM</div>
          </div>
        </div>

        {/* Right Column: SMS Interface */}
        <div className="md:col-span-8 glass-panel rounded-3xl p-6 flex flex-col gap-4 relative overflow-hidden border border-emerald-950/20 max-w-lg mx-auto w-full">
          
          <div className="flex items-center gap-2 border-b border-emerald-950/20 pb-3 bg-slate-950/40 p-3 rounded-2xl">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[10px] font-mono font-bold text-slate-300">
              <Translate>Gateway Status: Online (555-873-427)</Translate>
            </span>
          </div>

          {/* Messages window */}
          <div className="flex flex-col gap-3 h-[280px] overflow-y-auto px-1 py-2 font-mono text-xs">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex flex-col gap-0.5 max-w-[85%] ${
                m.sender === 'user' ? 'self-end items-end' : 'self-start items-start'
              }`}>
                <span className="text-[9px] text-slate-500">{m.time}</span>
                <div className={`p-3 rounded-2xl leading-relaxed whitespace-pre-line ${
                  m.sender === 'user'
                    ? 'bg-emerald-950/60 border border-emerald-400/40 text-emerald-300'
                    : m.sender === 'system'
                    ? 'bg-slate-900 border border-slate-800 text-slate-400'
                    : 'bg-slate-950 border border-emerald-500/10 text-slate-200'
                }`}>
                  <Translate>{m.text}</Translate>
                </div>
              </div>
            ))}
          </div>

          {/* SMS input form */}
          <form onSubmit={handleSend} className="flex gap-2 border-t border-emerald-950/20 pt-3">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={t('sms.placeholder')}
              className="flex-1 px-4 py-2.5 rounded-xl input-field text-xs text-slate-200 font-mono"
            />
            <button type="submit" className="p-3.5 rounded-xl btn-primary text-slate-100 cursor-pointer">
              <Send className="w-4 h-4" />
            </button>
          </form>

        </div>

      </div>

    </div>
  );
}
