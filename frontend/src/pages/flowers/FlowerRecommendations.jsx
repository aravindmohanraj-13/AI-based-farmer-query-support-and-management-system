import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useI18n } from '../../contexts/I18nContext';
import LocationPicker from '../../components/flower/LocationPicker';
import FlowerCompareModal from '../../components/flower/FlowerCompareModal';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import {
  Compass, ArrowLeft, Award, BookOpen, GitCompare,
  AlertTriangle, CheckCircle2, RefreshCw, ExternalLink
} from 'lucide-react';

export default function FlowerRecommendations() {
  const { t, locale } = useI18n();
  const [loc, setLoc] = useState({ stateId: '', districtId: '', talukId: '', villageId: '' });
  const [filters, setFilters] = useState({
    season: 'any',
    soilType: 'any',
    soilPh: '',
    waterAvailability: 'any',
    irrigationType: 'any',
    landSizeAcres: '',
    budgetLevel: 'any',
    cultivationPreference: 'any'
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedVarietyIds, setSelectedVarietyIds] = useState([]);
  const [compareItems, setCompareItems] = useState(null);

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setError('');
    const payload = {
      ...filters,
      stateId: loc.stateId || null,
      districtId: loc.districtId || null,
      soilPh: filters.soilPh ? Number(filters.soilPh) : null,
      landSizeAcres: filters.landSizeAcres ? Number(filters.landSizeAcres) : null
    };
    const res = await api.getFlowerRecommendations(payload);
    setLoading(false);
    if (res?.success) {
      setResult(res);
    } else {
      setError(res?.message || t('flowerIntel.recommendError', 'Unable to fetch recommendations.'));
    }
  };

  const toggleVariety = (vid) => {
    if (!vid) return;
    setSelectedVarietyIds(prev => {
      if (prev.includes(vid)) return prev.filter(id => id !== vid);
      if (prev.length >= 4) return prev;
      return [...prev, vid];
    });
  };

  const handleCompare = async () => {
    if (selectedVarietyIds.length < 2) return;
    const res = await api.compareFlowerVarieties(selectedVarietyIds);
    if (res?.success) setCompareItems(res.items);
  };

  const tierLabel = (tier) => {
    if (tier === 'highly_suitable') return { cls: 'bg-emerald-100 text-emerald-900', text: t('flowerIntel.tierHigh', 'Highly Suitable') };
    if (tier === 'suitable') return { cls: 'bg-green-100 text-green-900', text: t('flowerIntel.tierSuitable', 'Suitable') };
    if (tier === 'protected_only') return { cls: 'bg-purple-100 text-purple-900', text: t('flowerIntel.tierProtected', 'Protected Only') };
    if (tier === 'regional_check_needed') return { cls: 'bg-amber-100 text-amber-900', text: t('flowerIntel.tierCheck', 'Verify Locally') };
    return { cls: 'bg-blue-50 text-blue-900', text: t('flowerIntel.tierGeneral', 'General Reference') };
  };

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/flower-intelligence" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E7D32] hover:underline">
          <ArrowLeft className="w-4 h-4" />
          <span>{t('flowerIntel.backToExplore', 'Back to Explore Flowers')}</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#1B4332]">
              {t('flowerIntel.recommendTitle', 'Location-Based Flower Recommendations')}
            </h1>
            <p className="text-xs text-[#5F6F52]">
              {t('flowerIntel.recommendSubtitle', 'Location is optional. Recommendations use verified university sources and never guarantee yields or profit.')}
            </p>
          </div>
        </div>

        <LocationPicker value={loc} onChange={setLoc} />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select value={filters.season} onChange={e => setFilters({ ...filters, season: e.target.value })} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
            <option value="any">{t('flowerIntel.seasonAny', 'Any Season')}</option>
            <option value="kharif">{t('flowerIntel.seasonKharif', 'Kharif (Jun–Nov)')}</option>
            <option value="rabi">{t('flowerIntel.seasonRabi', 'Rabi / Winter (Oct–Feb)')}</option>
            <option value="summer">{t('flowerIntel.seasonSummer', 'Summer (Mar–May)')}</option>
            <option value="year_round">{t('flowerIntel.seasonYearRound', 'Year-round')}</option>
          </select>

          <select value={filters.soilType} onChange={e => setFilters({ ...filters, soilType: e.target.value })} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
            <option value="any">{t('flowerIntel.soilAny', 'Any Soil Type')}</option>
            <option value="red_loam">{t('flowerIntel.soilRedLoam', 'Red Loamy')}</option>
            <option value="sandy_loam">{t('flowerIntel.soilSandyLoam', 'Sandy Loam')}</option>
            <option value="loamy">{t('flowerIntel.soilLoamy', 'Loamy')}</option>
            <option value="clay">{t('flowerIntel.soilClay', 'Clay')}</option>
            <option value="pond_aquatic">{t('flowerIntel.soilPond', 'Pond / Aquatic')}</option>
          </select>

          <select value={filters.waterAvailability} onChange={e => setFilters({ ...filters, waterAvailability: e.target.value })} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
            <option value="any">{t('flowerIntel.waterAny', 'Any Water Level')}</option>
            <option value="low">{t('flowerIntel.waterLow', 'Low')}</option>
            <option value="moderate">{t('flowerIntel.waterModerate', 'Moderate')}</option>
            <option value="high">{t('flowerIntel.waterHigh', 'High')}</option>
            <option value="aquatic">{t('flowerIntel.waterAquatic', 'Aquatic / Pond')}</option>
          </select>

          <select value={filters.irrigationType} onChange={e => setFilters({ ...filters, irrigationType: e.target.value })} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
            <option value="any">{t('flowerIntel.irrigationAny', 'Any Irrigation')}</option>
            <option value="drip">{t('flowerIntel.irrigationDrip', 'Drip')}</option>
            <option value="basin">{t('flowerIntel.irrigationBasin', 'Basin / Furrow')}</option>
            <option value="rainfed">{t('flowerIntel.irrigationRainfed', 'Rainfed')}</option>
            <option value="protected_drip">{t('flowerIntel.irrigationProtected', 'Polyhouse Drip')}</option>
          </select>

          <select value={filters.budgetLevel} onChange={e => setFilters({ ...filters, budgetLevel: e.target.value })} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
            <option value="any">{t('flowerIntel.budgetAny', 'Any Budget')}</option>
            <option value="low">{t('flowerIntel.budgetLow', 'Low (Open-field)')}</option>
            <option value="medium">{t('flowerIntel.budgetMedium', 'Medium')}</option>
            <option value="high">{t('flowerIntel.budgetHigh', 'High (Polyhouse/Shade-net)')}</option>
          </select>

          <select value={filters.cultivationPreference} onChange={e => setFilters({ ...filters, cultivationPreference: e.target.value })} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
            <option value="any">{t('flowerIntel.cultAny', 'Open-field or Protected')}</option>
            <option value="open_field">{t('flowerIntel.cultOpen', 'Open Field Only')}</option>
            <option value="protected">{t('flowerIntel.cultProtected', 'Protected (Polyhouse/Shade-net)')}</option>
          </select>

          <input
            type="number"
            step="0.1"
            min="3.5"
            max="9.5"
            value={filters.soilPh}
            onChange={e => setFilters({ ...filters, soilPh: e.target.value })}
            placeholder={t('flowerIntel.soilPhOptional', 'Soil pH (optional)')}
            className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
          />

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold min-h-[42px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Compass className="w-4 h-4" />}
            <span>{t('flowerIntel.getRecommendations', 'Find Suitable Flowers')}</span>
          </button>
        </div>
      </form>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold">{error}</div>
      )}

      {selectedVarietyIds.length > 0 && (
        <div className="bg-[#1B4332] text-white rounded-2xl px-4 py-3 flex items-center justify-between gap-2">
          <span className="text-xs font-bold flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-emerald-300" />
            {selectedVarietyIds.length} / 4 {t('flowerIntel.varietiesSelected', 'varieties selected')}
          </span>
          <button
            type="button"
            disabled={selectedVarietyIds.length < 2}
            onClick={handleCompare}
            className="px-4 py-1.5 rounded-lg bg-emerald-400 text-[#1B4332] text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {t('flowerIntel.compareBtn', 'Compare Selected')}
          </button>
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{result.disclaimer}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {result.recommendations.map(rec => {
              const badge = tierLabel(rec.suitabilityTier);
              const local = rec.localNames?.[locale];
              return (
                <div key={rec.flowerCropId} className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold text-[#1B4332]">{rec.commonNameEn}</h2>
                      {local && <p className="text-xs font-bold text-[#2E7D32]">{local}</p>}
                      <p className="text-[11px] italic text-gray-500">
                        {rec.scientificName}{rec.variety ? ` • ${rec.variety.name}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badge.cls}`}>{badge.text}</span>
                      <span className="text-[11px] font-mono font-bold text-[#1B4332]">{rec.matchScore}/100</span>
                    </div>
                  </div>

                  {rec.variety?.isGiTagged && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 w-fit">
                      <Award className="w-3 h-3" /> GI: {rec.variety.giRegion}
                    </span>
                  )}

                  <div className="text-xs flex flex-col gap-1">
                    <span className="font-extrabold text-[#1B4332]">{t('flowerIntel.whySuitable', 'Why Suitable')}:</span>
                    {rec.whySuitable.map((w, i) => (
                      <div key={i} className="flex items-start gap-1.5 text-gray-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#2E7D32] shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-gray-50 rounded-xl p-3">
                    <div><span className="font-bold text-gray-500">{t('flowerIntel.soilReq', 'Soil')}:</span> {rec.soilRequirements.join(', ') || t('flowerIntel.notVerified', 'Not verified')}</div>
                    <div><span className="font-bold text-gray-500">{t('flowerIntel.waterReq', 'Water')}:</span> {rec.waterRequirements || t('flowerIntel.notVerified', 'Not verified')}</div>
                    <div><span className="font-bold text-gray-500">{t('flowerIntel.seasonLabel', 'Season')}:</span> {rec.plantingSeason || t('flowerIntel.notVerified', 'Not verified')}</div>
                    <div><span className="font-bold text-gray-500">{t('flowerIntel.yieldRange', 'Yield')}:</span> {rec.expectedYieldRange ? `${rec.expectedYieldRange.min}–${rec.expectedYieldRange.max} ${rec.expectedYieldRange.unit}` : t('flowerIntel.notVerified', 'Not verified')}</div>
                  </div>

                  {rec.fertilizerSummary && (
                    <div className="text-[11px] bg-emerald-50/60 border border-emerald-100 rounded-xl p-2.5 text-emerald-950">
                      <strong>{t('flowerIntel.nutrients', 'NPK')}:</strong> {rec.fertilizerSummary.nKg}:{rec.fertilizerSummary.p2o5Kg}:{rec.fertilizerSummary.k2oKg} kg ({rec.fertilizerSummary.basisUnit.replace('_', ' ')})
                      {rec.fertilizerSummary.soilTestNote ? ` — ${rec.fertilizerSummary.soilTestNote}` : ''}
                    </div>
                  )}

                  {rec.risksLimitations?.length > 0 && (
                    <div className="text-[11px] text-amber-900 bg-amber-50/60 border border-amber-100 rounded-xl p-2.5">
                      <strong>{t('flowerIntel.risks', 'Risks & Notes')}:</strong> {rec.risksLimitations.join(' ')}
                    </div>
                  )}

                  <div className="mt-auto pt-2 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-3">
                      {rec.variety && (
                        <label className="inline-flex items-center gap-1.5 font-semibold text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedVarietyIds.includes(rec.variety.id)}
                            onChange={() => toggleVariety(rec.variety.id)}
                            className="accent-[#2E7D32]"
                          />
                          <span>{t('flowerIntel.compareShort', 'Compare')}</span>
                        </label>
                      )}
                      {rec.sources?.[0]?.url && (
                        <a href={rec.sources[0].url} target="_blank" rel="noreferrer" className="text-[11px] text-gray-500 hover:text-[#2E7D32] inline-flex items-center gap-1">
                          {rec.sources[0].orgCode} <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    <Link to={`/flower-intelligence/guides/${rec.slug}`} className="font-extrabold text-[#2E7D32] hover:underline inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{t('flowerIntel.viewGuide', 'View Cultivation Guide')}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {compareItems && (
        <FlowerCompareModal items={compareItems} onClose={() => setCompareItems(null)} />
      )}
    </div>
  );
}
