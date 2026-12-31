import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import LocationPicker from '../../components/flower/LocationPicker';
import { Sprout, Plus, Trash2, Calculator, Stethoscope, AlertTriangle, RefreshCw } from 'lucide-react';

export default function MyFlowerFarms() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [farmName, setFarmName] = useState('');
  const [loc, setLoc] = useState({ stateId: '', districtId: '', talukId: '', villageId: '' });
  const [flowerCropId, setFlowerCropId] = useState('');
  const [areaValue, setAreaValue] = useState('1');
  const [areaUnit, setAreaUnit] = useState('acres');
  const [soilType, setSoilType] = useState('');
  const [soilPh, setSoilPh] = useState('');
  const [irrigationType, setIrrigationType] = useState('drip');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    const [fRes, cRes] = await Promise.all([api.listFlowerFarms(token), api.getFlowers()]);
    setLoading(false);
    if (fRes?.success) setFarms(fRes.data || []);
    if (cRes?.success) setCrops(cRes.data || []);
  };

  useEffect(() => { loadAll(); }, [token]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!farmName.trim()) return;
    setSaving(true);
    setError('');
    const res = await api.createFlowerFarm({
      farmName: farmName.trim(),
      stateId: loc.stateId || null,
      districtId: loc.districtId || null,
      talukId: loc.talukId || null,
      villageId: loc.villageId || null,
      flowerCropId: flowerCropId || null,
      areaValue: Number(areaValue),
      areaUnit,
      soilType: soilType || null,
      soilPh: soilPh ? Number(soilPh) : null,
      irrigationType,
      notes: notes || null
    }, token);
    setSaving(false);
    if (res?.success) {
      setFarmName('');
      setNotes('');
      setShowForm(false);
      loadAll();
    } else {
      setError(res?.message || 'Unable to save flower farm.');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t('flowerIntel.confirmDeleteRecord', 'Delete this saved record?'))) return;
    const res = await api.deleteFlowerFarm(id, token);
    if (res?.success) setFarms(prev => prev.filter(f => f.id !== id));
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />

      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shrink-0">
            <Sprout className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#1B4332]">{t('flowerIntel.farmsTitle', 'My Flower Farms')}</h1>
            <p className="text-xs text-[#5F6F52]">{t('flowerIntel.farmsSubtitle', 'Save your plots with optional location to jump straight into fertilizer calculations and health tracking.')}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(v => !v)}
          className="px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('flowerIntel.addFarmBtn', 'Add Farm Plot')}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white rounded-3xl border border-[#C8E6C9] p-5 shadow-sm flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              placeholder={t('flowerIntel.farmNamePlaceholder', 'Plot / Farm Name * (e.g., East Jasmine Plot)')}
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            />
            <select
              value={flowerCropId}
              onChange={(e) => setFlowerCropId(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            >
              <option value="">{t('flowerIntel.selectCropOpt', 'Select Flower Crop (Optional)')}</option>
              {crops.map(c => <option key={c.id} value={c.id}>{c.common_name_en}</option>)}
            </select>
          </div>

          <LocationPicker value={loc} onChange={setLoc} />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <input
              required
              type="number"
              step="0.01"
              min="0.01"
              value={areaValue}
              onChange={(e) => setAreaValue(e.target.value)}
              placeholder="Area"
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            />
            <select value={areaUnit} onChange={(e) => setAreaUnit(e.target.value)} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
              <option value="acres">Acres</option>
              <option value="cents">Cents</option>
              <option value="hectares">Hectares</option>
              <option value="sqft">Sq. Ft.</option>
            </select>
            <input
              value={soilType}
              onChange={(e) => setSoilType(e.target.value)}
              placeholder="Soil type"
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs min-h-[42px]"
            />
            <input
              type="number"
              step="0.1"
              min="3"
              max="10"
              value={soilPh}
              onChange={(e) => setSoilPh(e.target.value)}
              placeholder="Soil pH"
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs min-h-[42px]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={irrigationType} onChange={(e) => setIrrigationType(e.target.value)} className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]">
              <option value="drip">Drip Irrigation</option>
              <option value="basin">Basin / Furrow</option>
              <option value="rainfed">Rainfed</option>
              <option value="protected_drip">Polyhouse Drip</option>
            </select>
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="sm:col-span-2 px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs min-h-[42px]"
            />
          </div>

          <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-xl bg-[#2E7D32] text-white text-xs font-extrabold w-fit cursor-pointer disabled:opacity-50">
            {saving ? t('common.loading', 'Saving...') : t('common.save', 'Save Farm Plot')}
          </button>
        </form>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[#2E7D32] font-bold text-sm">
          <RefreshCw className="w-5 h-5 animate-spin" /> {t('common.loading', 'Loading...')}
        </div>
      ) : farms.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-sm text-gray-500">
          {t('flowerIntel.noFarmsYet', 'No flower farm plots saved yet. Add one above to organize your plots.')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {farms.map(f => (
            <div key={f.id} className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#1B4332]">{f.farm_name}</h2>
                  <p className="text-xs text-[#2E7D32] font-bold">
                    {f.crop_name || t('flowerIntel.generalCrop', 'General Plot')} • {f.area_value} {f.area_unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(f.id)}
                  className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-gray-600">
                {[f.district_name, f.state_name].filter(Boolean).join(', ') || t('flowerIntel.noLocationSet', 'Location optional / not set')}
              </p>
              <div className="flex flex-wrap gap-2 text-[11px] text-gray-700">
                {f.soil_type && <span className="px-2 py-0.5 rounded bg-gray-100">{f.soil_type}</span>}
                {f.soil_ph && <span className="px-2 py-0.5 rounded bg-gray-100">pH {f.soil_ph}</span>}
                {f.irrigation_type && <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-900">{f.irrigation_type}</span>}
              </div>
              <div className="mt-auto pt-2 border-t border-gray-100 flex flex-wrap gap-2 text-xs">
                <Link
                  to={`/flower-intelligence/calculator?cropId=${encodeURIComponent(f.flower_crop_id || '')}&area=${encodeURIComponent(f.area_value)}&unit=${encodeURIComponent(f.area_unit)}`}
                  className="px-3 py-1.5 rounded-lg bg-[#E8F5E9] text-[#1B4332] font-bold inline-flex items-center gap-1"
                >
                  <Calculator className="w-3.5 h-3.5" /> {t('flowerIntel.openCalculator', 'Calculator')}
                </Link>
                <Link
                  to={`/flower-intelligence/diagnose?plant=${encodeURIComponent(f.crop_name || '')}&cropId=${encodeURIComponent(f.flower_crop_id || '')}`}
                  className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-900 font-bold inline-flex items-center gap-1"
                >
                  <Stethoscope className="w-3.5 h-3.5" /> {t('flowerIntel.navDiagnose', 'Diagnose')}
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
