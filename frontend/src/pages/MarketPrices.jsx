import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { TrendingUp, Table, Filter, Search, Calendar, RefreshCw, BarChart2 } from 'lucide-react';

export default function MarketPrices() {
  const { user } = useAuth();
  const { t } = useI18n();

  // Basic filters
  const [crop, setCrop] = useState('Coconut');
  const [district, setDistrict] = useState('Kottayam');

  // Loaded data
  const [pricesData, setPricesData] = useState([]);
  const [allFiltered, setAllFiltered] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tooltip hover state
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const [selectedDateIndex, setSelectedDateIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('graph'); // 'graph' or 'list'

  const crops = [
    'Coconut', 'Paddy', 'Rubber', 'Banana', 'Pepper', 'Cardamom', 'Coffee', 'Tea',
    'Ginger', 'Turmeric', 'Arecanut', 'Cashew', 'Cocoa', 'Tapioca', 'Jackfruit',
    'Mango', 'Pineapple', 'Nutmeg', 'Vanilla', 'Onion', 'Tomato', 'Brinjal',
    'Okra', 'Chilli', 'Cabbage', 'Cauliflower', 'Cucumber', 'Bitter Gourd',
    'Ash Gourd', 'Pumpkin', 'Green Gram', 'Black Gram', 'Cowpea', 'Groundnut',
    'Sesame', 'Sugarcane'
  ];

  const districts = [
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 'Kottayam',
    'Idukki', 'Ernakulam', 'Thrissur', 'Palakkad', 'Malappuram',
    'Kozhikode', 'Wayanad', 'Kannur', 'Kasaragod'
  ];

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getMarketPrices(crop, district);
      if (res.success) {
        // Chronological sort for the chart path calculation
        const sortedChrono = [...res.data].sort((a, b) => new Date(a.date) - new Date(b.date));
        setPricesData(sortedChrono);
        setSelectedDateIndex(prev => {
          if (prev >= sortedChrono.length) {
            return sortedChrono.length - 1;
          }
          return prev >= 0 ? prev : 0;
        });

        // Reverse sort (newest first) for the table view
        const sortedNewest = [...res.data].sort((a, b) => new Date(b.date) - new Date(a.date));
        setAllFiltered(sortedNewest);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadCustomData = async (targetCrop, targetDistrict) => {
    setLoading(true);
    try {
      const res = await api.getMarketPrices(targetCrop, targetDistrict);
      if (res.success) {
        const sortedChrono = [...res.data].sort((a, b) => new Date(a.date) - new Date(b.date));
        setPricesData(sortedChrono);
        setSelectedDateIndex(sortedChrono.length - 1);

        const sortedNewest = [...res.data].sort((a, b) => new Date(b.date) - new Date(a.date));
        setAllFiltered(sortedNewest);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleResetFilters = () => {
    setCrop('Coconut');
    setDistrict('Kottayam');
    loadCustomData('Coconut', 'Kottayam');
  };

  // SVG Chart Layout Helpers
  const chartWidth = 500;
  const chartHeight = 220;
  const padding = 45;

  const buildChartPath = () => {
    if (pricesData.length < 2) return '';
    const prices = pricesData.map(d => d.price);
    const minP = Math.min(...prices) * 0.95;
    const maxP = Math.max(...prices) * 1.05;
    const priceDiff = maxP - minP || 1;

    const points = pricesData.map((d, idx) => {
      const x = padding + (idx * (chartWidth - padding * 2)) / (pricesData.length - 1);
      const y = chartHeight - padding - ((d.price - minP) / priceDiff) * (chartHeight - padding * 2);
      return `${x},${y}`;
    });

    return points.join(' ');
  };

  const getPointsList = () => {
    if (pricesData.length === 0) return [];
    if (pricesData.length === 1) {
      return [{ x: chartWidth / 2, y: chartHeight / 2, price: pricesData[0].price, date: pricesData[0].date, index: 0 }];
    }
    const prices = pricesData.map(d => d.price);
    const minP = Math.min(...prices) * 0.95;
    const maxP = Math.max(...prices) * 1.05;
    const priceDiff = maxP - minP || 1;

    return pricesData.map((d, idx) => {
      const x = padding + (idx * (chartWidth - padding * 2)) / (pricesData.length - 1);
      const y = chartHeight - padding - ((d.price - minP) / priceDiff) * (chartHeight - padding * 2);
      return { x, y, price: d.price, date: d.date, index: idx };
    });
  };

  const points = getPointsList();
  const path = buildChartPath();

  // Metrics Calculations (on current chart data)
  const getStats = () => {
    if (pricesData.length === 0) return { latest: 0, highest: 0, lowest: 0, average: 0, trend: 0 };
    const prices = pricesData.map(d => d.price);
    const highest = Math.max(...prices);
    const lowest = Math.min(...prices);
    const average = Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length);
    
    // Latest price corresponds to the selected date index
    const activeItem = pricesData[selectedDateIndex] || pricesData[pricesData.length - 1];
    const latest = activeItem ? activeItem.price : prices[prices.length - 1];
    
    const oldest = prices[0];
    const trend = oldest > 0 ? Math.round(((latest - oldest) / oldest) * 100) : 0;

    return { latest, highest, lowest, average, trend };
  };

  const stats = getStats();

  const getTranslatedCropName = (cropName) => {
    const key = cropName.toLowerCase();
    return t(`crops.${key}`) || cropName;
  };

  const getTranslatedDistrictName = (districtName) => {
    const key = districtName.toLowerCase();
    return t(`districts.${key}`) || districtName;
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full relative">
      
      {/* Page Header */}
      <div className="flex flex-col gap-1.5 border-b border-emerald-950/10 pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-gradient-green flex items-center gap-3">
          <TrendingUp className="w-8 h-8 text-green-600" />
          <span>{t('prices.title')}</span>
        </h1>
        <p className="text-slate-500 text-sm">{t('prices.desc')}</p>
      </div>

      {/* Sub-Navigation Switch Tabs */}
      <div className="flex bg-slate-100 p-1.5 rounded-2xl max-w-md shadow-sm border border-slate-200/60 self-start">
        <button
          type="button"
          onClick={() => setActiveTab('graph')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            activeTab === 'graph'
              ? 'bg-green-600 text-white shadow-md'
              : 'text-slate-500 hover:text-green-600'
          }`}
        >
          <BarChart2 className="w-4 h-4" />
          <span>{t('prices.graphTab')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('list')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition duration-200 cursor-pointer ${
            activeTab === 'list'
              ? 'bg-green-600 text-white shadow-md'
              : 'text-slate-500 hover:text-green-600'
          }`}
        >
          <Table className="w-4 h-4" />
          <span>{t('prices.listTab')}</span>
        </button>
      </div>

      {/* Grid: Left Filters, Right Metrics & Chart/Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Filter Sidebar (span 4) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-6 flex flex-col gap-4 text-xs font-semibold shadow-md">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="text-xs uppercase font-bold tracking-wider text-slate-700 flex items-center gap-1.5">
                <Filter className="w-4 h-4 text-green-600" /> {t('prices.filterCriteria')}
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-slate-500 hover:text-green-600 transition flex items-center gap-1 cursor-pointer text-xs font-bold"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{t('prices.reset')}</span>
              </button>
            </div>

            {/* Direct Crop select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">{t('prices.selectCrop')}</label>
              <select
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-green-600 focus:bg-white transition-all shadow-sm"
              >
                {crops.map(c => (
                  <option key={c} value={c}>{getTranslatedCropName(c)}</option>
                ))}
              </select>
            </div>

            {/* Direct District select */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">{t('prices.selectDistrict')}</label>
              <select
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold focus:outline-none focus:border-green-600 focus:bg-white transition-all shadow-sm"
              >
                {districts.map(d => (
                  <option key={d} value={d}>{getTranslatedDistrictName(d)}</option>
                ))}
              </select>
            </div>

            {/* Search Button */}
            <button
              type="button"
              onClick={loadData}
              className="w-full mt-2 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs shadow-md transition cursor-pointer hover:shadow-lg active:scale-98"
            >
              {t('prices.search')}
            </button>

          </div>
        </div>

        {/* Right Column: Content (span 8) */}
        <div className="lg:col-span-8 flex flex-col gap-6 w-full">
          
          {activeTab === 'graph' && (
            <>
              {/* Quick Metrics display */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white border border-slate-200/80 p-3.5 rounded-2xl flex flex-col shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">{t('prices.latestPrice')}</span>
                  <span className="text-lg font-black text-slate-800 font-mono mt-1">₹{stats.latest}/kg</span>
                </div>
                
                <div className="bg-white border border-slate-200/80 p-3.5 rounded-2xl flex flex-col shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">{t('prices.highestPrice')}</span>
                  <span className="text-lg font-black text-emerald-700 font-mono mt-1">₹{stats.highest}/kg</span>
                </div>

                <div className="bg-white border border-slate-200/80 p-3.5 rounded-2xl flex flex-col shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">{t('prices.lowestPrice')}</span>
                  <span className="text-lg font-black text-red-600 font-mono mt-1">₹{stats.lowest}/kg</span>
                </div>

                <div className="bg-white border border-slate-200/80 p-3.5 rounded-2xl flex flex-col shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">{t('prices.averageRate')}</span>
                  <span className="text-lg font-black text-blue-700 font-mono mt-1">₹{stats.average}/kg</span>
                </div>

                <div className="bg-white border border-slate-200/80 p-3.5 rounded-2xl flex flex-col col-span-2 sm:col-span-1 shadow-sm">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">{t('prices.fiveMonthTrend')}</span>
                  <span className={`text-lg font-black font-mono mt-1 ${
                    stats.trend > 0 ? 'text-emerald-700' : stats.trend < 0 ? 'text-red-600' : 'text-slate-500'
                  }`}>
                    {stats.trend > 0 ? `+${stats.trend}% 📈` : stats.trend < 0 ? `${stats.trend}% 📉` : `0% ─`}
                  </span>
                </div>
              </div>

              {/* SVG pricing trends graph */}
              <div className="bg-white border border-slate-200/80 rounded-3xl p-6 flex flex-col gap-4 relative shadow-md">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-xs uppercase font-bold tracking-wider text-slate-800 flex items-center gap-1.5">
                    <BarChart2 className="w-4 h-4 text-green-600" /> {t('prices.trendChart')} — {getTranslatedCropName(crop)} ({getTranslatedDistrictName(district)})
                  </span>
                </div>

                 {loading ? (
                  <div className="text-center py-20 text-slate-400 text-sm">{t('common.loading')}</div>
                ) : pricesData.length === 0 ? (
                  <div className="text-center py-20 text-slate-500 text-xs">
                    {t('prices.noPrices')}
                  </div>
                ) : (
                  <div className="w-full h-auto flex flex-col gap-4 items-center relative">
                    
                    {/* Reference Date Selector Row */}
                    <div className="w-full flex items-center justify-between bg-slate-50 p-2.5 rounded-2xl border border-slate-200 text-xs text-slate-700 font-sans shadow-inner">
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedDateIndex > 0) {
                            setSelectedDateIndex(selectedDateIndex - 1);
                          }
                        }}
                        disabled={selectedDateIndex === 0}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                      >
                        &larr; {t('prices.prevDate')}
                      </button>

                      <div className="flex flex-col items-center gap-0.5">
                        <span className="text-[9px] uppercase tracking-wider font-mono text-slate-400">{t('prices.dateField', 'Selected Date Index')}</span>
                        <span className="text-emerald-700 font-extrabold text-xs font-mono">
                          {pricesData[selectedDateIndex]?.date || 'None'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (selectedDateIndex < pricesData.length - 1) {
                            setSelectedDateIndex(selectedDateIndex + 1);
                          }
                        }}
                        disabled={selectedDateIndex === pricesData.length - 1}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold transition disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer shadow-sm"
                      >
                        {t('prices.nextDate')} &rarr;
                      </button>
                    </div>
                    
                    {/* SVG viewbox */}
                    <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto overflow-visible select-none">
                      
                      <defs>
                        <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
                          <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Grid Lines */}
                      <line x1={padding} y1={padding} x2={chartWidth - padding} y2={padding} stroke="var(--border-color)" strokeDasharray="3" opacity="0.3" />
                      <line x1={padding} y1={chartHeight / 2} x2={chartWidth - padding} y2={chartHeight / 2} stroke="var(--border-color)" strokeDasharray="3" opacity="0.3" />
                      <line x1={padding} y1={chartHeight - padding} x2={chartWidth - padding} y2={chartHeight - padding} stroke="var(--border-color)" />

                      {/* Shaded Area Under Line */}
                      {path && (
                        <path
                          d={`M ${padding},${chartHeight - padding} L ${path} L ${points[points.length - 1].x},${chartHeight - padding} Z`}
                          fill="url(#chartGlow)"
                          opacity="0.25"
                        />
                      )}
                      {/* Line Path */}
                      {path && (
                        <polyline
                          fill="none"
                          stroke="var(--primary-green)"
                          strokeWidth="4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={path}
                          className="drop-shadow-[0_2px_8px_rgba(22,199,132,0.3)]"
                        />
                      )}

                      {/* Node Circles & Labels */}
                      {points.map((p, idx) => {
                        const isSelected = p.index === selectedDateIndex;
                        return (
                          <g key={idx}>
                            <circle
                              cx={p.x}
                              cy={p.y}
                              r={isSelected ? "9" : "6"}
                              fill={isSelected ? "#ff9800" : "var(--primary-green)"}
                              stroke={isSelected ? "#fff" : "var(--primary-hover)"}
                              strokeWidth="2.5"
                              onMouseEnter={() => setHoveredPoint(p)}
                              onMouseLeave={() => setHoveredPoint(null)}
                              onClick={() => setSelectedDateIndex(p.index)}
                              className="cursor-pointer transition-all duration-200 hover:scale-150"
                            />
                            <text 
                              x={p.x} 
                              y={p.y - (isSelected ? 16 : 14)} 
                              fill={isSelected ? "#ff9800" : "var(--text-primary)"} 
                              fontSize={isSelected ? "10" : "9"} 
                              fontWeight="bold" 
                              textAnchor="middle" 
                              className="font-mono"
                            >
                              ₹{p.price}
                            </text>
                             <text x={p.x} y={chartHeight - 22} fill="var(--text-secondary)" fontSize="8" fontWeight="bold" textAnchor="middle" className="font-mono">
                               {p.date.split('-')[1]}/{p.date.split('-')[2]}
                             </text>
                          </g>
                        );
                      })}

                    </svg>

                    {/* Absolute Floating Tooltip Card */}
                    {hoveredPoint && (
                      <div
                        className="absolute bg-slate-900/95 border border-emerald-500/30 rounded-xl p-2.5 text-[10px] text-emerald-300 font-mono shadow-2xl flex flex-col gap-0.5 pointer-events-none"
                        style={{
                          left: `${(hoveredPoint.x / chartWidth) * 100}%`,
                          top: `${(hoveredPoint.y / chartHeight) * 100 - 35}%`,
                          transform: 'translate(-50%, -50%)',
                          zIndex: 10
                        }}
                      >
                        <span className="text-slate-400 font-semibold">{hoveredPoint.date}</span>
                        <span className="font-bold text-slate-100 text-xs mt-0.5">Rate: ₹{hoveredPoint.price}/kg</span>
                      </div>
                    )}

                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'list' && (
            <div className="bg-white border border-slate-200/80 rounded-3xl p-6 flex flex-col gap-4 shadow-md animate-fade-in">
              <span className="text-xs uppercase font-bold tracking-wider text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-1">
                <Table className="w-4 h-4 text-green-600" /> {t('prices.recentPrices')} ({allFiltered.length})
              </span>

              <div className="overflow-x-auto max-h-[450px] overflow-y-auto pr-1">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold text-[9px] tracking-wider">
                      <th className="py-2.5 px-3">{t('prices.tableCrop')}</th>
                      <th className="py-2.5 px-3">{t('prices.tableDistrict')}</th>
                      <th className="py-2.5 px-3">{t('prices.tableDate')}</th>
                      <th className="py-2.5 px-3 text-right">{t('prices.tablePrice')}</th>
                      <th className="py-2.5 px-3 text-right">{t('prices.fiveMonthTrend', 'Trend / Change')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr>
                        <td colSpan="5" className="text-center py-6 text-slate-400">{t('common.loading')}</td>
                      </tr>
                    ) : allFiltered.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center py-8 text-slate-500">{t('prices.noPrices')}</td>
                      </tr>
                    ) : (
                      allFiltered.map((d, idx) => {
                        // Find change chronologically (the previous record is below in our sorted array)
                        const prevRec = allFiltered.slice(idx + 1).find(r => r.crop === d.crop && r.district === d.district);
                        const change = prevRec ? d.price - prevRec.price : 0;
                        
                        return (
                          <tr key={idx} className="hover:bg-slate-50 text-slate-700 font-semibold">
                            <td className="py-3 px-3 font-bold text-slate-900">{getTranslatedCropName(d.crop)}</td>
                            <td className="py-3 px-3 text-slate-600">{getTranslatedDistrictName(d.district)}</td>
                            <td className="py-3 px-3 font-mono text-[10px] text-slate-500">{d.date}</td>
                            <td className="py-3 px-3 text-right font-mono font-bold text-emerald-700">₹{d.price}/kg</td>
                            <td className={`py-3 px-3 text-right font-mono font-bold ${
                              change > 0 ? 'text-emerald-700' : change < 0 ? 'text-red-600' : 'text-slate-500'
                            }`}>
                              {change > 0 ? `+₹${change} ▲` : change < 0 ? `-₹${Math.abs(change)} ▼` : `₹0 ─`}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
