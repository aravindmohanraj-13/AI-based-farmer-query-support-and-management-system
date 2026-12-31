import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useI18n } from '../../contexts/I18nContext';
import FlowerCompareModal from '../../components/flower/FlowerCompareModal';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import {
  Flower2, Search, Compass, BookOpen, GitCompare, Award,
  ChevronRight, RefreshCw, AlertCircle, Droplets, Sun
} from 'lucide-react';

const CATEGORIES = [
  { id: '', labelKey: 'flowerIntel.catAll', fallback: 'All Flowers' },
  { id: 'jasmine', labelKey: 'flowerIntel.catJasmine', fallback: 'Jasmine' },
  { id: 'rose', labelKey: 'flowerIntel.catRose', fallback: 'Rose' },
  { id: 'marigold', labelKey: 'flowerIntel.catMarigold', fallback: 'Marigold' },
  { id: 'loose_flower', labelKey: 'flowerIntel.catLoose', fallback: 'Loose Flowers' },
  { id: 'cut_flower', labelKey: 'flowerIntel.catCut', fallback: 'Cut Flowers' },
  { id: 'aquatic', labelKey: 'flowerIntel.catAquatic', fallback: 'Aquatic' },
  { id: 'ornamental', labelKey: 'flowerIntel.catOrnamental', fallback: 'Ornamental' }
];

const confidenceBadge = (level, t) => {
  if (level === 'verified') return { cls: 'bg-emerald-100 text-emerald-900 border-emerald-200', label: t('flowerIntel.verified', 'Verified') };
  if (level === 'provisional') return { cls: 'bg-amber-50 text-amber-900 border-amber-200', label: t('flowerIntel.provisional', 'Provisional') };
  return { cls: 'bg-gray-100 text-gray-700 border-gray-200', label: t('flowerIntel.pendingSource', 'Pending Source') };
};

export default function ExploreFlowers() {
  const { t, locale } = useI18n();
  const [flowers, setFlowers] = useState([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedVarietyIds, setSelectedVarietyIds] = useState([]);
  const [compareItems, setCompareItems] = useState(null);
  const [comparing, setComparing] = useState(false);

  const loadFlowers = async (cat = category, q = search) => {
    setLoading(true);
    setError('');
    const res = await api.getFlowers({ category: cat, q });
    setLoading(false);
    if (res?.success && Array.isArray(res.data)) {
      setFlowers(res.data);
    } else {
      setError(res?.message || t('flowerIntel.loadError', 'Unable to load flower catalog.'));
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => loadFlowers(category, search), 180);
    return () => clearTimeout(timer);
  }, [category, search]);

  const getLocalizedCropName = (c) => {
    const map = { ta: c.name_ta, kn: c.name_kn, te: c.name_te, ml: c.name_ml, hi: c.name_hi, tanglish: c.name_tanglish };
    return map[locale] || null;
  };

  const toggleVariety = (vid) => {
    setSelectedVarietyIds(prev => {
      if (prev.includes(vid)) return prev.filter(id => id !== vid);
      if (prev.length >= 4) return prev;
      return [...prev, vid];
    });
  };

  const handleCompare = async () => {
    if (selectedVarietyIds.length < 2) return;
    setComparing(true);
    const res = await api.compareFlowerVarieties(selectedVarietyIds);
    setComparing(false);
    if (res?.success && res.items?.length >= 2) {
      setCompareItems(res.items);
    } else {
      setError(res?.message || t('flowerIntel.compareError', 'Select 2–4 varieties to compare.'));
    }
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />
      {/* Header */}
      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shrink-0">
              <Flower2 className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B4332] tracking-tight">
                {t('flowerIntel.title', 'Flower & Plant Intelligence')}
              </h1>
              <p className="text-xs sm:text-sm text-[#5F6F52] mt-0.5">
                {t('flowerIntel.subtitle', 'South India-first flower varieties, optional location recommendations, and verified university guides.')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              to="/flower-intelligence/recommendations"
              className="px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold flex items-center gap-1.5 min-h-[42px]"
            >
              <Compass className="w-4 h-4" />
              <span>{t('flowerIntel.recommendationsTab', 'Recommendations')}</span>
            </Link>
          </div>
        </div>

        {/* Search & Category Pills */}
        <div className="flex flex-col gap-3">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('flowerIntel.searchPlaceholder', 'Search by flower, scientific name, Tamil, Kannada, Telugu, Malayalam...')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:bg-white focus:border-[#2E7D32] min-h-[44px]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id || 'all'}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer min-h-[34px] ${
                  category === cat.id
                    ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                    : 'bg-white text-[#1B4332] border-gray-200 hover:bg-[#E8F5E9]'
                }`}
              >
                {t(cat.labelKey, cat.fallback)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compare Sticky Bar */}
      {selectedVarietyIds.length > 0 && (
        <div className="bg-[#1B4332] text-white rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-lg">
          <span className="text-xs font-bold flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-emerald-300" />
            {selectedVarietyIds.length} / 4 {t('flowerIntel.varietiesSelected', 'varieties selected')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedVarietyIds([])}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              {t('common.clear', 'Clear')}
            </button>
            <button
              type="button"
              disabled={selectedVarietyIds.length < 2 || comparing}
              onClick={handleCompare}
              className="px-4 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-[#1B4332] text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              {comparing ? t('common.loading', 'Loading...') : t('flowerIntel.compareBtn', 'Compare Selected')}
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-[#2E7D32] text-sm font-bold">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span>{t('common.loading', 'Loading...')}</span>
        </div>
      ) : flowers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          {t('flowerIntel.emptyCatalog', 'No flower crops match your filter.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {flowers.map(crop => {
            const badge = confidenceBadge(crop.confidence_level, t);
            const regional = getLocalizedCropName(crop);
            return (
              <div key={crop.id} className="bg-white rounded-2xl border border-[#E5E7EB] hover:border-[#2E7D32]/50 shadow-sm hover:shadow-md transition-all p-5 flex flex-col gap-3 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-extrabold text-[#1B4332] leading-tight">{crop.common_name_en}</h2>
                    {regional && <p className="text-xs font-bold text-[#2E7D32] mt-0.5">{regional}</p>}
                    <p className="text-[11px] italic text-gray-500">{crop.scientific_name}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.cls}`}>
                    {badge.label}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] text-[#5F6F52] font-medium">
                  {crop.sunlight_req && (
                    <span className="inline-flex items-center gap-1 bg-amber-50 px-2 py-1 rounded-lg">
                      <Sun className="w-3 h-3 text-amber-600" /> {crop.sunlight_req}
                    </span>
                  )}
                  {crop.water_req_level && (
                    <span className="inline-flex items-center gap-1 bg-blue-50 px-2 py-1 rounded-lg">
                      <Droplets className="w-3 h-3 text-blue-600" /> {crop.water_req_level}
                    </span>
                  )}
                </div>

                {Array.isArray(crop.varieties) && crop.varieties.length > 0 && (
                  <div className="flex flex-col gap-1.5 border-t border-gray-100 pt-2.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-gray-400">
                      {t('flowerIntel.selectToCompare', 'Varieties (check to compare)')}
                    </span>
                    <div className="flex flex-col gap-1">
                      {crop.varieties.slice(0, 4).map(v => (
                        <label key={v.id} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedVarietyIds.includes(v.id)}
                            onChange={() => toggleVariety(v.id)}
                            className="accent-[#2E7D32] w-3.5 h-3.5 rounded"
                          />
                          <span className="truncate font-medium">{v.variety_name}</span>
                          {Boolean(v.is_gi_tagged) && (
                            <span className="inline-flex items-center gap-0.5 text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 shrink-0">
                              <Award className="w-2.5 h-2.5" /> GI
                            </span>
                          )}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <Link
                  to={`/flower-intelligence/guides/${crop.slug}`}
                  className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between text-xs font-extrabold text-[#2E7D32] hover:text-[#1B5E20]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" />
                    {t('flowerIntel.viewGuide', 'View Cultivation Guide')}
                  </span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {compareItems && (
        <FlowerCompareModal items={compareItems} onClose={() => setCompareItems(null)} />
      )}
    </div>
  );
}
