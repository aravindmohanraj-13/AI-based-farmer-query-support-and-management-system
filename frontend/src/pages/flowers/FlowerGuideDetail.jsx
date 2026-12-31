import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useI18n } from '../../contexts/I18nContext';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import {
  ArrowLeft, Award, BookOpen, ExternalLink, Volume2, VolumeX,
  AlertTriangle, ShieldAlert, Droplets, Sun, RefreshCw
} from 'lucide-react';

const safeJson = (val) => {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch { return [val]; }
  }
  return [val];
};

export default function FlowerGuideDetail() {
  const { slug } = useParams();
  const { t, locale } = useI18n();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api.getFlowerDetail(slug).then(res => {
      if (!active) return;
      setLoading(false);
      if (res?.success && res.data) {
        setData(res.data);
      } else {
        setError(res?.message || t('flowerIntel.guideNotFound', 'Cultivation guide not found.'));
      }
    });
    return () => {
      active = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [slug]);

  const handleListen = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !data?.crop) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const c = data.crop;
    const summary = `${c.common_name_en}. Scientific name ${c.scientific_name}. Sunlight: ${c.sunlight_req || 'not verified'}. Water: ${c.water_req_level || 'not verified'}. ${(data.guides || []).map(g => `${g.stage_name}: ${safeJson(g.practices_json).join(' ')}`).join(' ')}`;
    const utt = new SpeechSynthesisUtterance(summary.slice(0, 1200));
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utt);
  };

  if (loading) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-[#2E7D32] font-bold text-sm">
        <RefreshCw className="w-5 h-5 animate-spin" /> {t('common.loading', 'Loading...')}
      </div>
    );
  }

  if (error || !data?.crop) {
    return (
      <div className="max-w-4xl mx-auto p-6 bg-white rounded-3xl border border-red-200 text-red-900 text-sm font-semibold">
        {error || t('flowerIntel.guideNotFound', 'Cultivation guide not found.')}
      </div>
    );
  }

  const { crop, varieties = [], suitability = [], guides = [], nutrients = [], diseases = [], sources = [] } = data;
  const localNamesMap = { ta: crop.name_ta, kn: crop.name_kn, te: crop.name_te, ml: crop.name_ml, hi: crop.name_hi, tanglish: crop.name_tanglish };
  const activeLocal = localNamesMap[locale];
  const notVerified = t('flowerIntel.notVerified', 'Not verified');

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />
      <Link to="/flower-intelligence" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2E7D32] hover:underline w-fit">
        <ArrowLeft className="w-4 h-4" />
        <span>{t('flowerIntel.backToExplore', 'Back to Explore Flowers')}</span>
      </Link>

      {/* Crop Header */}
      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-[#1B4332]">{crop.common_name_en}</h1>
            {activeLocal && <p className="text-sm font-bold text-[#2E7D32] mt-0.5">{activeLocal}</p>}
            <p className="text-xs italic text-gray-500 mt-0.5">{crop.scientific_name}</p>
          </div>
          <button
            type="button"
            onClick={handleListen}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer min-h-[40px] ${
              speaking ? 'bg-red-600 text-white' : 'bg-[#2E7D32] text-white hover:bg-[#1B5E20]'
            }`}
          >
            {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{speaking ? t('common.stop', 'Stop') : t('flowerIntel.listenGuide', 'Listen')}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="bg-amber-50/70 rounded-xl p-3">
            <span className="font-bold text-amber-900 flex items-center gap-1"><Sun className="w-3.5 h-3.5" /> {t('flowerIntel.sunlight', 'Sunlight')}</span>
            <p className="text-gray-800 mt-1">{crop.sunlight_req || notVerified}</p>
          </div>
          <div className="bg-blue-50/70 rounded-xl p-3">
            <span className="font-bold text-blue-900 flex items-center gap-1"><Droplets className="w-3.5 h-3.5" /> {t('flowerIntel.waterReq', 'Water')}</span>
            <p className="text-gray-800 mt-1">{crop.water_req_level || notVerified}</p>
          </div>
          <div className="bg-green-50/70 rounded-xl p-3">
            <span className="font-bold text-[#1B4332]">{t('flowerIntel.soilReq', 'Soil')}</span>
            <p className="text-gray-800 mt-1">{safeJson(crop.soil_types_json).join(', ') || notVerified}</p>
          </div>
          <div className="bg-gray-50 rounded-xl p-3">
            <span className="font-bold text-gray-700">{t('flowerIntel.soilPh', 'Soil pH')}</span>
            <p className="text-gray-800 mt-1">{crop.soil_ph_min && crop.soil_ph_max ? `${crop.soil_ph_min}–${crop.soil_ph_max}` : notVerified}</p>
          </div>
        </div>

        {/* Regional Names */}
        <div className="flex flex-wrap gap-2 text-[11px] text-gray-600 pt-2 border-t border-gray-100">
          {crop.name_ta && <span className="px-2.5 py-1 rounded-lg bg-gray-50"><strong>TA:</strong> {crop.name_ta}</span>}
          {crop.name_kn && <span className="px-2.5 py-1 rounded-lg bg-gray-50"><strong>KN:</strong> {crop.name_kn}</span>}
          {crop.name_te && <span className="px-2.5 py-1 rounded-lg bg-gray-50"><strong>TE:</strong> {crop.name_te}</span>}
          {crop.name_ml && <span className="px-2.5 py-1 rounded-lg bg-gray-50"><strong>ML:</strong> {crop.name_ml}</span>}
          {crop.name_hi && <span className="px-2.5 py-1 rounded-lg bg-gray-50"><strong>HI:</strong> {crop.name_hi}</span>}
        </div>
      </div>

      {/* Varieties */}
      {varieties.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm overflow-x-auto">
          <h2 className="text-base font-extrabold text-[#1B4332] mb-3">{t('flowerIntel.varietiesHeading', 'Varieties')}</h2>
          <table className="w-full text-xs border-collapse min-w-[560px]">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500 uppercase text-[10px]">
                <th className="text-left py-2 pr-3">{t('flowerIntel.varietyName', 'Variety')}</th>
                <th className="text-left py-2 px-3">{t('flowerIntel.spacing', 'Spacing')}</th>
                <th className="text-left py-2 px-3">{t('flowerIntel.plantingMaterial', 'Planting Material')}</th>
                <th className="text-left py-2 px-3">{t('flowerIntel.floweringPeriod', 'Flowering / Pruning')}</th>
              </tr>
            </thead>
            <tbody>
              {varieties.map(v => (
                <tr key={v.id} className="border-b border-gray-100">
                  <td className="py-2.5 pr-3 font-bold text-[#1B4332]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span>{v.variety_name}</span>
                      {Boolean(v.is_gi_tagged) && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                          <Award className="w-3 h-3" /> GI
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-gray-700">{v.spacing_row_cm && v.spacing_plant_cm ? `${v.spacing_row_cm} × ${v.spacing_plant_cm} cm` : notVerified}</td>
                  <td className="py-2.5 px-3 text-gray-700">{v.planting_material_info || notVerified}</td>
                  <td className="py-2.5 px-3 text-gray-700">{v.flowering_period || notVerified}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Cultivation Stages */}
      {guides.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-3">
          <h2 className="text-base font-extrabold text-[#1B4332] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#2E7D32]" />
            {t('flowerIntel.cultivationSteps', 'Cultivation Guide')}
          </h2>
          {guides.map(g => (
            <div key={g.id} className="p-4 rounded-2xl bg-green-50/50 border border-green-100 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#1B4332]">{g.stage_order}. {g.stage_name}</h3>
                {g.days_from_planting && <span className="text-[11px] font-bold text-[#2E7D32]">{g.days_from_planting}</span>}
              </div>
              <ul className="list-disc pl-5 text-xs text-gray-800 space-y-1">
                {safeJson(g.practices_json).map((p, idx) => <li key={idx}>{p}</li>)}
              </ul>
              {g.irrigation_notes && <p className="text-[11px] text-blue-900 mt-1"><strong>{t('flowerIntel.irrigationLabel', 'Irrigation')}:</strong> {g.irrigation_notes}</p>}
            </div>
          ))}
        </div>
      )}

      {/* Verified Nutrient Schedules */}
      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-3">
        <h2 className="text-base font-extrabold text-[#1B4332]">{t('flowerIntel.nutrientHeading', 'Nutrient Recommendations')}</h2>
        {nutrients.length === 0 ? (
          <p className="text-xs text-gray-500">{t('flowerIntel.noNutrientYet', 'Verified university NPK schedule not yet loaded for this crop. Please obtain a soil test and consult your local KVK.')}</p>
        ) : nutrients.map(n => (
          <div key={n.id} className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100 text-xs flex flex-col gap-1.5">
            <span className="font-extrabold text-[#1B4332]">{n.crop_age_stage} ({n.basis_unit.replace('_', ' ')})</span>
            <p className="text-gray-800">
              <strong>N:P₂O₅:K₂O:</strong> {n.n_kg ?? notVerified} : {n.p2o5_kg ?? notVerified} : {n.k2o_kg ?? notVerified} kg
              {n.organic_manure_qty ? ` | FYM: ${n.organic_manure_qty} ${n.organic_manure_unit || ''}` : ''}
            </p>
            {n.soil_test_required_note && (
              <p className="text-[11px] text-amber-900 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> {n.soil_test_required_note}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Common Diseases & Pests */}
      {diseases.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-3">
          <h2 className="text-base font-extrabold text-[#1B4332] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-700" />
            {t('flowerIntel.commonIssues', 'Common Diseases, Pests & Deficiencies')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {diseases.map(d => (
              <div key={d.id} className="p-4 rounded-2xl border border-gray-200 bg-gray-50/60 text-xs flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-[#1B4332]">{d.name_en}</span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900">{d.issue_type.replace('_', ' ')}</span>
                </div>
                {d.scientific_name && <span className="italic text-[11px] text-gray-500">{d.scientific_name}</span>}
                {d.likely_causes && <p className="text-gray-700 mt-1">{d.likely_causes}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Official Sources */}
      {sources.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-2">
          <h2 className="text-sm font-extrabold text-[#1B4332]">{t('flowerIntel.officialSources', 'Official Sources')}</h2>
          {sources.map(s => (
            <div key={s.id} className="text-xs text-gray-700 flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-[#2E7D32]">{s.org_code}</span>
              <span>{s.title}</span>
              {s.url && (
                <a href={s.url} target="_blank" rel="noreferrer" className="text-[#2E7D32] hover:underline inline-flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
