import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import {
  Store, User, MapPin, Phone, Mail, ShoppingBag, Search, Filter,
  RefreshCw, MessageSquare, ExternalLink, Calendar, CheckCircle2,
  DollarSign, Package, AlertCircle, X, ChevronRight, Eye, ShieldCheck,
  TrendingUp, Grid, List, Sparkles, LogOut, ArrowUpDown, ChevronDown
} from 'lucide-react';

export default function BuyerDashboard() {
  const { user, token, logout } = useAuth();
  const { t } = useI18n();

  // State
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'price_asc' | 'price_desc' | 'qty_desc'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Modals
  const [selectedCropDetails, setSelectedCropDetails] = useState(null);
  const [inquiryCrop, setInquiryCrop] = useState(null);
  const [inquiryPhone, setInquiryPhone] = useState(user?.phone || '');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySending, setInquirySending] = useState(false);

  // Standard district options
  const districtsList = [
    'Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur',
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 
    'Malappuram', 'Kozhikode', 'Kannur', 'Kasaragod'
  ];

  // Fetch real crops data from database
  const loadLiveCrops = async (isManualRefresh = false) => {
    if (isManualRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');

    try {
      const filterParams = {};
      if (selectedLocation) filterParams.location = selectedLocation;
      if (minPrice) filterParams.minPrice = minPrice;
      if (maxPrice) filterParams.maxPrice = maxPrice;
      if (user && (user.id || user._id)) filterParams.excludeSellerId = user.id || user._id;

      const res = await api.getCrops(filterParams);
      if (res && res.success) {
        setCrops(res.data || []);
      } else {
        setError(res?.message || 'Unable to retrieve marketplace listings.');
      }
    } catch (err) {
      console.error('loadLiveCrops error:', err);
      setError('Connection to backend failed. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLiveCrops();
  }, [selectedLocation, minPrice, maxPrice]);

  // Derived filtered & sorted crops
  const filteredCrops = useMemo(() => {
    const currentUserId = String(user?.id || user?._id || '');
    const currentUserName = (user?.fullName || user?.name || '').toLowerCase().trim();

    return crops
      .filter((crop) => {
        if (!crop) return false;
        // Exclude crops added by the logged-in user
        if (user) {
          if (crop.sellerId && String(crop.sellerId) === currentUserId) return false;
          if (crop.sellerName && currentUserName && crop.sellerName.toLowerCase().trim() === currentUserName) return false;
        }
        // Search query across crop name, location, and seller name
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const nameMatch = crop.cropName?.toLowerCase().includes(q);
          const locMatch = crop.location?.toLowerCase().includes(q);
          const sellerMatch = crop.sellerName?.toLowerCase().includes(q);
          if (!nameMatch && !locMatch && !sellerMatch) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price_asc') {
          return (Number(a.price) || 0) - (Number(b.price) || 0);
        }
        if (sortBy === 'price_desc') {
          return (Number(b.price) || 0) - (Number(a.price) || 0);
        }
        if (sortBy === 'qty_desc') {
          return (Number(b.quantity) || 0) - (Number(a.quantity) || 0);
        }
        // default newest
        return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      });
  }, [crops, searchQuery, sortBy]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const totalListings = filteredCrops.length;
    const totalKg = filteredCrops.reduce((sum, c) => sum + (Number(c.quantity) || 0), 0);
    const uniqueDistricts = new Set(filteredCrops.map(c => c.location).filter(Boolean)).size;
    const avgPrice = totalListings > 0
      ? Math.round(filteredCrops.reduce((sum, c) => sum + (Number(c.price) || 0), 0) / totalListings)
      : 0;

    return { totalListings, totalKg, uniqueDistricts, avgPrice };
  }, [filteredCrops]);

  // Helper for WhatsApp click-to-chat
  const openWhatsAppChat = (crop) => {
    const rawNumber = crop.whatsapp || crop.phone || '';
    const cleanNumber = rawNumber.replace(/\D/g, '');
    if (!cleanNumber) {
      alert('Farmer contact phone or WhatsApp is not provided for this listing.');
      return;
    }
    const fullNumber = cleanNumber.length === 10 ? '91' + cleanNumber : cleanNumber;
    const estimatedTotal = (Number(crop.quantity) || 0) * (Number(crop.price) || 0);
    
    const message = `Hello ${crop.sellerName || 'Farmer'}, I am contacting you from AgriSaarthi AI as a verified Market Storekeeper.\n\n` +
      `I am interested in procuring your listed crop harvest:\n` +
      `• Crop: ${crop.cropName}\n` +
      `• Available Quantity: ${crop.quantity} ${crop.unit || 'KG'}\n` +
      `• Price: ₹${crop.price} / ${crop.unit || 'KG'}\n` +
      `• Total Estimated Value: ₹${estimatedTotal.toLocaleString('en-IN')}\n` +
      `• Working Place: ${crop.location || 'N/A'}\n\n` +
      `Shop Name: ${user?.shopName || 'Storekeeper'}\n` +
      `Buyer Contact: ${user?.phone || 'N/A'}\n\n` +
      `Please let me know if this crop batch is ready for pickup or dispatch.`;

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${fullNumber}?text=${encoded}`, '_blank');
  };

  // Helper to open telephone dialer
  const openPhoneCall = (phoneNumber) => {
    if (!phoneNumber) {
      alert('Farmer contact phone is not available.');
      return;
    }
    window.location.href = `tel:${phoneNumber}`;
  };

  // Handle direct inquiry form submission
  const handleSubmitInquiry = async (e) => {
    e.preventDefault();
    if (!inquiryCrop) return;
    setInquirySending(true);

    try {
      const res = await api.expressInterest(
        inquiryCrop.id || inquiryCrop._id,
        {
          buyerPhone: inquiryPhone,
          message: inquiryMessage || `I am interested in purchasing ${inquiryCrop.quantity} ${inquiryCrop.unit || 'KG'} of ${inquiryCrop.cropName}.`
        },
        token
      );

      if (res && res.success) {
        setSuccess(`Your inquiry for "${inquiryCrop.cropName}" has been successfully sent to farmer ${inquiryCrop.sellerName || ''}!`);
        setInquiryCrop(null);
        setInquiryMessage('');
        setTimeout(() => setSuccess(''), 4000);
      } else {
        alert(res?.message || 'Failed to submit interest. Please try again or use direct WhatsApp/Call.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error while sending inquiry.');
    } finally {
      setInquirySending(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto pb-12 font-sans text-[#1B4332]">
      
      {/* 1. Header Banner & Storekeeper Identity */}
      <div className="bg-gradient-to-r from-[#1B4332] via-[#2D6A4F] to-[#40916C] rounded-3xl p-6 md:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold tracking-wide w-fit">
              <Store className="w-3.5 h-3.5 text-emerald-300" />
              <span>MARKET STOREKEEPER & BUYER PORTAL</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Farmer Direct Marketplace
            </h1>
            <p className="text-xs md:text-sm text-emerald-100 max-w-2xl leading-relaxed">
              Explore freshly harvested crops posted directly by registered farmers across regional mandis. Negotiate, reserve, and procure harvest quantities in real time.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => loadLiveCrops(true)}
              disabled={refreshing}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white flex items-center gap-2 transition backdrop-blur-md cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? 'Refreshing...' : 'Sync Listings'}</span>
            </button>
            <button
              onClick={logout}
              className="px-4 py-2.5 rounded-xl bg-rose-500/80 hover:bg-rose-600 border border-rose-400 text-xs font-bold text-white flex items-center gap-2 transition shadow-sm cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* 2. Buyer Profile Card Inside Header Bar */}
        <div className="mt-6 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="bg-white/10 rounded-2xl p-3.5 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Store className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[10px] text-emerald-200 font-bold uppercase tracking-wider">Shop Name</div>
              <div className="font-extrabold truncate text-white">{user?.shopName || 'Registered Store'}</div>
            </div>
          </div>

          <div className="bg-white/10 rounded-2xl p-3.5 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <User className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[10px] text-emerald-200 font-bold uppercase tracking-wider">Storekeeper</div>
              <div className="font-extrabold truncate text-white">{user?.fullName || user?.username || 'Buyer'}</div>
            </div>
          </div>

          <div className="bg-white/10 rounded-2xl p-3.5 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[10px] text-emerald-200 font-bold uppercase tracking-wider">Shop Location</div>
              <div className="font-extrabold truncate text-white">
                {user?.shopLocation || user?.shopAddress || user?.district || 'Market Yard'}
              </div>
            </div>
          </div>

          <div className="bg-white/10 rounded-2xl p-3.5 backdrop-blur-md border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5 text-emerald-200" />
            </div>
            <div className="overflow-hidden">
              <div className="text-[10px] text-emerald-200 font-bold uppercase tracking-wider">Contact Phone</div>
              <div className="font-extrabold truncate text-white">{user?.phone || user?.email || 'N/A'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Notifications / Alerts */}
      {error && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-[#FFEBEE] border border-[#FFCDD2] text-[#D32F2F] text-xs font-semibold shadow-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2.5 p-4 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#1B5E20] text-xs font-semibold shadow-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2E7D32]" />
          <span>{success}</span>
        </div>
      )}

      {/* 3. Summary Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-[#5F6F52] uppercase tracking-wider">Available Crops</div>
            <div className="text-2xl font-black text-[#1B4332] mt-0.5">{metrics.totalListings}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#2E7D32] flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-[#5F6F52] uppercase tracking-wider">Total Quantity</div>
            <div className="text-2xl font-black text-[#1B4332] mt-0.5">{metrics.totalKg.toLocaleString('en-IN')} <span className="text-xs font-bold text-[#5F6F52]">KG</span></div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <ShoppingBag className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-[#5F6F52] uppercase tracking-wider">Active Mandis</div>
            <div className="text-2xl font-black text-[#1B4332] mt-0.5">{metrics.uniqueDistricts}</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <MapPin className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#E5E7EB] shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold text-[#5F6F52] uppercase tracking-wider">Average Price</div>
            <div className="text-2xl font-black text-[#1B4332] mt-0.5">₹{metrics.avgPrice} <span className="text-xs font-bold text-[#5F6F52]">/ KG</span></div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 4. Search, Filter & View Controls */}
      <div className="bg-white rounded-2xl p-4 md:p-5 border border-[#E5E7EB] shadow-sm flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by crop name (e.g. Tomato, Coconut, Paddy), farmer name, or location..."
              className="w-full h-11 pl-11 pr-4 bg-slate-50 border border-[#E5E7EB] rounded-xl text-xs font-medium focus:outline-none focus:border-[#2E7D32] focus:bg-white transition-all shadow-inner"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Controls: Sort & Layout Toggle */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-11 pl-3 pr-8 bg-slate-50 border border-[#E5E7EB] rounded-xl text-xs font-bold text-[#1B4332] focus:outline-none focus:border-[#2E7D32] appearance-none cursor-pointer"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="qty_desc">Quantity: High to Low</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
            </div>

            {/* Grid / Table Toggle */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-gray-200">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  viewMode === 'grid' ? 'bg-white text-[#2E7D32] shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
                title="Grid Card View"
              >
                <Grid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                  viewMode === 'table' ? 'bg-white text-[#2E7D32] shadow-sm' : 'text-gray-500 hover:text-gray-900'
                }`}
                title="Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Row */}
        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-gray-100 text-xs font-semibold">
          <div className="flex items-center gap-1.5 text-[#5F6F52] font-bold">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          {/* Working Place / Location Selector */}
          <div className="relative">
            <select
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="h-9 pl-3 pr-8 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#1B4332] focus:outline-none focus:border-[#2E7D32] appearance-none cursor-pointer"
            >
              <option value="">All Locations / Working Places</option>
              {districtsList.map(dist => (
                <option key={dist} value={dist}>{dist}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>

          {/* Price Range */}
          <div className="flex items-center gap-2">
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[11px]">₹</span>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min Price"
                className="w-24 h-9 pl-6 pr-2 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#1B4332] focus:outline-none focus:border-[#2E7D32]"
              />
            </div>
            <span className="text-gray-400">-</span>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-[11px]">₹</span>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max Price"
                className="w-24 h-9 pl-6 pr-2 bg-white border border-[#E5E7EB] rounded-xl text-xs text-[#1B4332] focus:outline-none focus:border-[#2E7D32]"
              />
            </div>
          </div>

          {(selectedLocation || minPrice || maxPrice || searchQuery) && (
            <button
              onClick={() => {
                setSelectedLocation('');
                setMinPrice('');
                setMaxPrice('');
                setSearchQuery('');
              }}
              className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold transition cursor-pointer ml-auto"
            >
              Clear All Filters
            </button>
          )}
        </div>
      </div>

      {/* 5. Product Listings Section */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 bg-white rounded-3xl border border-gray-100">
          <div className="w-10 h-10 border-4 border-emerald-200 border-t-[#2E7D32] rounded-full animate-spin" />
          <p className="text-xs font-bold text-[#5F6F52]">Loading registered farmer product listings...</p>
        </div>
      ) : filteredCrops.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center bg-white rounded-3xl border border-gray-100 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-emerald-50 text-[#2E7D32] flex items-center justify-center mb-4">
            <Package className="w-8 h-8" />
          </div>
          <h3 className="text-base font-extrabold text-[#1B4332]">No Crop Harvests Found</h3>
          <p className="text-xs text-[#5F6F52] max-w-md mt-1 mb-6 leading-relaxed">
            {searchQuery || selectedLocation || minPrice || maxPrice
              ? 'No farmer listings match your active search or filters. Try adjusting your filters or resetting them.'
              : 'There are currently no active crop harvests listed for sale by farmers in the database.'}
          </p>
          {(searchQuery || selectedLocation || minPrice || maxPrice) && (
            <button
              onClick={() => {
                setSelectedLocation('');
                setMinPrice('');
                setMaxPrice('');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-bold shadow-md hover:bg-[#1B5E20] transition cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARD VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCrops.map((crop) => {
            const id = crop.id || crop._id;
            const quantity = Number(crop.quantity) || 0;
            const price = Number(crop.price) || 0;
            const totalAmount = crop.totalAmount || (quantity * price);
            const status = crop.status || 'available';
            const listingDate = crop.createdAt 
              ? new Date(crop.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
              : 'Recent';

            return (
              <div
                key={id}
                className="bg-white rounded-3xl border border-[#E5E7EB] hover:border-[#2E7D32]/40 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                {/* Product Image & Badges */}
                <div className="relative h-48 bg-slate-100 overflow-hidden">
                  {crop.image ? (
                    <img
                      src={crop.image}
                      alt={crop.cropName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100 text-[#2E7D32]">
                      <Package className="w-12 h-12 opacity-40 mb-1" />
                      <span className="text-[11px] font-bold text-emerald-800/60 uppercase tracking-wider">Crop Harvest</span>
                    </div>
                  )}

                  {/* Status Badge */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-md shadow-sm bg-emerald-500/90 text-white">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    <span>{status === 'available' ? 'Available for Sale' : status}</span>
                  </div>

                  {/* Listing Date Badge */}
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-xl text-[10px] font-bold bg-black/60 text-white backdrop-blur-md flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    <span>{listingDate}</span>
                  </div>

                  {/* Quick Detail View Button */}
                  <button
                    onClick={() => setSelectedCropDetails(crop)}
                    className="absolute bottom-3 right-3 p-2 rounded-xl bg-white/90 hover:bg-white text-gray-800 shadow-md backdrop-blur-md transition-all hover:scale-110 cursor-pointer"
                    title="View Full Product Details"
                  >
                    <Eye className="w-4 h-4 text-[#2E7D32]" />
                  </button>
                </div>

                {/* Content Details */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex flex-col gap-3">
                    
                    {/* Crop Name & Location */}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-lg font-black text-[#1B4332] tracking-tight truncate">
                          {crop.cropName}
                        </h3>
                        <span className="text-xs font-bold text-[#2E7D32] bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 shrink-0">
                          ₹{price} / {crop.unit || 'KG'}
                        </span>
                      </div>

                      {/* Working Place */}
                      <div className="flex items-center gap-1.5 text-xs text-[#5F6F52] mt-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#2E7D32] shrink-0" />
                        <span className="font-semibold text-[#1B4332]">{crop.location || 'Regional Mandi'}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-bold uppercase">
                          Working Place
                        </span>
                      </div>
                    </div>

                    {/* Numeric Information: Quantity, Amount Per KG, Total Estimated Amount */}
                    <div className="bg-[#F8FFF5] rounded-2xl p-3 border border-[#E8F5E9] grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-[10px] font-bold text-[#5F6F52] uppercase tracking-wider">Available Quantity</div>
                        <div className="text-sm font-black text-[#1B4332] mt-0.5">
                          {quantity.toLocaleString('en-IN')} <span className="text-xs font-bold text-[#2E7D32]">{crop.unit || 'KG'}</span>
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] font-bold text-[#5F6F52] uppercase tracking-wider">Total Value</div>
                        <div className="text-sm font-black text-[#2E7D32] mt-0.5">
                          ₹{totalAmount.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Farmer Contact Details */}
                    <div className="rounded-xl border border-dashed border-gray-200 p-3 flex flex-col gap-1.5 text-xs bg-slate-50/50">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Farmer Contact</span>
                        <span className="text-[11px] font-bold text-[#1B4332] flex items-center gap-1">
                          <User className="w-3 h-3 text-[#2E7D32]" />
                          {crop.sellerName || 'Registered Farmer'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-[#1B4332]">
                        <span className="text-gray-500 text-[11px]">Phone:</span>
                        <span className="font-mono font-bold">{crop.phone || 'Provided via Chat'}</span>
                      </div>

                      {crop.whatsapp && (
                        <div className="flex items-center justify-between text-xs text-[#1B4332]">
                          <span className="text-gray-500 text-[11px]">WhatsApp:</span>
                          <span className="font-mono font-bold text-emerald-700">{crop.whatsapp}</span>
                        </div>
                      )}
                    </div>

                    {crop.description && (
                      <p className="text-xs text-gray-600 line-clamp-2 italic bg-white">
                        "{crop.description}"
                      </p>
                    )}
                  </div>

                  {/* Action Buttons: WhatsApp Chat, Direct Phone, Inquire Modal */}
                  <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
                    <div className="grid grid-cols-2 gap-2">
                      {/* WhatsApp Button */}
                      <button
                        onClick={() => openWhatsAppChat(crop)}
                        className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition hover:shadow cursor-pointer"
                        title="Chat on WhatsApp"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </button>

                      {/* Direct Phone Call */}
                      <button
                        onClick={() => openPhoneCall(crop.phone || crop.whatsapp)}
                        className="h-10 rounded-xl bg-white border border-[#2E7D32] hover:bg-emerald-50 text-[#2E7D32] font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                        title="Call Farmer Directly"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>Call Farmer</span>
                      </button>
                    </div>

                    {/* Express Inquiry / Message */}
                    <button
                      onClick={() => {
                        setInquiryCrop(crop);
                        setInquiryMessage(`Hello ${crop.sellerName || 'Farmer'}, I am interested in purchasing your ${crop.quantity} ${crop.unit || 'KG'} of ${crop.cropName} at ₹${crop.price}/${crop.unit || 'KG'}. Please contact me.`);
                      }}
                      className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-gray-700 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-gray-500" />
                      <span>Send Procurement Inquiry</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-3xl border border-[#E5E7EB] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-200 text-[#5F6F52] uppercase font-bold text-[10px] tracking-wider">
                  <th className="py-3.5 px-4">Crop / Product</th>
                  <th className="py-3.5 px-4">Working Place</th>
                  <th className="py-3.5 px-4">Available KG</th>
                  <th className="py-3.5 px-4">Price / KG</th>
                  <th className="py-3.5 px-4">Total Value</th>
                  <th className="py-3.5 px-4">Farmer Contacts</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {filteredCrops.map((crop) => {
                  const id = crop.id || crop._id;
                  const quantity = Number(crop.quantity) || 0;
                  const price = Number(crop.price) || 0;
                  const totalAmount = crop.totalAmount || (quantity * price);

                  return (
                    <tr key={id} className="hover:bg-emerald-50/40 transition">
                      {/* Product Name & Thumbnail */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-gray-200">
                            {crop.image ? (
                              <img src={crop.image} alt={crop.cropName} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#2E7D32]">
                                <Package className="w-5 h-5 opacity-40" />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-extrabold text-[#1B4332] text-xs">{crop.cropName}</div>
                            <div className="text-[10px] text-gray-500">
                              {crop.createdAt ? new Date(crop.createdAt).toLocaleDateString() : 'Active'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Working Place */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1 text-[#1B4332] font-semibold">
                          <MapPin className="w-3.5 h-3.5 text-[#2E7D32]" />
                          <span>{crop.location || 'Regional Mandi'}</span>
                        </div>
                      </td>

                      {/* Quantity */}
                      <td className="py-3.5 px-4 font-black text-[#1B4332]">
                        {quantity.toLocaleString('en-IN')} <span className="text-[10px] text-gray-500 font-bold">{crop.unit || 'KG'}</span>
                      </td>

                      {/* Price / KG */}
                      <td className="py-3.5 px-4 font-black text-[#2E7D32]">
                        ₹{price}
                      </td>

                      {/* Total Value */}
                      <td className="py-3.5 px-4 font-black text-[#1B4332]">
                        ₹{totalAmount.toLocaleString('en-IN')}
                      </td>

                      {/* Farmer Contact Details */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-bold text-[#1B4332]">{crop.sellerName || 'Farmer'}</span>
                          <span className="font-mono text-[11px] text-gray-600">{crop.phone || 'N/A'}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          Available
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openWhatsAppChat(crop)}
                            className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer"
                            title="WhatsApp Chat"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => openPhoneCall(crop.phone || crop.whatsapp)}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-gray-700 transition cursor-pointer"
                            title="Call Phone"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#2E7D32]" />
                          </button>
                          <button
                            onClick={() => setSelectedCropDetails(crop)}
                            className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-gray-700 transition cursor-pointer"
                            title="View Full Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. Product Details Modal */}
      {selectedCropDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-[28px] max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 flex flex-col gap-6 relative shadow-2xl">
            <button
              onClick={() => setSelectedCropDetails(null)}
              className="absolute right-5 top-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-gray-600 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-emerald-800 mb-2">
                <CheckCircle2 className="w-3 h-3 text-[#2E7D32]" />
                Direct Farmer Harvest
              </div>
              <h2 className="text-2xl font-black text-[#1B4332]">{selectedCropDetails.cropName}</h2>
              <div className="flex items-center gap-1 text-xs text-[#5F6F52] mt-1 font-semibold">
                <MapPin className="w-3.5 h-3.5 text-[#2E7D32]" />
                <span>Working Place: {selectedCropDetails.location || 'Local Regional Mandi'}</span>
              </div>
            </div>

            {/* Product Image */}
            <div className="w-full h-56 bg-slate-100 rounded-2xl overflow-hidden border border-gray-200">
              {selectedCropDetails.image ? (
                <img
                  src={selectedCropDetails.image}
                  alt={selectedCropDetails.cropName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-emerald-50 text-[#2E7D32]">
                  <Package className="w-16 h-16 opacity-30 mb-2" />
                  <span className="text-xs font-bold text-emerald-800/60 uppercase">Crop Harvest Image</span>
                </div>
              )}
            </div>

            {/* Financial & Quantity Overview */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#F8FFF5] p-4 rounded-2xl border border-emerald-100 text-center">
              <div>
                <div className="text-[10px] font-bold uppercase text-[#5F6F52]">Quantity</div>
                <div className="text-lg font-black text-[#1B4332] mt-0.5">
                  {selectedCropDetails.quantity} <span className="text-xs font-bold">{selectedCropDetails.unit || 'KG'}</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-[#5F6F52]">Price / KG</div>
                <div className="text-lg font-black text-[#2E7D32] mt-0.5">
                  ₹{selectedCropDetails.price}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-[#5F6F52]">Total Amount</div>
                <div className="text-lg font-black text-[#1B4332] mt-0.5">
                  ₹{((Number(selectedCropDetails.quantity) || 0) * (Number(selectedCropDetails.price) || 0)).toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            {/* Farmer Contact Details */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-gray-200 flex flex-col gap-2.5 text-xs">
              <div className="font-bold text-[#1B4332] flex items-center justify-between">
                <span>Farmer Information</span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                  Verified Seller
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Seller Name:</span>
                <span className="font-bold text-[#1B4332]">{selectedCropDetails.sellerName || 'Farmer'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Contact Number:</span>
                <span className="font-mono font-bold text-[#1B4332]">{selectedCropDetails.phone || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">WhatsApp:</span>
                <span className="font-mono font-bold text-emerald-800">{selectedCropDetails.whatsapp || selectedCropDetails.phone || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Working Place / Location:</span>
                <span className="font-bold text-[#1B4332]">{selectedCropDetails.location || 'Local Yard'}</span>
              </div>
            </div>

            {selectedCropDetails.description && (
              <div className="text-xs text-gray-700">
                <div className="font-bold text-[#1B4332] mb-1">Farmer's Description & Notes:</div>
                <p className="bg-slate-50 p-3 rounded-xl border border-gray-200 italic leading-relaxed">
                  "{selectedCropDetails.description}"
                </p>
              </div>
            )}

            {/* Direct Connect Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => {
                  openWhatsAppChat(selectedCropDetails);
                  setSelectedCropDetails(null);
                }}
                className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                <span>WhatsApp Farmer</span>
              </button>

              <button
                onClick={() => {
                  openPhoneCall(selectedCropDetails.phone || selectedCropDetails.whatsapp);
                  setSelectedCropDetails(null);
                }}
                className="py-3 rounded-xl bg-white border border-[#2E7D32] hover:bg-emerald-50 text-[#2E7D32] font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <Phone className="w-4 h-4" />
                <span>Call Directly</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Procurement Inquiry Modal */}
      {inquiryCrop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-[28px] max-w-md w-full p-6 md:p-8 flex flex-col gap-5 relative shadow-2xl">
            <button
              onClick={() => setInquiryCrop(null)}
              className="absolute right-5 top-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-gray-600 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-xl font-extrabold text-[#1B4332]">Express Purchase Interest</h3>
              <p className="text-xs text-[#5F6F52] mt-1">
                Notify farmer <span className="font-bold text-[#1B4332]">{inquiryCrop.sellerName}</span> regarding {inquiryCrop.quantity} {inquiryCrop.unit || 'KG'} of {inquiryCrop.cropName}.
              </p>
            </div>

            <form onSubmit={handleSubmitInquiry} className="flex flex-col gap-4 text-xs font-semibold">
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] uppercase font-bold text-[#5F6F52]">Your Contact Phone Number</label>
                <input
                  type="tel"
                  value={inquiryPhone}
                  onChange={(e) => setInquiryPhone(e.target.value)}
                  placeholder="e.g. 9876543210"
                  required
                  className="w-full h-11 px-4 bg-white border border-gray-200 rounded-xl text-[#1B4332] focus:outline-none focus:border-[#2E7D32]"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] uppercase font-bold text-[#5F6F52]">Message / Purchase Terms</label>
                <textarea
                  rows={4}
                  value={inquiryMessage}
                  onChange={(e) => setInquiryMessage(e.target.value)}
                  placeholder="State your requested quantity, pickup timeline, or price offer..."
                  required
                  className="w-full p-3 bg-white border border-gray-200 rounded-xl text-[#1B4332] focus:outline-none focus:border-[#2E7D32] resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setInquiryCrop(null)}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inquirySending}
                  className="px-5 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-bold transition shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {inquirySending ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>{inquirySending ? 'Sending...' : 'Send Inquiry'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
