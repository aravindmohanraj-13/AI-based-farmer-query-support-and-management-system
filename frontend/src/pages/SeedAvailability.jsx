import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { KERALA_DISTRICTS } from '../data/keralaDistricts';
import { 
  Sprout, Search, Filter, Phone, CheckCircle2, AlertTriangle, 
  Building2, Store, MapPin, Tag, Plus, Edit2, Trash2, X, RefreshCw,
  ExternalLink, Info, ShieldCheck, Calendar, Globe, Award, Copy, Check
} from 'lucide-react';

export default function SeedAvailability() {
  const { user, token } = useAuth();
  const { t } = useI18n();

  const [seeds, setSeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('All');
  const [selectedSourceType, setSelectedSourceType] = useState('All');
  const [selectedCrop, setSelectedCrop] = useState('All');
  
  // Details Modal
  const [activeSeed, setActiveSeed] = useState(null);
  const [phoneCopied, setPhoneCopied] = useState(false);

  const [toastMessage, setToastMessage] = useState(null);

  // Debounce search input (400ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const fetchSeeds = async () => {
    setLoading(true);
    try {
      const res = await api.getSeeds({
        q: debouncedQuery,
        district: selectedDistrict !== 'All' ? selectedDistrict : '',
        sourceType: selectedSourceType !== 'All' ? selectedSourceType : '',
        crop: selectedCrop !== 'All' ? selectedCrop : ''
      });
      if (res.success && res.data) {
        setSeeds(res.data);
      } else {
        setSeeds([]);
      }
    } catch (err) {
      console.error('Error loading seeds:', err);
      setToastMessage({ type: 'error', text: 'Seed availability could not be retrieved. Please try again later.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeeds();
  }, [debouncedQuery, selectedDistrict, selectedSourceType, selectedCrop]);

  const showToast = (text, type = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Distinct crops list for quick filter across all available seeds
  const availableCrops = useMemo(() => {
    const set = new Set([
      'Paddy', 'Coconut', 'Vegetables', 'Banana', 'Pepper', 
      'Cardamom', 'Ginger', 'Tapioca', 'Arecanut', 'Pulses'
    ]);
    seeds.forEach(s => {
      if (s.cropName) set.add(s.cropName);
    });
    return Array.from(set).sort();
  }, [seeds]);

  // Real-time client-side filter ensuring instant UI updates on dropdown and tab clicks
  const displayedSeeds = useMemo(() => {
    return seeds.filter(seed => {
      // District filter
      if (selectedDistrict !== 'All') {
        const targetD = selectedDistrict.trim().toLowerCase();
        const sD = (seed.district || '').trim().toLowerCase();
        if (sD !== targetD) return false;
      }

      // Source Type filter (Government vs Private)
      if (selectedSourceType !== 'All') {
        const targetST = selectedSourceType.trim().toLowerCase();
        const sST = (seed.sourceType || '').trim().toLowerCase();
        if (sST !== targetST) return false;
      }

      // Crop filter
      if (selectedCrop !== 'All') {
        const targetC = selectedCrop.trim().toLowerCase();
        const sC = (seed.cropName || '').trim().toLowerCase();
        if (sC !== targetC) return false;
      }

      // Debounced search text
      if (debouncedQuery && debouncedQuery.trim()) {
        const q = debouncedQuery.trim().toLowerCase();
        const match =
          (seed.cropName || '').toLowerCase().includes(q) ||
          (seed.varietyName || '').toLowerCase().includes(q) ||
          (seed.sourceName || '').toLowerCase().includes(q) ||
          (seed.district || '').toLowerCase().includes(q) ||
          (seed.location || '').toLowerCase().includes(q) ||
          (seed.brand || '').toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [seeds, selectedDistrict, selectedSourceType, selectedCrop, debouncedQuery]);

  const copyPhoneNumber = (phone) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setPhoneCopied(true);
    showToast(`Contact number ${phone} copied to clipboard.`);
    setTimeout(() => setPhoneCopied(false), 3000);
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full pb-14 animate-fade-in">
      
      {/* Toast */}
      {toastMessage && (
        <div className={`fixed bottom-6 right-6 p-4 rounded-2xl shadow-2xl z-50 border flex items-center gap-3 animate-fade-in ${
          toastMessage.type === 'error' 
            ? 'bg-red-950/95 border-red-500/40 text-red-200' 
            : 'bg-emerald-950/95 border-emerald-500/40 text-emerald-200'
        }`}>
          {toastMessage.type === 'error' ? (
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          )}
          <span className="text-xs font-bold">{toastMessage.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#DCEFD9] pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shadow-sm">
              <Sprout className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
                <span>{t('seeds.title')}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-mono font-bold border border-emerald-200">
                  Kerala Official
                </span>
              </h1>
              <p className="text-slate-500 text-xs md:text-sm font-medium mt-0.5">
                {t('seeds.subtitle')}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchSeeds}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DCEFD9] text-slate-700 hover:text-[#2E7D32] hover:border-[#2E7D32] text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4 text-[#2E7D32]" />
            <span>{t('common.refresh')}</span>
          </button>
        </div>
      </div>

      {/* Search & Filters Card */}
      <div className="bg-white rounded-3xl border border-[#DCEFD9] p-5 shadow-sm flex flex-col gap-4">
        {/* Prominent Search Bar */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('seeds.searchPlaceholder')}
            className="w-full h-12 pl-12 pr-4 bg-[#F8FFF5] border border-[#DCEFD9] rounded-2xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-semibold">
          {/* District Filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#2E7D32]" /> {t('seeds.district')}
            </label>
            <select
              value={selectedDistrict}
              onChange={(e) => setSelectedDistrict(e.target.value)}
              className="h-10 px-3 bg-white border border-[#DCEFD9] rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#2E7D32]"
            >
              <option value="All">{t('seeds.allDistricts')}</option>
              {KERALA_DISTRICTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          {/* Source Type Filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold flex items-center gap-1">
              <Building2 className="w-3 h-3 text-[#2E7D32]" /> {t('seeds.sourceType')}
            </label>
            <div className="grid grid-cols-3 gap-1 bg-[#F8FFF5] p-1 border border-[#DCEFD9] rounded-xl">
              {['All', 'Government', 'Private'].map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedSourceType(type)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition text-center cursor-pointer ${
                    selectedSourceType === type
                      ? 'bg-[#2E7D32] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {type === 'All' ? t('common.all') : type === 'Government' ? t('seeds.governmentSource') : t('seeds.privateSource')}
                </button>
              ))}
            </div>
          </div>

          {/* Crop Filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-bold flex items-center gap-1">
              <Tag className="w-3 h-3 text-[#2E7D32]" /> {t('prices.crop')}
            </label>
            <select
              value={selectedCrop}
              onChange={(e) => setSelectedCrop(e.target.value)}
              className="h-10 px-3 bg-white border border-[#DCEFD9] rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#2E7D32]"
            >
              <option value="All">{t('seeds.allCrops')}</option>
              {availableCrops.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Advisory Notice */}
      <div className="p-3.5 bg-amber-50 border border-amber-200/80 rounded-2xl flex items-start gap-3 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <span className="font-bold">Agricultural Advisory:</span> Real-time seed inventory changes daily based on seasonal sowing. Always contact your local Krishi Bhavan or State Seed Farm to confirm batch availability before physical travel.
        </div>
      </div>

      {/* Results Header */}
      <div className="flex justify-between items-center px-1">
        <span className="text-xs font-mono font-bold text-slate-600 uppercase tracking-wider">
          Found {displayedSeeds.length} Seed Source{displayedSeeds.length !== 1 ? 's' : ''}
        </span>
        {(selectedDistrict !== 'All' || selectedSourceType !== 'All' || selectedCrop !== 'All' || searchQuery) && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedDistrict('All');
              setSelectedSourceType('All');
              setSelectedCrop('All');
            }}
            className="text-xs text-[#2E7D32] hover:underline font-bold cursor-pointer"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-10 h-10 rounded-full border-4 border-[#DCEFD9] border-t-[#2E7D32] animate-spin"></div>
          <span className="text-slate-500 font-mono text-xs uppercase tracking-widest">Searching verified seed sources...</span>
        </div>
      ) : displayedSeeds.length === 0 ? (
        <div className="bg-white border border-[#DCEFD9] rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-3 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-slate-50 border border-[#DCEFD9] flex items-center justify-center text-slate-400">
            <Sprout className="w-8 h-8" />
          </div>
          <h3 className="text-base font-extrabold text-slate-800">
            No seed sources found
          </h3>
          <p className="text-xs text-slate-500 max-w-md">
            {selectedDistrict !== 'All'
              ? `No ${selectedSourceType !== 'All' ? selectedSourceType.toLowerCase() : ''} seed sources found matching your criteria in ${selectedDistrict}. Try clearing filters or switching between Government and Private sources.`
              : 'Try clearing your filters or changing your search terms.'}
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedDistrict('All');
              setSelectedSourceType('All');
              setSelectedCrop('All');
            }}
            className="mt-2 px-5 py-2.5 rounded-xl bg-[#2E7D32] text-white text-xs font-bold hover:bg-[#1B5E20] transition cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayedSeeds.map((seed) => {
            const isGovt = seed.sourceType === 'Government';
            const isVerified = Boolean(seed.verified);
            const hasPhone = Boolean(seed.phone && seed.phone.trim().length >= 6);

            return (
              <div
                key={seed.id}
                onClick={() => setActiveSeed(seed)}
                className="bg-white rounded-3xl border border-[#DCEFD9] hover:border-[#2E7D32]/50 hover:shadow-lg transition-all duration-200 p-5 flex flex-col justify-between gap-4 cursor-pointer group"
              >
                {/* Top badges */}
                <div className="flex flex-col gap-2">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Sprout className="w-4 h-4 text-[#2E7D32]" />
                      <span className="group-hover:text-[#2E7D32] transition">{seed.cropName}</span>
                    </span>

                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                      isGovt 
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}>
                      {seed.sourceType}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-800 line-clamp-1">
                    {seed.varietyName || 'Standard Certified Variety'}
                  </h3>

                  <div className="text-[11px] text-slate-500 font-medium">
                    Type: <span className="text-slate-700 font-semibold">{seed.seedType || 'Certified Seed'}</span>
                  </div>
                </div>

                {/* Center / Location info */}
                <div className="bg-[#F8FFF5] p-3 rounded-2xl border border-[#DCEFD9] flex flex-col gap-1.5 text-xs">
                  <div className="font-bold text-slate-800 flex items-center gap-1.5 truncate">
                    {isGovt ? <Building2 className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" /> : <Store className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                    <span className="truncate">{seed.sourceName}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-500 text-[11px] truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{seed.location ? `${seed.location}, ` : ''}{seed.district}</span>
                  </div>

                  <div className="flex justify-between items-center pt-1 border-t border-[#DCEFD9]/70 text-[10px] font-mono">
                    <span className="text-slate-500 font-semibold">Availability:</span>
                    <span className="text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200/60">
                      Verify with source
                    </span>
                  </div>
                </div>

                {/* Bottom Verification & Actions */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  {/* Verification Badge */}
                  <div>
                    {isVerified ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>✓ Verified</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                        <span>⚠ Verification Required</span>
                      </span>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="flex items-center gap-1.5">
                    {hasPhone && (
                      <a
                        href={`tel:${seed.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
                        title={`Call ${seed.phone}`}
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveSeed(seed)}
                      className="px-4 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold transition shadow-sm flex items-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <span>View Details</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* VIEW SELLER DETAILS MODAL (PERFECTLY CENTERED MODAL) */}
      {/* ---------------------------------------------------- */}
      {activeSeed && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setActiveSeed(null)}
        >
          <div 
            className="relative w-full max-w-xl bg-white rounded-3xl border border-[#DCEFD9] p-6 sm:p-8 shadow-2xl text-slate-800 flex flex-col gap-5 text-xs max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex justify-between items-start border-b border-[#DCEFD9] pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shadow-xs shrink-0">
                  <Sprout className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900">{activeSeed.cropName}</h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase border ${
                      activeSeed.sourceType === 'Government'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-blue-100 text-blue-800 border-blue-300'
                    }`}>
                      {activeSeed.sourceType === 'Government' ? '🏛️ Official Government Hub' : '🏢 Licensed Private Seller'}
                    </span>
                  </div>
                  <p className="text-slate-600 font-bold text-sm mt-0.5">{activeSeed.varietyName}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSeed(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content Details */}
            <div className="flex flex-col gap-4 font-medium">
              {/* Quick Specs Grid */}
              <div className="grid grid-cols-2 gap-3 bg-[#F8FFF5] p-3.5 rounded-2xl border border-[#DCEFD9]">
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Seller Classification</span>
                  <span className="font-extrabold text-slate-900 text-xs">
                    {activeSeed.sourceType === 'Government' ? 'State Seed Farm / Krishi Bhavan' : 'Authorized Seed Distributor'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Certified Seed Class</span>
                  <span className="font-extrabold text-slate-900 text-xs">{activeSeed.seedType || 'Certified High-Yielding'}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">District</span>
                  <span className="font-extrabold text-slate-900 text-xs">{activeSeed.district} District</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block">Location / Taluk</span>
                  <span className="font-extrabold text-slate-900 text-xs">{activeSeed.location || 'Central Station'}</span>
                </div>
              </div>

              {/* Official Center / Agency */}
              <div>
                <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block mb-1">
                  Verified Seller / Center Name
                </span>
                <p className="font-extrabold text-slate-900 bg-slate-50 p-3 rounded-xl border border-[#DCEFD9] flex items-center gap-2 text-sm">
                  {activeSeed.sourceType === 'Government' ? (
                    <Building2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
                  ) : (
                    <Store className="w-4 h-4 text-blue-600 shrink-0" />
                  )}
                  <span>{activeSeed.sourceName}</span>
                </p>
              </div>

              {/* Full Address */}
              {activeSeed.address && (
                <div>
                  <span className="text-[10px] uppercase font-mono text-slate-500 font-bold block mb-1">
                    Official Facility Address
                  </span>
                  <p className="text-slate-800 bg-slate-50 p-3 rounded-xl border border-[#DCEFD9] leading-relaxed text-xs flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                    <span>{activeSeed.address}</span>
                  </p>
                </div>
              )}

              {/* Verification & Live Stock Banner */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <ShieldCheck className="w-5 h-5 text-[#2E7D32] shrink-0" />
                  <div>
                    <span className="font-bold text-emerald-900 block text-xs">Official Certified Source</span>
                    <span className="text-[10px] text-emerald-700 font-mono">Dept. of Agriculture Approved</span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 p-3 rounded-xl bg-blue-50 border border-blue-200">
                  <Award className="w-5 h-5 text-blue-600 shrink-0" />
                  <div>
                    <span className="font-bold text-blue-900 block text-xs">
                      {activeSeed.brand || (activeSeed.sourceType === 'Government' ? 'KAU / KSSDA Batch' : 'Govt. Licensed Dealer')}
                    </span>
                    <span className="text-[10px] text-blue-700 font-mono">Authentic Certified Lot</span>
                  </div>
                </div>
              </div>

              {/* Farmer Procurement Guide */}
              <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 text-amber-950 text-xs leading-relaxed space-y-1">
                <div className="flex items-center gap-1.5 font-extrabold text-amber-900 text-[11px] uppercase tracking-wide">
                  <Info className="w-3.5 h-3.5 text-amber-700" />
                  <span>Farmer Procurement Instructions</span>
                </div>
                <p className="text-[11px] text-amber-900">
                  {activeSeed.sourceType === 'Government'
                    ? '• For subsidized rates, present your Farmer ID / Aadhaar card at your Ward Krishi Bhavan or the Seed Farm direct sales counter.'
                    : '• Available directly across the counter at authorized store. Always verify certification tag and lot expiration date before purchase.'}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-wrap justify-between items-center gap-3 pt-3 border-t border-[#DCEFD9]">
              <button
                type="button"
                onClick={() => setActiveSeed(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition cursor-pointer"
              >
                Close
              </button>

              <div className="flex items-center gap-2">
                {activeSeed.phone && activeSeed.phone.trim().length >= 6 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => copyPhoneNumber(activeSeed.phone)}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition"
                      title="Copy Phone Number"
                    >
                      {phoneCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
                      <span>{phoneCopied ? 'Copied' : 'Copy'}</span>
                    </button>
                    <a
                      href={`tel:${activeSeed.phone}`}
                      className="px-5 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold flex items-center gap-2 shadow-sm cursor-pointer transition active:scale-95"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call {activeSeed.phone}</span>
                    </a>
                  </>
                ) : (
                  <span className="text-xs text-slate-500 italic">Contact via Local Krishi Bhavan</span>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
