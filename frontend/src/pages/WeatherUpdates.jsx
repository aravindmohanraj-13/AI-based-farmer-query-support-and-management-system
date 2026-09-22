import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { weatherService } from '../services/weather';
import { Thermometer, Droplets, CloudRain, Sun, Cloud, AlertTriangle, MapPin, CloudLightning } from 'lucide-react';

export default function WeatherUpdates() {
  const { user } = useAuth();
  const { t } = useI18n();

  const [district, setDistrict] = useState('Kottayam');
  const [forecast, setForecast] = useState([]);
  const [riskAssessment, setRiskAssessment] = useState(null);

  const districts = [
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam',
    'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram',
    'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
  ];

  // Dynamically generate realistic forecast data if not in static seed
  const generateDynamicForecast = (distName) => {
    const staticForecast = weatherService.getForecast(distName);
    
    // If it falls back to Kottayam but the name is not Kottayam, let's create custom deterministic forecast
    const isStatic = ['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur'].includes(distName);
    if (isStatic) return staticForecast;

    const hash = distName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const baseTemp = 24 + (hash % 10); // 24 to 33
    const baseHumid = 60 + (hash % 36); // 60 to 95
    const baseRain = hash % 2 === 0 ? 30 : 5; // rainy or dry district

    const conditions = ['Heavy Rain', 'Light Showers', 'Cloudy Spells', 'Sunny Spells', 'Sunny'];
    
    return Array.from({ length: 5 }).map((_, i) => {
      const tempVar = Math.sin(hash + i) * 2;
      const humidVar = Math.cos(hash + i) * 5;
      const rainVar = Math.max(0, baseRain + (i * 5) - (hash % 8));
      
      let condIndex = Math.abs(hash + i) % conditions.length;
      if (rainVar > 50) condIndex = 0; // Heavy Rain
      else if (rainVar > 20) condIndex = 1; // Light Showers

      return {
        day: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : `Day ${i + 1}`,
        temp: Math.round(baseTemp + tempVar),
        humidity: Math.round(Math.min(100, Math.max(40, baseHumid + humidVar))),
        rainfall: rainVar,
        condition: conditions[condIndex]
      };
    });
  };

  useEffect(() => {
    const generated = generateDynamicForecast(district);
    setForecast(generated);

    // Evaluate pathogen risk warning: if humidity > 80%
    const today = generated[0];
    if (today && today.humidity > 80) {
      setRiskAssessment({
        warning: true,
        risk: t('weather.elevatedHazard', 'Elevated Pathogen Hazard (Fungal / Bud Rot risk)'),
        advice: t('weather.bordeauxAdvice', 'Bordeaux mixture (1%) spraying recommended on coconut leaf bases. Avoid water stagnancy around stem basins.')
      });
    } else {
      setRiskAssessment({
        warning: false,
        risk: t('weather.safeZone', 'Normal Cultivation Safe Zone'),
        advice: t('weather.normalAdvice', 'Atmospheric conditions are stable. Standard irrigation cycle can proceed.')
      });
    }
  }, [district, t]);

  const getWeatherIcon = (cond) => {
    const c = (cond || '').toLowerCase();
    if (c.includes('heavy') || c.includes('lightning') || c.includes('downpour')) return <CloudLightning className="w-8 h-8 text-cyan-400" />;
    if (c.includes('rain') || c.includes('shower') || c.includes('drizzl')) return <CloudRain className="w-8 h-8 text-teal-400" />;
    if (c.includes('cloud') || c.includes('mist') || c.includes('fog') || c.includes('humid')) return <Cloud className="w-8 h-8 text-slate-400" />;
    if (c.includes('sun') || c.includes('clear') || c.includes('sunny')) return <Sun className="w-8 h-8 text-amber-400" />;
    return <Sun className="w-8 h-8 text-amber-400" />;
  };

  const getTranslatedDistrictName = (districtName) => {
    const key = districtName.toLowerCase();
    return t(`districts.${key}`) || districtName;
  };

  const getTranslatedDay = (dayStr) => {
    if (dayStr === 'Today') return t('weather.today', 'Today');
    if (dayStr === 'Tomorrow') return t('weather.tomorrow', 'Tomorrow');
    return dayStr.replace('Day', t('weather.day', 'Day').replace('{n}', '')).trim();
  };

  const getTranslatedCondition = (cond) => {
    if (!cond) return '';
    const c = cond.toLowerCase();
    if (c.includes('heavy')) return t('weather.heavyRain', 'Heavy Rain / Monsoon');
    if (c.includes('light shower')) return t('weather.lightShowers', 'Light Showers');
    if (c.includes('cloudy')) return t('weather.cloudy', 'Cloudy Spells');
    if (c.includes('sunny')) return t('weather.sunny', 'Sunny Spells');
    return cond;
  };

  return (
    <div className="flex flex-col w-full max-w-6xl mx-auto animate-in fade-in duration-500">
      
      {/* Title & Header Area */}
      <div className="flex flex-col gap-2 pb-6">
        <h1 className="text-[36px] font-bold text-gray-900 tracking-tight flex items-center gap-3">
          <CloudRain className="w-8 h-8 text-green-600" />
          <span>{t('weather.title')}</span>
        </h1>
        <p className="text-gray-500 text-sm">
          {t('weather.subtitle')}
        </p>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col gap-8">
        
        {/* Filter Section */}
        <div className="bg-white rounded-[20px] p-6 border border-gray-200 shadow-sm flex flex-col gap-3">
          <label className="text-[11px] uppercase font-bold tracking-widest text-gray-500 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-green-600" /> 
            {t('weather.filterDistrict')}
          </label>
          <div className="relative max-w-sm w-full">
            <select
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full p-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 text-sm font-semibold focus:outline-none focus:border-green-600 focus:ring-2 focus:ring-green-600/10 appearance-none cursor-pointer transition-all"
            >
              {districts.map(d => (
                <option key={d} value={d}>{getTranslatedDistrictName(d)}</option>
              ))}
            </select>
            <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </div>
          </div>
        </div>

        {/* Forecast & Warning Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: 5-Day Forecast (70%) */}
          <div className="xl:col-span-8 bg-white rounded-[20px] p-6 border border-gray-200 shadow-sm flex flex-col h-full">
            <div className="flex items-center gap-2 pb-5 border-b border-gray-100 mb-5">
              <Cloud className="w-5 h-5 text-gray-400" />
              <h2 className="text-[15px] font-bold text-gray-900 uppercase tracking-widest">
                {t('weather.microClimateForecast')}
              </h2>
            </div>

            {/* Cards Container */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {forecast.map((f, i) => (
                <div
                  key={i}
                  className="bg-gray-50 border border-gray-100 rounded-2xl p-4 flex flex-col items-center text-center justify-between h-full min-h-[220px]"
                >
                  <span className="font-bold text-gray-500 text-[11px] uppercase tracking-wider mb-2">
                    {getTranslatedDay(f.day)}
                  </span>
                  
                  <div className="my-2">
                    {getWeatherIcon(f.condition)}
                  </div>
                  
                  <div className="flex flex-col items-center mt-1 mb-3">
                    <span className="font-bold text-gray-900 text-xl font-mono">{f.temp}°C</span>
                    <span className="text-[11px] text-gray-500 mt-1 font-medium leading-snug break-words line-clamp-2 px-1 min-h-[32px] flex items-center justify-center">
                      {getTranslatedCondition(f.condition)}
                    </span>
                  </div>
                  
                  <div className="w-full pt-3 border-t border-gray-200 flex flex-col gap-1.5 mt-auto text-[10px] font-bold text-gray-500 font-mono">
                    <div className="flex items-center justify-between">
                      <span>Hum</span> 
                      <span className="text-green-600">{f.humidity}%</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Rain</span> 
                      <span className="text-blue-500">{f.rainfall}mm</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Pathogen Risk (30%) */}
          <div className="xl:col-span-4 bg-white rounded-[20px] p-6 border shadow-sm flex flex-col h-full min-h-[300px] transition-colors duration-300" 
               style={{ borderColor: riskAssessment?.warning ? '#FCD34D' : '#E5E7EB' }}>
            <div className={`flex items-center gap-2 pb-5 border-b mb-5 ${riskAssessment?.warning ? 'border-amber-100' : 'border-gray-100'}`}>
              <AlertTriangle className={`w-5 h-5 ${riskAssessment?.warning ? 'text-amber-500' : 'text-green-600'}`} />
              <h2 className={`text-[15px] font-bold uppercase tracking-widest ${riskAssessment?.warning ? 'text-amber-600' : 'text-green-700'}`}>
                {t('weather.pathogenWarningRisk')}
              </h2>
            </div>

            <div className="flex flex-col gap-6 flex-1">
              <div className="flex flex-col gap-2">
                <span className="text-[11px] uppercase font-bold tracking-widest text-gray-400">
                  {t('weather.identifiedHazardIndex')}
                </span>
                <span className={`text-sm font-bold ${riskAssessment?.warning ? 'text-amber-600' : 'text-green-600'}`}>
                  {riskAssessment?.risk}
                </span>
              </div>

              <div className="flex flex-col gap-2 border-t border-gray-100 pt-5">
                <span className="text-[11px] uppercase font-bold tracking-widest text-gray-400">
                  {t('weather.agronomistAdvice')}
                </span>
                <p className="text-sm text-gray-700 font-medium leading-relaxed">
                  {riskAssessment?.advice}
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Information Card */}
        <div className="bg-green-50 rounded-[20px] p-5 border border-green-100 flex items-center gap-3 mt-4">
          <div className="p-2 bg-green-100 rounded-full shrink-0">
            <Sun className="w-5 h-5 text-green-700" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-green-900">{t('weather.liveTracking')}</h4>
            <p className="text-xs text-green-700 mt-0.5">{t('weather.liveTrackingDesc')}</p>
          </div>
        </div>

      </div>
    </div>
  );
}
