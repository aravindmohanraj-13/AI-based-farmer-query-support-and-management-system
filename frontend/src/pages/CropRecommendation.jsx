import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { 
  Leaf, Sparkles, Thermometer, Droplets, CloudRain, 
  Settings, Info, AlertTriangle, ShieldCheck, CheckCircle2,
  MapPin, ChevronDown, Activity, ArrowRight, Sun, TrendingUp
} from 'lucide-react';

export default function CropRecommendation() {
  const { user } = useAuth();
  const { t } = useI18n();

  // Slider inputs
  const [crop, setCrop] = useState('Coconut');
  const [temperature, setTemperature] = useState(28);
  const [humidity, setHumidity] = useState(80);
  const [rainfall, setRainfall] = useState(150);
  const [soilPh, setSoilPh] = useState(6.5);
  
  // Results
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const cropsList = [
    'Coconut', 'Paddy', 'Rubber', 'Banana', 'Pepper', 'Cardamom', 'Coffee', 'Tea',
    'Ginger', 'Turmeric', 'Arecanut', 'Cashew', 'Cocoa', 'Tapioca', 'Jackfruit',
    'Mango', 'Pineapple', 'Nutmeg', 'Vanilla', 'Onion', 'Tomato', 'Brinjal'
  ];

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const response = await api.predictML({
        crop,
        district: user?.district || 'Kottayam',
        temperature,
        humidity,
        rainfall,
        soil_ph: soilPh
      });

      if (response.success) {
        setResult(response);
      } else {
        alert('Analysis failed. Using local recommendation models.');
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto text-gray-900 animate-in fade-in duration-500">
      {/* Header */}
      <div className="border-b border-gray-200 pb-5">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 flex items-center gap-3">
          <div className="bg-green-50 p-2 rounded-xl border border-green-100">
            <Leaf className="w-7 h-7 text-green-600" />
          </div>
          Crop Suitability & Yield Recommendation
        </h1>
        <p className="text-sm text-gray-500 mt-2 max-w-2xl">
          Adjust environmental parameters to analyze soil suitability, fertilizer schedules, and yield estimations for target crops.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Sliders Input Panel */}
        <div className="lg:col-span-1 bg-white border border-gray-200 p-6 rounded-[20px] flex flex-col gap-6 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-green-500"></div>
          <h3 className="text-base font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
            <Settings className="w-5 h-5 text-gray-400" />
            Soil & Weather Inputs
          </h3>

          <form onSubmit={handleAnalyze} className="flex flex-col gap-6">
            {/* Target Crop Select */}
            <div className="flex flex-col gap-2 relative">
              <label className="text-[11px] uppercase font-bold tracking-wider text-gray-500">Target Crop</label>
              <div className="relative">
                <select
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  className="w-full h-12 px-4 bg-white border border-gray-300 rounded-2xl text-sm font-semibold text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  {cropsList.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Temperature Slider */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center text-sm">
                <span className="flex items-center gap-1.5 text-gray-600 font-semibold">
                  <Thermometer className="w-4 h-4 text-orange-500" />
                  Temperature
                </span>
                <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-lg font-mono font-bold text-xs border border-green-100">{temperature}°C</span>
              </div>
              <input
                type="range"
                min="15"
                max="40"
                step="1"
                value={temperature}
                onChange={(e) => setTemperature(Number(e.target.value))}
                className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Humidity Slider */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center text-sm">
                <span className="flex items-center gap-1.5 text-gray-600 font-semibold">
                  <Droplets className="w-4 h-4 text-blue-500" />
                  Relative Humidity
                </span>
                <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-lg font-mono font-bold text-xs border border-green-100">{humidity}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="100"
                step="1"
                value={humidity}
                onChange={(e) => setHumidity(Number(e.target.value))}
                className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Rainfall Slider */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center text-sm">
                <span className="flex items-center gap-1.5 text-gray-600 font-semibold">
                  <CloudRain className="w-4 h-4 text-indigo-500" />
                  Monthly Rainfall
                </span>
                <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-lg font-mono font-bold text-xs border border-green-100">{rainfall} mm</span>
              </div>
              <input
                type="range"
                min="50"
                max="350"
                step="5"
                value={rainfall}
                onChange={(e) => setRainfall(Number(e.target.value))}
                className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Soil pH Slider */}
            <div className="flex flex-col gap-3">
              <div className="flex justify-between items-center text-sm">
                <span className="flex items-center gap-1.5 text-gray-600 font-semibold">
                  <Settings className="w-4 h-4 text-emerald-500" />
                  Soil pH Level
                </span>
                <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-lg font-mono font-bold text-xs border border-green-100">{soilPh} pH</span>
              </div>
              <input
                type="range"
                min="4.5"
                max="8.5"
                step="0.1"
                value={soilPh}
                onChange={(e) => setSoilPh(Number(e.target.value))}
                className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
              />
            </div>

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 mt-4 rounded-xl bg-green-600 text-white hover:bg-green-700 hover:-translate-y-0.5 transition-all flex items-center justify-center font-bold text-sm shadow-sm cursor-pointer disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  <span>Analyzing...</span>
                </div>
              ) : (
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  Analyze Soil & Weather
                </span>
              )}
            </button>
          </form>
        </div>

        {/* Results / Outputs panel */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          {loading ? (
             <div className="bg-white rounded-[20px] border border-gray-200 p-8 flex flex-col gap-8 shadow-sm">
               <div className="flex gap-6">
                 <div className="w-1/2 h-32 bg-gray-100 rounded-2xl animate-pulse"></div>
                 <div className="w-1/2 h-32 bg-gray-100 rounded-2xl animate-pulse"></div>
               </div>
               <div className="w-full h-40 bg-gray-100 rounded-2xl animate-pulse"></div>
               <div className="w-full h-40 bg-gray-100 rounded-2xl animate-pulse"></div>
             </div>
          ) : result ? (
            <div className="flex flex-col gap-6 animate-in slide-in-from-bottom-4 duration-500">
              
              {/* Highlight yield estimation cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white border border-gray-200 rounded-[20px] flex flex-col p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-24 h-24 bg-green-50 rounded-bl-full -z-0"></div>
                  <div className="relative z-10 flex flex-col h-full">
                    <span className="text-[11px] uppercase font-bold tracking-widest text-gray-500 flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-green-600" /> Estimated Yield Prediction</span>
                    <h3 className="text-3xl font-extrabold text-gray-900 mt-4 font-mono">{result.yieldPrediction}</h3>
                    <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                      Based on AI models trained on regional crop yields under {temperature}°C and {rainfall}mm rainfall.
                    </p>
                    
                    {/* Dummy Chart Bar */}
                    <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col gap-2">
                      <div className="flex justify-between text-[10px] font-bold text-gray-400">
                        <span>Expected</span>
                        <span className="text-green-600">Optimal (85%)</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-green-500 h-2 rounded-full" style={{ width: '85%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-gray-200 rounded-[20px] flex flex-col p-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                  <div className="absolute right-0 top-0 w-24 h-24 bg-blue-50 rounded-bl-full -z-0"></div>
                  <div className="relative z-10 flex flex-col h-full">
                    <span className="text-[11px] uppercase font-bold tracking-widest text-gray-500 flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-blue-600" /> Market price index</span>
                    <h3 className="text-3xl font-extrabold text-gray-900 mt-4 font-mono">{result.pricePrediction || result.marketPrice}</h3>
                    <p className="text-sm text-gray-500 mt-2 leading-relaxed">
                      Current price estimation at wholesale yards in the {user?.district || 'Kottayam'} trade registry.
                    </p>
                    
                    <div className="mt-4 pt-4 border-t border-gray-100 flex flex-col gap-2">
                      <div className="flex justify-between text-[10px] font-bold text-gray-400">
                        <span>Price Trend</span>
                        <span className="text-blue-600">+12% this month</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden flex">
                        <div className="bg-gray-300 h-2" style={{ width: '40%' }}></div>
                        <div className="bg-blue-500 h-2 rounded-r-full" style={{ width: '12%' }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Disease risk warnings */}
              <div className="bg-white border border-gray-200 rounded-[20px] p-6 flex flex-col gap-4 shadow-sm">
                <h4 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-gray-400" />
                  Agronomic Hazard Assessment
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className="flex items-start gap-3 bg-red-50 p-4 rounded-xl border border-red-100">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-sm font-bold text-red-900 block">Pathogen Risk Assessment</span>
                      <p className="text-sm text-red-700 mt-1 leading-relaxed">
                        Estimated risk at: <strong>{result.diseaseRisk || 'Moderate'}</strong> ({result.diseaseName || 'Fungal/Foliar Outbreak'}).
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-green-50 p-4 rounded-xl border border-green-100">
                    <ShieldCheck className="w-5 h-5 text-green-700 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-sm font-bold text-green-900 block">Suggested Spray Protocol</span>
                      <p className="text-sm text-green-800 mt-1 leading-relaxed">
                        {result.suggestedSpray || 'Use standard copper-based fungicide before monsoon.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Soil correction and Fertilizer Schedule */}
              <div className="bg-white border border-gray-200 rounded-[20px] p-6 flex flex-col gap-4 shadow-sm">
                <h4 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-3 flex items-center gap-2">
                  <Leaf className="w-5 h-5 text-gray-400" />
                  Soil Chemistry & Nutrition Strategy
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div className="p-5 rounded-xl bg-gray-50 border border-gray-200 hover:border-green-300 transition-colors">
                    <span className="text-[11px] uppercase font-bold tracking-wider text-gray-500">Soil pH Reaction</span>
                    <h5 className="text-base font-bold text-gray-900 mt-2">{result.soilStatus || (soilPh < 6.0 ? 'Acidic' : soilPh > 7.5 ? 'Alkaline' : 'Optimal')}</h5>
                    <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                      {result.soilAction || 'Soil is in healthy range. Balance NPK content periodically.'}
                    </p>
                    
                    <div className="mt-4 pt-3 border-t border-gray-200 flex flex-col gap-1.5">
                      <div className="flex justify-between text-[10px] font-bold text-gray-400">
                        <span>pH {soilPh}</span>
                        <span className="text-green-600">Optimal: 6.0 - 7.0</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                        <div className={`h-1.5 rounded-full ${soilPh >= 6.0 && soilPh <= 7.0 ? 'bg-green-500' : 'bg-orange-500'}`} style={{ width: `${Math.min(100, (soilPh / 14) * 100)}%` }}></div>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 rounded-xl bg-gray-50 border border-gray-200 hover:border-green-300 transition-colors">
                    <span className="text-[11px] uppercase font-bold tracking-wider text-gray-500">NPK Fertilizer Schedule</span>
                    <h5 className="text-base font-bold text-gray-900 mt-2">Nutrition Protocol</h5>
                    <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                      {result.fertilizerSchedule || 'Apply standard organic compost and trace elements in splits twice annually.'}
                    </p>
                  </div>
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-white border border-gray-200 shadow-sm rounded-[20px] p-12 lg:p-20 flex flex-col items-center justify-center text-center h-full min-h-[500px]">
              <div className="bg-green-50 w-24 h-24 rounded-full flex items-center justify-center mb-6">
                <Sun className="w-12 h-12 text-green-600" />
              </div>
              <h3 className="text-2xl font-extrabold text-gray-900 mb-3">Ready to Analyze</h3>
              <p className="text-base text-gray-500 max-w-md mx-auto mb-8 leading-relaxed">
                Select your crop and adjust environmental parameters on the left to generate AI-powered recommendations, yield forecasts, and soil analysis.
              </p>
              <button 
                onClick={handleAnalyze}
                className="px-8 py-3 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                Run AI Analysis
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
