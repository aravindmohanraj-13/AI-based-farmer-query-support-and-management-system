import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import {
  Calculator, RefreshCw, AlertTriangle, Printer, Trash2, ExternalLink, Info
} from 'lucide-react';

const AREA_CHIPS = [
  { label: '¼ acre', value: 0.25, unit: 'acres' },
  { label: '½ acre', value: 0.5, unit: 'acres' },
  { label: '1 acre', value: 1, unit: 'acres' },
  { label: '2 acres', value: 2, unit: 'acres' },
  { label: '5 acres', value: 5, unit: 'acres' }
];

export default function FertilizerCalculator() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [searchParams] = useSearchParams();

  const [crops, setCrops] = useState([]);
  const [flowerCropId, setFlowerCropId] = useState(searchParams.get('cropId') || '');
  const [varietyId, setVarietyId] = useState('');
  const [areaValue, setAreaValue] = useState(searchParams.get('area') || '1');
  const [areaUnit, setAreaUnit] = useState(searchParams.get('unit') || 'acres');
  const [spacingRowCm, setSpacingRowCm] = useState('');
  const [spacingPlantCm, setSpacingPlantCm] = useState('');
  const [irrigationType, setIrrigationType] = useState('basin');
  const [soilType, setSoilType] = useState('');
  const [soilPh, setSoilPh] = useState('');
  const [soilTestProvided, setSoilTestProvided] = useState(false);
  const [soilTestNotes, setSoilTestNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    api.getFlowers().then(res => {
      if (res?.success && Array.isArray(res.data)) {
        setCrops(res.data);
        if (!flowerCropId && res.data.length > 0) {
          setFlowerCropId(res.data[0].id);
        }
      }
    });
    api.listFertilizerHistory(token).then(res => {
      if (res?.success) setHistory(res.data || []);
    });
  }, [token]);

  const activeCrop = crops.find(c => c.id === flowerCropId);
  const varieties = activeCrop?.varieties || [];

  const handleCalculate = async (e) => {
    e.preventDefault();
    const numArea = Number(areaValue);
    if (!flowerCropId || !Number.isFinite(numArea) || numArea <= 0) {
      setError(t('flowerIntel.invalidAreaErr', 'Please select a crop and enter a positive land area.'));
      return;
    }
    setLoading(true);
    setError('');
    const res = await api.calculateFertilizer({
      flowerCropId,
      varietyId: varietyId || null,
      areaValue: numArea,
      areaUnit,
      spacingRowCm: spacingRowCm ? Number(spacingRowCm) : null,
      spacingPlantCm: spacingPlantCm ? Number(spacingPlantCm) : null,
      irrigationType,
      soilType,
      soilPh: soilPh ? Number(soilPh) : null,
      soilTestProvided,
      soilTestNotes,
      save: true
    }, token);
    setLoading(false);
    if (res?.success && res.data) {
      setPlan(res.data);
      api.listFertilizerHistory(token).then(r => { if (r?.success) setHistory(r.data || []); });
    } else {
      setError(res?.message || t('flowerIntel.calcError', 'Unable to calculate fertilizer plan.'));
    }
  };

  const handleDeleteHistory = async (id) => {
    const res = await api.deleteFertilizerHistory(id, token);
    if (res?.success) setHistory(prev => prev.filter(h => h.id !== id));
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <div className="print:hidden">
        <FlowerIntelNav />
      </div>

      <form onSubmit={handleCalculate} className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-col gap-4 print:hidden">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shrink-0">
            <Calculator className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B4332]">
              {t('flowerIntel.calcTitle', 'Scientific Fertilizer & Land Area Calculator')}
            </h1>
            <p className="text-xs sm:text-sm text-[#5F6F52] mt-0.5">
              {t('flowerIntel.calcSubtitle', 'Deterministic unit conversion and elemental N-P-K scaling grounded in university schedules — never invents costs or dosages.')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5F6F52]">
              {t('flowerIntel.cropLabel', 'Flower Crop')}
            </label>
            <select
              value={flowerCropId}
              onChange={(e) => { setFlowerCropId(e.target.value); setVarietyId(''); }}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            >
              {crops.map(c => (
                <option key={c.id} value={c.id}>{c.common_name_en} ({c.scientific_name})</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5F6F52]">
              {t('flowerIntel.varietyOptional', 'Variety (Optional)')}
            </label>
            <select
              value={varietyId}
              onChange={(e) => setVarietyId(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            >
              <option value="">{t('flowerIntel.defaultVariety', 'General Crop Guide')}</option>
              {varieties.map(v => (
                <option key={v.id} value={v.id}>{v.variety_name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Area Chips + Custom Area */}
        <div className="flex flex-col gap-2">
          <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5F6F52]">
            {t('flowerIntel.landAreaLabel', 'Land Area')}
          </label>
          <div className="flex flex-wrap gap-2">
            {AREA_CHIPS.map(chip => (
              <button
                key={chip.label}
                type="button"
                onClick={() => { setAreaValue(String(chip.value)); setAreaUnit(chip.unit); }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                  Number(areaValue) === chip.value && areaUnit === chip.unit
                    ? 'bg-[#2E7D32] text-white border-[#2E7D32]'
                    : 'bg-white text-[#1B4332] border-gray-200 hover:bg-[#E8F5E9]'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={areaValue}
              onChange={(e) => setAreaValue(e.target.value)}
              placeholder="Area"
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            />
            <select
              value={areaUnit}
              onChange={(e) => setAreaUnit(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            >
              <option value="acres">Acres</option>
              <option value="cents">Cents</option>
              <option value="hectares">Hectares</option>
              <option value="sqft">Sq. Ft.</option>
            </select>
            <input
              type="number"
              min="10"
              value={spacingRowCm}
              onChange={(e) => setSpacingRowCm(e.target.value)}
              placeholder={t('flowerIntel.rowSpacingCm', 'Row cm (opt)')}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs min-h-[42px]"
            />
            <input
              type="number"
              min="10"
              value={spacingPlantCm}
              onChange={(e) => setSpacingPlantCm(e.target.value)}
              placeholder={t('flowerIntel.plantSpacingCm', 'Plant cm (opt)')}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs min-h-[42px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={irrigationType}
            onChange={(e) => setIrrigationType(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
          >
            <option value="basin">Basin / Furrow</option>
            <option value="drip">Drip Irrigation</option>
            <option value="rainfed">Rainfed</option>
            <option value="protected_drip">Polyhouse Drip</option>
          </select>
          <input
            type="text"
            value={soilType}
            onChange={(e) => setSoilType(e.target.value)}
            placeholder={t('flowerIntel.soilTypeOpt', 'Soil type (optional)')}
            className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs min-h-[42px]"
          />
          <input
            type="number"
            step="0.1"
            min="3"
            max="10"
            value={soilPh}
            onChange={(e) => setSoilPh(e.target.value)}
            placeholder={t('flowerIntel.soilPhOptional', 'Soil pH (optional)')}
            className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs min-h-[42px]"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1B4332] cursor-pointer">
          <input
            type="checkbox"
            checked={soilTestProvided}
            onChange={(e) => setSoilTestProvided(e.target.checked)}
            className="accent-[#2E7D32] w-4 h-4"
          />
          <span>{t('flowerIntel.haveSoilTest', 'I have a recent soil test report')}</span>
        </label>

        {soilTestProvided && (
          <input
            type="text"
            value={soilTestNotes}
            onChange={(e) => setSoilTestNotes(e.target.value)}
            placeholder={t('flowerIntel.soilTestNotesPlaceholder', 'Optional N/P/K/pH values from your Soil Health Card...')}
            className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs"
          />
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-extrabold min-h-[46px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 w-full sm:w-fit"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Calculator className="w-4 h-4" />}
          <span>{t('flowerIntel.calculateBtn', 'Calculate Nutrient Plan')}</span>
        </button>
      </form>

      {/* Output Card */}
      {plan && (
        <div className="bg-white rounded-3xl border border-[#C8E6C9] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#1B4332]">
                {plan.crop?.commonNameEn || plan.crop?.name}{plan.variety?.name ? ` — ${plan.variety.name}` : ''}
              </h2>
              <p className="text-xs text-[#5F6F52]">
                {plan.area.acres} acres • {plan.area.cents} cents • {plan.area.hectares} ha • {(plan.area.sqft ?? plan.area.sqFt)?.toLocaleString?.() || plan.area.sqft} sq.ft
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl border border-[#C8E6C9] bg-[#F8FFF5] text-[#1B4332] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer print:hidden"
            >
              <Printer className="w-4 h-4" />
              <span>{t('flowerIntel.printReport', 'Print Report')}</span>
            </button>
          </div>

          {plan.isProvisional && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <span>
                <strong>{t('flowerIntel.provisional', 'Provisional')}:</strong>{' '}
                {t('flowerIntel.provisionalNote', 'No soil test provided — adjust final application using your Soil Health Card or local KVK guidance.')}
              </span>
            </div>
          )}

          {plan.nutrientBreakdown?.totalElementalKg ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#F8FFF5] border border-[#C8E6C9]">
                  <span className="text-[10px] font-bold uppercase text-[#5F6F52]">{t('flowerIntel.estPlants', 'Est. Plants')}</span>
                  <p className="text-lg font-extrabold text-[#1B4332] mt-0.5">
                    {plan.approxPlantPopulation !== null && plan.approxPlantPopulation !== undefined ? plan.approxPlantPopulation.toLocaleString('en-IN') : '—'}
                  </p>
                </div>
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-800">Elemental N</span>
                  <p className="text-lg font-extrabold text-emerald-950 mt-0.5">{plan.nutrientBreakdown.totalElementalKg.nKg ?? '—'} kg</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                  <span className="text-[10px] font-bold uppercase text-blue-800">P₂O₅</span>
                  <p className="text-lg font-extrabold text-blue-950 mt-0.5">{plan.nutrientBreakdown.totalElementalKg.p2o5Kg ?? '—'} kg</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200">
                  <span className="text-[10px] font-bold uppercase text-purple-800">K₂O</span>
                  <p className="text-lg font-extrabold text-purple-950 mt-0.5">{plan.nutrientBreakdown.totalElementalKg.k2oKg ?? '—'} kg</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-xs flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-extrabold text-[#1B4332]">
                    {t('flowerIntel.straightEqHeading', 'Mathematical Straight-Fertilizer Equivalents (Total Area)')}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-gray-300 text-[10px] font-bold">
                    {t('flowerIntel.basisLabel', 'Basis')}: {(plan.nutrientBreakdown.basisUnit || '').replace('_', ' ')}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="bg-white rounded-xl p-3 border border-gray-200">
                    <span className="text-gray-500 font-semibold">Urea (46% N)</span>
                    <p className="text-base font-extrabold text-[#1B4332]">{plan.commercialEquivalents?.ureaKg ?? '—'} kg</p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-gray-200">
                    <span className="text-gray-500 font-semibold">SSP (16% P₂O₅)</span>
                    <p className="text-base font-extrabold text-[#1B4332]">{plan.commercialEquivalents?.sspKg ?? '—'} kg</p>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-gray-200">
                    <span className="text-gray-500 font-semibold">MOP (60% K₂O)</span>
                    <p className="text-base font-extrabold text-[#1B4332]">{plan.commercialEquivalents?.mopKg ?? '—'} kg</p>
                  </div>
                </div>
                {plan.commercialEquivalents?.note && (
                  <p className="text-[11px] text-gray-600">{plan.commercialEquivalents.note}</p>
                )}
                {plan.organicManure?.totalQty !== null && plan.organicManure?.totalQty !== undefined && (
                  <p className="text-emerald-900 font-semibold mt-1">
                    FYM / Organic Manure: {plan.organicManure.totalQty} {plan.organicManure.unit}
                  </p>
                )}
                {plan.scalingBasisNote && (
                  <p className="text-[11px] text-[#5F6F52]">{plan.scalingBasisNote}</p>
                )}
              </div>
            </>
          ) : (
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 text-xs flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{plan.scalingBasisNote || t('flowerIntel.noNutrientYet', 'Verified university NPK schedule not yet loaded for this crop.')}</span>
            </div>
          )}

          {plan.assumptions?.length > 0 && (
            <div className="text-[11px] text-gray-600 flex flex-col gap-1 border-t border-gray-100 pt-3">
              <strong className="text-[#1B4332]">{t('flowerIntel.assumptions', 'Assumptions & Safety Notes')}:</strong>
              <ul className="list-disc pl-4 space-y-0.5">
                {plan.assumptions.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </div>
          )}

          {plan.source?.url && (
            <a href={plan.source.url} target="_blank" rel="noreferrer" className="text-xs font-bold text-[#2E7D32] hover:underline inline-flex items-center gap-1 w-fit">
              {plan.source.orgCode}: {plan.source.title} <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}

      {/* Saved History */}
      {history.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-3 print:hidden">
          <h3 className="text-sm font-extrabold text-[#1B4332]">
            {t('flowerIntel.calcHistoryHeading', 'Saved Calculations')}
          </h3>
          <div className="flex flex-col gap-2">
            {history.slice(0, 8).map(h => (
              <div key={h.id} className="p-3 rounded-xl border border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-extrabold text-[#1B4332]">{h.result_json?.crop?.commonNameEn || h.result_json?.crop?.name || h.flower_crop_id}</span>
                  <span className="text-gray-600 ml-2">{h.input_area_value} {h.input_area_unit} ({Number(h.normalized_acres).toFixed(2)} ac)</span>
                  <span className="text-gray-400 ml-2">{new Date(h.created_at).toLocaleDateString()}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlan(h.result_json)}
                    className="px-3 py-1 rounded-lg bg-white border border-gray-300 text-[#1B4332] font-bold cursor-pointer"
                  >
                    {t('common.view', 'View')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteHistory(h.id)}
                    aria-label={t('common.delete', 'Delete')}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
