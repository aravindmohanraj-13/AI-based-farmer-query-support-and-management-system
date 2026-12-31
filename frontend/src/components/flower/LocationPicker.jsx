import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useI18n } from '../../contexts/I18nContext';
import { MapPin, Search, X, Info } from 'lucide-react';

/**
 * Optional cascading South-India-first administrative location selector.
 * Supports: State -> District -> Taluk/Mandal -> Village/Town, plus name/PIN search.
 * Never blocks any feature when left blank.
 */
export default function LocationPicker({ value = {}, onChange }) {
  const { t } = useI18n();
  const [states, setStates] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [taluks, setTaluks] = useState([]);
  const [villages, setVillages] = useState([]);
  const [talukNote, setTalukNote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    let active = true;
    api.getLocationStates().then(res => {
      if (active && res?.success && Array.isArray(res.data)) {
        setStates(res.data);
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (!value.stateId) {
      setDistricts([]);
      setTaluks([]);
      setVillages([]);
      setTalukNote('');
      return;
    }
    api.getLocationDistricts(value.stateId).then(res => {
      if (active && res?.success && Array.isArray(res.data)) {
        setDistricts(res.data);
      }
    });
    return () => { active = false; };
  }, [value.stateId]);

  useEffect(() => {
    let active = true;
    if (!value.districtId) {
      setTaluks([]);
      setVillages([]);
      setTalukNote('');
      return;
    }
    api.getLocationTaluks(value.districtId).then(res => {
      if (!active) return;
      if (res?.success && Array.isArray(res.data)) {
        setTaluks(res.data);
        setTalukNote(res.note || '');
      } else {
        setTaluks([]);
        setTalukNote('');
      }
    });
    return () => { active = false; };
  }, [value.districtId]);

  useEffect(() => {
    let active = true;
    if (!value.talukId) {
      setVillages([]);
      return;
    }
    api.getLocationVillages(value.talukId).then(res => {
      if (active && res?.success && Array.isArray(res.data)) {
        setVillages(res.data);
      }
    });
    return () => { active = false; };
  }, [value.talukId]);

  const handleSearch = async (e) => {
    e?.preventDefault();
    const raw = searchQuery.trim();
    if (!raw) return;
    setSearching(true);
    const isPin = /^\d{6}$/.test(raw);
    const res = await api.searchLocations(isPin ? { pin: raw } : { q: raw });
    setSearching(false);
    if (res?.success) {
      setSearchResults(res.data || { states: [], districts: [], taluks: [], villages: [] });
    }
  };

  const handlePickState = (s) => {
    onChange({ stateId: s.id, districtId: '', talukId: '', villageId: '', stateName: s.name_en, districtName: '' });
    setSearchResults(null);
    setSearchQuery('');
  };

  const handlePickTaluk = (tl) => {
    onChange({
      stateId: tl.state_id,
      districtId: tl.district_id,
      talukId: tl.id,
      villageId: '',
      stateName: tl.state_name || '',
      districtName: tl.district_name || ''
    });
    setSearchResults(null);
    setSearchQuery('');
  };

  const handlePickDistrict = (d) => {
    onChange({ stateId: d.state_id, districtId: d.id, talukId: '', villageId: '', districtName: d.name_en, stateName: d.state_name || '' });
    setSearchResults(null);
    setSearchQuery('');
  };

  const handlePickVillage = (v) => {
    onChange({
      stateId: v.state_id,
      districtId: v.district_id,
      talukId: v.taluk_id,
      villageId: v.id,
      districtName: v.district_name || '',
      stateName: v.state_name || '',
      villageName: v.name_en
    });
    setSearchResults(null);
    setSearchQuery('');
  };

  const clearLocation = () => {
    onChange({ stateId: '', districtId: '', talukId: '', villageId: '', districtName: '', stateName: '', villageName: '' });
    setSearchResults(null);
    setSearchQuery('');
  };

  const hasSelection = Boolean(value.stateId || value.districtId);

  return (
    <div className="bg-green-50/50 border border-green-200/80 rounded-2xl p-4 flex flex-col gap-3 w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[#1B4332]">
          <MapPin className="w-4 h-4 text-[#2E7D32] shrink-0" />
          <span className="text-xs font-extrabold uppercase tracking-wider">
            {t('flowerIntel.locationTitle', 'Location (Optional)')}
          </span>
        </div>
        {hasSelection && (
          <button
            type="button"
            onClick={clearLocation}
            className="text-xs font-bold text-red-700 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{t('flowerIntel.clearLocation', 'Skip / Clear Location')}</span>
          </button>
        )}
      </div>

      {/* Quick Search by district, village or 6-digit PIN */}
      <form onSubmit={handleSearch} className="flex gap-2 w-full min-w-0">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('flowerIntel.locationSearchPlaceholder', 'Search state, district, taluk/mandal, village, town or 6-digit PIN...')}
            className="w-full min-w-0 pl-8 pr-3 py-2 rounded-xl border border-green-200 bg-white text-xs font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-green-500/20 min-h-[40px]"
          />
        </div>
        <button
          type="submit"
          disabled={searching || !searchQuery.trim()}
          className="px-4 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold min-h-[40px] shrink-0 cursor-pointer disabled:opacity-50"
        >
          {t('common.search', 'Search')}
        </button>
      </form>

      {searchResults && (
        <div className="bg-white border border-green-200 rounded-xl p-3 flex flex-col gap-2 max-h-56 overflow-y-auto text-xs">
          {!searchResults.states?.length && !searchResults.districts?.length && !searchResults.taluks?.length && !searchResults.villages?.length && (
            <span className="text-gray-500">{t('flowerIntel.noLocationMatch', 'No matching location found.')}</span>
          )}
          {searchResults.states?.map(s => (
            <button
              key={s.id}
              type="button"
              onClick={() => handlePickState(s)}
              className="text-left px-2.5 py-1.5 rounded-lg hover:bg-green-50 font-semibold text-[#1B4332] cursor-pointer"
            >
              {s.name_en} <span className="text-gray-500 font-normal">({t('flowerIntel.stateLabel', 'State / UT')})</span>
            </button>
          ))}
          {searchResults.districts?.map(d => (
            <button
              key={d.id}
              type="button"
              onClick={() => handlePickDistrict(d)}
              className="text-left px-2.5 py-1.5 rounded-lg hover:bg-green-50 font-semibold text-[#1B4332] cursor-pointer"
            >
              {d.name_en} <span className="text-gray-500 font-normal">({d.state_name || t('flowerIntel.districtLabel', 'District')})</span>
            </button>
          ))}
          {searchResults.taluks?.map(tl => (
            <button
              key={tl.id}
              type="button"
              onClick={() => handlePickTaluk(tl)}
              className="text-left px-2.5 py-1.5 rounded-lg hover:bg-green-50 font-semibold text-[#1B4332] cursor-pointer"
            >
              {tl.name_en} <span className="text-gray-500 font-normal">— {tl.unit_type === 'mandal' ? 'Mandal' : 'Taluk'}, {tl.district_name}, {tl.state_name}</span>
            </button>
          ))}
          {searchResults.villages?.map(v => (
            <button
              key={v.id}
              type="button"
              onClick={() => handlePickVillage(v)}
              className="text-left px-2.5 py-1.5 rounded-lg hover:bg-green-50 font-semibold text-[#1B4332] cursor-pointer"
            >
              {v.name_en} <span className="text-gray-500 font-normal">— {v.taluk_name}, {v.district_name} {v.pin_code ? `(${v.pin_code})` : ''}</span>
            </button>
          ))}
        </div>
      )}

      {/* Dependent Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 w-full min-w-0">
        <select
          aria-label={t('flowerIntel.stateLabel', 'State / UT')}
          value={value.stateId || ''}
          onChange={(e) => {
            const st = states.find(s => s.id === e.target.value);
            onChange({ stateId: e.target.value, districtId: '', talukId: '', villageId: '', stateName: st?.name_en || '', districtName: '' });
          }}
          className="w-full min-w-0 px-3 py-2 rounded-xl border border-green-200 bg-white text-xs font-bold text-gray-800 min-h-[42px]"
        >
          <option value="">{t('flowerIntel.selectState', 'All States (Optional)')}</option>
          {states.map(s => (
            <option key={s.id} value={s.id}>{s.name_en}</option>
          ))}
        </select>

        <select
          aria-label={t('flowerIntel.districtLabel', 'District')}
          value={value.districtId || ''}
          disabled={!value.stateId}
          onChange={(e) => {
            const d = districts.find(x => x.id === e.target.value);
            onChange({ ...value, districtId: e.target.value, talukId: '', villageId: '', districtName: d?.name_en || '' });
          }}
          className="w-full min-w-0 px-3 py-2 rounded-xl border border-green-200 bg-white text-xs font-bold text-gray-800 min-h-[42px] disabled:opacity-50"
        >
          <option value="">{t('flowerIntel.selectDistrict', 'Select District')}</option>
          {districts.map(d => (
            <option key={d.id} value={d.id}>{d.name_en}</option>
          ))}
        </select>

        <select
          aria-label={t('flowerIntel.talukLabel', 'Taluk / Mandal')}
          value={value.talukId || ''}
          disabled={!value.districtId || taluks.length === 0}
          onChange={(e) => onChange({ ...value, talukId: e.target.value, villageId: '' })}
          className="w-full min-w-0 px-3 py-2 rounded-xl border border-green-200 bg-white text-xs font-bold text-gray-800 min-h-[42px] disabled:opacity-50"
        >
          <option value="">{t('flowerIntel.selectTaluk', 'Taluk / Mandal')}</option>
          {taluks.map(tl => (
            <option key={tl.id} value={tl.id}>{tl.name_en}</option>
          ))}
        </select>

        <select
          aria-label={t('flowerIntel.villageLabel', 'Village / Town')}
          value={value.villageId || ''}
          disabled={!value.talukId || villages.length === 0}
          onChange={(e) => onChange({ ...value, villageId: e.target.value })}
          className="w-full min-w-0 px-3 py-2 rounded-xl border border-green-200 bg-white text-xs font-bold text-gray-800 min-h-[42px] disabled:opacity-50"
        >
          <option value="">{t('flowerIntel.selectVillage', 'Village / Town')}</option>
          {villages.map(v => (
            <option key={v.id} value={v.id}>{v.name_en}{v.pin_code ? ` (${v.pin_code})` : ''}</option>
          ))}
        </select>
      </div>

      {value.districtId && taluks.length === 0 && talukNote && (
        <div className="flex items-start gap-2 text-[11px] text-[#5F6F52] bg-white/70 border border-green-100 rounded-xl p-2.5">
          <Info className="w-3.5 h-3.5 text-[#2E7D32] shrink-0 mt-0.5" />
          <span>{talukNote}</span>
        </div>
      )}
    </div>
  );
}
