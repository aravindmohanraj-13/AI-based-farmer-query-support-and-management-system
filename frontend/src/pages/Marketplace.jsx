import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import {
  Phone, MessageSquare, Plus, Search, MapPin, Tag, RefreshCw,
  ShoppingBag, PlusCircle, Trash2, Edit, AlertCircle, Sparkles,
  CheckCircle2, X, User, Info, DollarSign, Calendar
} from 'lucide-react';

export default function Marketplace() {
  const { user, token } = useAuth();
  const { t } = useI18n();

  // Navigation tabs: 'buyer' or 'seller'
  const [activeTab, setActiveTab] = useState('buyer');

  // Listings data
  const [crops, setCrops] = useState([]);
  const [myCrops, setMyCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Cart State & Helper actions
  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('marketplace_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [showCart, setShowCart] = useState(false);

  useEffect(() => {
    localStorage.setItem('marketplace_cart', JSON.stringify(cart));
  }, [cart]);

  const addToCart = (cropItem) => {
    setCart(prevCart => {
      const existing = prevCart.find(item => item.id === (cropItem.id || cropItem._id));
      if (existing) {
        return prevCart.map(item =>
          item.id === (cropItem.id || cropItem._id)
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prevCart, {
        id: cropItem.id || cropItem._id,
        cropName: cropItem.cropName,
        price: cropItem.price,
        unit: cropItem.unit,
        location: cropItem.location,
        sellerName: cropItem.sellerName || 'Farmer',
        phone: cropItem.phone,
        whatsapp: cropItem.whatsapp,
        quantity: 1
      }];
    });
    setSuccess(`Added ${cropItem.cropName} to cart successfully!`);
    setTimeout(() => setSuccess(''), 3000);
  };

  const updateCartQuantity = (itemId, amount) => {
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.id === itemId) {
          const newQty = item.quantity + amount;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter(Boolean);
    });
  };

  const removeFromCart = (itemId) => {
    setCart(prevCart => prevCart.filter(item => item.id !== itemId));
  };

  const clearCart = () => {
    setCart([]);
  };

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;

    // Group cart items by seller phone/whatsapp
    const groups = {};
    cart.forEach(item => {
      // Use whatsapp number if available, fallback to phone
      const contact = item.whatsapp || item.phone || '';
      const cleanContact = contact.replace(/\D/g, '');
      if (!cleanContact) return;

      if (!groups[cleanContact]) {
        groups[cleanContact] = {
          sellerName: item.sellerName || 'Farmer',
          items: []
        };
      }
      groups[cleanContact].items.push(item);
    });

    const contactNumbers = Object.keys(groups);

    if (contactNumbers.length === 0) {
      setSuccess('Order placed successfully! (No seller contact info available)');
      setCart([]);
      setTimeout(() => {
        setSuccess('');
        setShowCart(false);
      }, 3000);
      return;
    }

    // Trigger WhatsApp composition for each dealer group
    contactNumbers.forEach((num) => {
      const group = groups[num];
      let phoneWithCountry = num;
      if (phoneWithCountry.length === 10) {
        phoneWithCountry = '91' + phoneWithCountry;
      }

      // Build message
      let msg = `Hello ${group.sellerName}, I am placing an order for the following crop harvest list via AgriSaarthi:\n\n`;
      let grandTotal = 0;
      group.items.forEach(item => {
        const itemTotal = item.price * item.quantity;
        grandTotal += itemTotal;
        msg += `• Crop: ${item.cropName}\n  Qty: ${item.quantity} ${item.unit}\n  Price: ₹${item.price} / ${item.unit}\n  Subtotal: ₹${itemTotal}\n\n`;
      });
      msg += `Total Order Value: ₹${grandTotal}\n\n`;
      msg += `Please confirm availability. Thank you!`;

      const encodedText = encodeURIComponent(msg);
      const url = `https://wa.me/${phoneWithCountry}?text=${encodedText}`;

      // Open in a new window/tab
      window.open(url, '_blank');
    });

    setSuccess('Order placed! Opening WhatsApp chats for the dealers...');
    setCart([]);
    setTimeout(() => {
      setSuccess('');
      setShowCart(false);
    }, 3000);
  };

  // Buyer Filters
  const [searchCrop, setSearchCrop] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');

  // Add/Edit Crop Form Modal State
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingCrop, setEditingCrop] = useState(null);
  const [formCropName, setFormCropName] = useState('Coconut');
  const [formQuantity, setFormQuantity] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formUnit, setFormUnit] = useState('kg');
  const [formLocation, setFormLocation] = useState(user?.district || 'Kottayam');
  const [formDescription, setFormDescription] = useState('');
  const [formPhone, setFormPhone] = useState(user?.phone || '');
  const [formWhatsapp, setFormWhatsapp] = useState(user?.phone || '');
  const [formImageFile, setFormImageFile] = useState(null);
  const [formImagePreview, setFormImagePreview] = useState('');

  // AI Price Recommendation State
  const [aiPriceSuggestion, setAiPriceSuggestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  // Interest Modal State
  const [activeCropForInterest, setActiveCropForInterest] = useState(null);
  const [interestPhone, setInterestPhone] = useState(user?.phone || '');
  const [interestMessage, setInterestMessage] = useState('');
  const [interestSending, setInterestSending] = useState(false);

  // View Interests Modal State (for Seller)
  const [viewingInterestsForCrop, setViewingInterestsForCrop] = useState(null);

  // Standard crop choices
  const cropsList = [
    'Coconut', 'Paddy', 'Rubber', 'Banana', 'Pepper', 'Cardamom', 'Coffee', 'Tea',
    'Ginger', 'Turmeric', 'Arecanut', 'Cashew', 'Cocoa', 'Tapioca', 'Jackfruit',
    'Mango', 'Pineapple', 'Nutmeg', 'Vanilla', 'Onion', 'Tomato', 'Brinjal',
    'Okra', 'Chilli', 'Cabbage', 'Cauliflower', 'Cucumber', 'Bitter Gourd'
  ];

  const districtsList = [
    'Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur',
    'Thiruvananthapuram', 'Kollam', 'Pathanamthitta', 'Alappuzha', 
    'Malappuram', 'Kozhikode', 'Kannur', 'Kasaragod'
  ];

  // AI Crop Recommendations (Simulated)
  const recommendedCrops = [
    { name: 'Rubber', reason: 'Highest market value growth in Palakkad right now.', trend: '+12%' },
    { name: 'Coconut', reason: 'High steady demand matching current local buyer needs.', trend: 'Stable' },
    { name: 'Pepper', reason: 'Shortage in local yards has driven prices up by 8%.', trend: '+8%' }
  ];

  const getTranslatedCrop = (c) => {
    if (!c) return '';
    const k = c.toLowerCase();
    return t(`crops.${k}`) || c;
  };

  const getTranslatedDistrict = (d) => {
    if (!d) return '';
    const k = d.toLowerCase();
    return t(`districts.${k}`) || d;
  };

  const fetchCropsData = async () => {
    setLoading(true);
    setError('');
    try {
      // Load all crops
      const filterPayload = {
        cropName: searchCrop,
        location: filterLocation,
        minPrice,
        maxPrice
      };
      const res = await api.getCrops(filterPayload);
      if (res.success) {
        setCrops(res.data);
      } else {
        setError(res.message || 'Failed to fetch crop listings.');
      }

      // Load my crops if logged in
      if (user) {
        const resMy = await api.getCrops({ sellerId: user.id || user._id });
        if (resMy.success) {
          setMyCrops(resMy.data);
        }
      }
    } catch (e) {
      console.error(e);
      setError('Connection to backend failed.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCropsData();
  }, [searchCrop, filterLocation, minPrice, maxPrice, activeTab]);

  // Handle AI Price Prediction recommendation
  useEffect(() => {
    const fetchAiSuggestion = async () => {
      if (!formCropName) return;
      setAiLoading(true);
      try {
        const res = await api.predictML({
          crop: formCropName,
          district: formLocation,
          temperature: 28,
          humidity: 80,
          rainfall: 150,
          soil_ph: 6.5
        });
        if (res.success && res.marketPrice) {
          setAiPriceSuggestion(res.marketPrice);
        } else {
          setAiPriceSuggestion('₹40 - 60 / kg (Suggested)');
        }
      } catch (e) {
        setAiPriceSuggestion('₹40 - 60 / kg (Suggested)');
      } finally {
        setAiLoading(false);
      }
    };

    if (showFormModal) {
      fetchAiSuggestion();
    }
  }, [formCropName, formLocation, showFormModal]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormImageFile(file);
      setFormImagePreview(URL.createObjectURL(file));
    }
  };

  const handleOpenAddModal = () => {
    setEditingCrop(null);
    setFormCropName('Coconut');
    setFormQuantity('');
    setFormPrice('');
    setFormUnit('kg');
    setFormLocation(user?.district || 'Kottayam');
    setFormDescription('');
    setFormPhone(user?.phone || '');
    setFormWhatsapp(user?.phone || '');
    setFormImageFile(null);
    setFormImagePreview('');
    setShowFormModal(true);
  };

  const handleOpenEditModal = (crop) => {
    setEditingCrop(crop);
    setFormCropName(crop.cropName);
    setFormQuantity(crop.quantity);
    setFormPrice(crop.price);
    setFormUnit(crop.unit);
    setFormLocation(crop.location);
    setFormDescription(crop.description);
    setFormPhone(crop.phone);
    setFormWhatsapp(crop.whatsapp);
    setFormImageFile(null);
    setFormImagePreview(crop.image);
    setShowFormModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('cropName', formCropName);
    formData.append('quantity', formQuantity);
    formData.append('price', formPrice);
    formData.append('unit', formUnit);
    formData.append('location', formLocation);
    formData.append('description', formDescription);
    formData.append('phone', formPhone);
    formData.append('whatsapp', formWhatsapp);

    if (formImageFile) {
      formData.append('image', formImageFile);
    }

    try {
      let res;
      if (editingCrop) {
        res = await api.updateCrop(editingCrop.id || editingCrop._id, formData, token);
      } else {
        res = await api.createCrop(formData, token);
      }

      if (res.success) {
        setSuccess(editingCrop ? 'Listing updated successfully!' : 'Crop listed successfully!');
        setShowFormModal(false);
        fetchCropsData();
        // Clear message banner after 3 seconds
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(res.message || 'Failed to submit crop listing.');
      }
    } catch (e) {
      setError('Failed to submit crop listing.');
    }
  };

  const handleDeleteCrop = async (id) => {
    if (!window.confirm('Are you sure you want to delete this listing?')) return;
    setError('');
    try {
      const res = await api.deleteCrop(id, token);
      if (res.success) {
        setSuccess('Listing deleted successfully!');
        fetchCropsData();
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(res.message || 'Failed to delete listing.');
      }
    } catch (e) {
      setError('Connection error.');
    }
  };

  const handleSendInterest = async (e) => {
    e.preventDefault();
    if (!activeCropForInterest) return;
    setInterestSending(true);

    try {
      const res = await api.expressInterest(
        activeCropForInterest.id || activeCropForInterest._id,
        {
          buyerPhone: interestPhone,
          message: interestMessage || `Hi, I am interested in your ${activeCropForInterest.cropName} listing.`
        },
        token
      );

      if (res.success) {
        alert(t('marketplace.interestSuccess'));
        setActiveCropForInterest(null);
        setInterestMessage('');
        fetchCropsData();
      } else {
        alert(res.message || 'Failed to express interest.');
      }
    } catch (e) {
      alert('Error connecting to the server.');
    } finally {
      setInterestSending(false);
    }
  };

  // Click to contact links generator
  const getWhatsAppLink = (crop) => {
    const message = `Hello, I am interested in your ${crop.cropName} (${crop.quantity}) from ${crop.location}. Please share more details.

നമസ്കാരം, നിങ്ങളുടെ ${crop.cropName} (${crop.quantity}) ${crop.location}ൽ നിന്നുള്ള വിളയിൽ എനിക്ക് താൽപര്യമുണ്ട്. കൂടുതൽ വിവരങ്ങൾ അറിയിക്കാമോ?`;

    const text = encodeURIComponent(message);
    // Sanitize WhatsApp number (ensure it includes country code prefix)
    let phoneNum = crop.whatsapp.replace(/\D/g, '');
    if (phoneNum.length === 10) phoneNum = '91' + phoneNum;
    return `https://wa.me/${phoneNum}?text=${text}`;
  };

  const getCallLink = (crop) => {
    let phoneNum = crop.phone.replace(/\D/g, '');
    if (phoneNum.length === 10) phoneNum = '+91' + phoneNum;
    return `tel:${phoneNum}`;
  };

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto text-gray-900">
      {/* Banner / Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-wide text-gray-900 flex items-center gap-2">
            <ShoppingBag className="w-8 h-8 text-green-600" />
            {t('marketplace.title')}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t('marketplace.subtitle')}
          </p>
        </div>

        {/* Cart Trigger Button & Tab Switch */}
        <div className="flex items-center gap-3 self-start md:self-center">
          {activeTab === 'buyer' && (
            <button
              onClick={() => setShowCart(true)}
              className="relative h-11 px-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 hover:bg-emerald-100 transition-all cursor-pointer shadow-sm"
            >
              <ShoppingBag className="w-4 h-4 text-emerald-700" />
              <span>{t('marketplace.cart', 'Cart')}</span>
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-500 text-white font-bold text-[10px] flex items-center justify-center animate-pulse">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
              )}
            </button>
          )}

          <div className="flex items-center bg-gray-50 border border-gray-200 p-1.5 rounded-2xl shadow-sm">
            <button
              onClick={() => setActiveTab('buyer')}
              className={`px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all cursor-pointer ${
                activeTab === 'buyer'
                  ? 'bg-green-600 text-white font-bold shadow-sm'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-white'
              }`}
            >
              {t('marketplace.buyerDashboard')}
            </button>
            {user && user.role === 'farmer' && (
              <button
                onClick={() => setActiveTab('seller')}
                className={`px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all cursor-pointer ${
                  activeTab === 'seller'
                    ? 'bg-green-600 text-white font-bold shadow-sm'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-white'
                }`}
              >
                {t('marketplace.sellerDashboard')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Message Banners */}
      {error && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-red-950/30 border border-red-500/25 text-red-300 text-sm">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/25 text-emerald-300 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* BUYER TAB PANEL */}
      {activeTab === 'buyer' && (
        <div className="flex flex-col gap-6">
          {/* AI Recommended Block */}
          <div className="bg-white shadow-sm p-5 rounded-2xl border border-gray-200 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
            <div className="flex gap-3">
              <div className="bg-green-50 p-2.5 rounded-xl border border-green-100 self-start">
                <Sparkles className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-green-700 uppercase tracking-wider font-mono">🤖 {t('marketplace.aiRecommendations')}</h3>
                <p className="text-xs text-gray-500 mt-1 max-w-2xl">
                  {t('marketplace.aiRecommendationsDesc')}
                </p>
                <div className="flex flex-wrap gap-2.5 mt-3.5">
                  {recommendedCrops.map((c, i) => (
                    <button
                      key={i}
                      onClick={() => setSearchCrop(c.name)}
                      className="px-3 py-1.5 rounded-full bg-green-50 border border-green-100 hover:border-green-300 text-[10px] text-gray-700 flex items-center gap-1.5 transition-all cursor-pointer"
                      title={c.reason}
                    >
                      <span className="font-bold">{getTranslatedCrop(c.name)}</span>
                      <span className="text-green-800 bg-green-100 px-1.5 py-0.5 rounded-full font-mono text-[9px]">
                        {c.trend}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Filtering Header Panel */}
          <div className="bg-white shadow-sm p-5 rounded-2xl border border-gray-200 flex flex-col gap-4">
            <h3 className="text-xs font-mono font-bold tracking-widest text-gray-500 uppercase">{t('marketplace.searchAndFilters')}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Search Crop name */}
              <div className="relative group">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 group-focus-within:text-green-600 transition-colors" />
                <input
                  type="text"
                  value={searchCrop}
                  onChange={(e) => setSearchCrop(e.target.value)}
                  placeholder={t('marketplace.searchCrop')}
                  className="w-full h-11 pl-10 pr-4 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 text-xs focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all shadow-sm"
                />
              </div>

              {/* Location Select */}
              <div className="relative group">
                <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none group-focus-within:text-green-600 transition-colors" />
                <select
                  value={filterLocation}
                  onChange={(e) => setFilterLocation(e.target.value)}
                  className="w-full h-11 pl-10 pr-8 bg-white border border-gray-300 rounded-xl text-gray-900 text-xs focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all appearance-none cursor-pointer shadow-sm"
                >
                  <option value="">{t('marketplace.filterLocation')}</option>
                  {districtsList.map(d => (
                    <option key={d} value={d}>{getTranslatedDistrict(d)}</option>
                  ))}
                </select>
              </div>

              {/* Price range minimum */}
              <div className="relative group">
                <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none group-focus-within:text-green-600 transition-colors" />
                <input
                  type="number"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder={t('marketplace.minPrice')}
                  className="w-full h-11 pl-10 pr-4 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 text-xs focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all shadow-sm"
                />
              </div>

              {/* Price range maximum */}
              <div className="relative group">
                <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none group-focus-within:text-green-600 transition-colors" />
                <input
                  type="number"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder={t('marketplace.maxPrice')}
                  className="w-full h-11 pl-10 pr-4 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 text-xs focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all shadow-sm"
                />
              </div>
            </div>

            {/* Clear filters trigger */}
            {(searchCrop || filterLocation || minPrice || maxPrice) && (
              <button
                onClick={() => {
                  setSearchCrop('');
                  setFilterLocation('');
                  setMinPrice('');
                  setMaxPrice('');
                }}
                className="flex items-center gap-1.5 text-[10px] text-gray-500 hover:text-green-600 font-bold self-start mt-1 cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3 h-3" />
                {t('common.cancel', 'Reset Filters')}
              </button>
            )}
          </div>

          {/* listings Display Grid */}
          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="w-10 h-10 border-4 border-emerald-950 border-t-emerald-400 rounded-full animate-spin"></div>
            </div>
          ) : crops.length === 0 ? (
            <div className="bg-white shadow-sm p-16 text-center rounded-[20px] border border-gray-200">
              <ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-900">{t('marketplace.noListings', 'No Listings Found')}</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1.5">
                {t('marketplace.noListingsDesc', 'We couldn\'t find any crop listings matching your search parameters. Try expanding your filters.')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {crops.map((crop) => (
                <div key={crop.id || crop._id} className="bg-white rounded-[20px] overflow-hidden border border-gray-200 hover:border-green-300 shadow-sm transition-all duration-300 flex flex-col group hover:-translate-y-1 hover:shadow-md">
                  {/* Listing Image */}
                  <div className="h-44 bg-gray-100 relative overflow-hidden flex items-center justify-center">
                    {crop.image ? (
                      <img
                        src={crop.image}
                        alt={crop.cropName}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-gray-400">
                        <ShoppingBag className="w-10 h-10" />
                        <span className="text-[10px] uppercase font-mono tracking-wider font-bold">{t('marketplace.noImage', 'No Image Provided')}</span>
                      </div>
                    )}
                    <span className="absolute top-3 right-3 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-sm text-green-700 border border-green-200 text-xs font-bold font-mono shadow-sm">
                      ₹{crop.price} / {crop.unit}
                    </span>
                  </div>

                  {/* Body Info */}
                  <div className="p-5 flex-1 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-lg font-bold text-gray-900">{getTranslatedCrop(crop.cropName)}</h4>
                        <div className="flex items-center gap-1.5 text-gray-500 text-xs mt-1">
                          <MapPin className="w-3.5 h-3.5 text-green-600" />
                          <span>{getTranslatedDistrict(crop.location)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-mono font-bold tracking-wider text-gray-400 uppercase">{t('marketplace.quantity')}</span>
                        <p className="text-xs font-bold text-gray-900 mt-0.5">{crop.quantity}</p>
                      </div>
                    </div>

                    <p className="text-xs text-gray-500 line-clamp-2 mt-1">
                      {crop.description || t('marketplace.noDescription')}
                    </p>

                    <div className="flex items-center gap-2 border-t border-gray-100 pt-3 mt-auto">
                      <div className="w-7 h-7 rounded-full bg-green-50 border border-green-200 flex items-center justify-center text-xs text-green-700 font-bold">
                        {crop.sellerName ? crop.sellerName[0] : 'S'}
                      </div>
                      <div className="text-[10px]">
                        <span className="text-gray-400 block">{t('marketplace.seller')}</span>
                        <span className="font-semibold text-gray-700">{crop.sellerName || 'Farmer'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Cart Action */}
                  <div className="px-5 pb-2">
                    <button
                      onClick={() => addToCart(crop)}
                      className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer shadow-sm"
                    >
                      <ShoppingBag className="w-4 h-4 text-emerald-100" />
                      <span>{t('marketplace.addToCart')}</span>
                    </button>
                  </div>

                  {/* Actions Bar */}
                  <div className="px-5 pb-5 pt-0 flex gap-2">
                    {/* Call link */}
                    <a
                      href={getCallLink(crop)}
                      className="flex-1 h-10 rounded-xl bg-white border border-gray-200 text-gray-700 hover:text-green-600 hover:border-green-300 hover:bg-green-50 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer shadow-sm"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{t('marketplace.callSeller')}</span>
                    </a>

                    {/* WhatsApp link */}
                    <a
                      href={getWhatsAppLink(crop)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-10 rounded-xl bg-green-50 border border-green-200 text-green-700 hover:bg-green-100 hover:border-green-300 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer shadow-sm"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{t('marketplace.chatWhatsapp')}</span>
                    </a>

                    {/* Inquire Link */}
                    {user && (
                      <button
                        onClick={() => {
                          setActiveCropForInterest(crop);
                          setInterestMessage(`Hello, I saw your crop listing for ${crop.cropName} on AgriSaarthi and would like to coordinate a purchase.`);
                        }}
                        className="h-10 px-3.5 rounded-xl bg-green-600 text-white hover:bg-green-700 flex items-center justify-center text-xs font-bold transition-all cursor-pointer shadow-sm"
                        title="Leave Direct Inquiry"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SELLER TAB PANEL */}
      {activeTab === 'seller' && user && user.role === 'farmer' && (
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-gray-200 pb-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900">{t('marketplace.myListings', 'My Listings')}</h3>
              <p className="text-xs text-gray-500">{t('marketplace.myListingsDesc', 'Manage your posted crops, list new harvest, and check dealer interest.')}</p>
            </div>
            <button
              onClick={handleOpenAddModal}
              className="h-11 px-5 bg-green-600 hover:bg-green-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-sm text-white"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t('marketplace.addListing')}</span>
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-20">
              <div className="w-10 h-10 border-4 border-emerald-950 border-t-emerald-400 rounded-full animate-spin"></div>
            </div>
          ) : myCrops.length === 0 ? (
            <div className="bg-white shadow-sm p-16 text-center rounded-[20px] border border-gray-200">
              <ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-900">{t('marketplace.noCropsListed', 'You haven\'t listed any crops')}</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1.5 mb-5">
                {t('marketplace.noCropsListedDesc', 'Post your harvest on the platform so buyers and dealers in your area can browse your listings and reach out.')}
              </p>
              <button
                onClick={handleOpenAddModal}
                className="mx-auto h-10 px-5 border border-green-600 text-green-700 hover:bg-green-50 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {t('marketplace.addListing')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {myCrops.map((crop) => (
                <div key={crop.id || crop._id} className="bg-white rounded-[20px] overflow-hidden border border-gray-200 flex flex-col shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300">
                  {/* Image banner */}
                  <div className="h-40 bg-gray-100 relative overflow-hidden flex items-center justify-center">
                    {crop.image ? (
                      <img
                        src={crop.image}
                        alt={crop.cropName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ShoppingBag className="w-10 h-10 text-gray-400" />
                    )}
                    <span className="absolute top-3 right-3 px-2.5 py-1.5 rounded-full bg-white/90 backdrop-blur-sm border border-gray-200 text-gray-900 text-[10px] font-mono font-bold uppercase shadow-sm">
                      ₹{crop.price} / {crop.unit}
                    </span>
                  </div>

                  {/* Info details */}
                  <div className="p-5 flex-1 flex flex-col gap-2">
                    <div className="flex justify-between items-start">
                      <h4 className="text-base font-bold text-gray-900">{getTranslatedCrop(crop.cropName)}</h4>
                      <span className="text-xs bg-green-50 text-green-700 px-2.5 py-0.5 rounded-full border border-green-200 font-semibold">
                        {crop.quantity}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-gray-500 text-xs mt-1">
                      <MapPin className="w-3.5 h-3.5 text-green-600" />
                      <span>{getTranslatedDistrict(crop.location)}</span>
                    </div>

                    {/* Interest count badge */}
                    <div className="mt-3 bg-gray-50 border border-gray-100 p-3 rounded-xl flex justify-between items-center">
                      <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-gray-500">{t('marketplace.inquiriesReceived', 'Inquiries Received')}</span>
                      <button
                        onClick={() => setViewingInterestsForCrop(crop)}
                        className="text-xs font-bold text-green-600 hover:underline cursor-pointer"
                      >
                        {crop.buyerInterest?.length || 0} {t('marketplace.inquiries', 'Inquiries')}
                      </button>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="px-5 pb-5 pt-0 flex gap-2 border-t border-gray-100 pt-3">
                    <button
                      onClick={() => handleOpenEditModal(crop)}
                      className="flex-1 h-9 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-green-600 hover:border-green-300 hover:bg-green-50 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer shadow-sm"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>{t('common.edit')}</span>
                    </button>
                    <button
                      onClick={() => handleDeleteCrop(crop.id || crop._id)}
                      className="flex-1 h-9 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-red-600 hover:border-red-300 hover:bg-red-50 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t('common.delete')}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADD/EDIT LISTING FORM MODAL */}
      {showFormModal && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white border border-gray-200 rounded-3xl p-6 md:p-8 relative overflow-y-auto max-h-[90vh] shadow-2xl">
            <button
              onClick={() => setShowFormModal(false)}
              className="absolute right-6 top-6 p-1.5 rounded-lg bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-900 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-bold tracking-wide text-gray-900 flex items-center gap-2 mb-6">
              {editingCrop ? t('marketplace.modifyListing', 'Modify Crop Listing') : t('marketplace.addListing')}
            </h3>

            <form onSubmit={handleFormSubmit} className="flex flex-col gap-5 text-xs font-semibold">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Crop Name selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.cropName')}</label>
                  <select
                    value={formCropName}
                    onChange={(e) => setFormCropName(e.target.value)}
                    className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all appearance-none cursor-pointer"
                  >
                    {cropsList.map(c => (
                      <option key={c} value={c}>{getTranslatedCrop(c)}</option>
                    ))}
                  </select>
                </div>

                {/* Quantity */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.quantity')}</label>
                  <input
                    type="text"
                    required
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(e.target.value)}
                    placeholder="e.g. 200 kg"
                    className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all"
                  />
                </div>

                {/* Price */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.price')}</label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      placeholder="e.g. 45"
                      className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all"
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5 bg-gray-50 px-2 py-1.5 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-gray-500">per</span>
                      <select
                        value={formUnit}
                        onChange={(e) => setFormUnit(e.target.value)}
                        className="bg-transparent text-green-700 font-bold text-[10px] focus:outline-none cursor-pointer"
                      >
                        <option value="kg">kg</option>
                        <option value="ton">ton</option>
                        <option value="coconut">piece</option>
                      </select>
                    </div>
                  </div>

                  {/* AI Price suggestion badge */}
                  <div className="flex items-center gap-1.5 mt-1.5 px-3 py-2 bg-green-50 border border-green-100 rounded-xl">
                    <Sparkles className="w-3.5 h-3.5 text-green-600 shrink-0" />
                    <span className="text-[10px] text-gray-600">
                      {aiLoading ? 'AI computing recommendation...' : `${t('marketplace.suggestedPrice')}: `}
                      {!aiLoading && <span className="text-green-700 font-bold">{aiPriceSuggestion}</span>}
                    </span>
                  </div>
                </div>

                {/* Location */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.location')}</label>
                  <select
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all appearance-none cursor-pointer"
                  >
                    {districtsList.map(d => (
                      <option key={d} value={d}>{getTranslatedDistrict(d)}</option>
                    ))}
                  </select>
                </div>

                {/* Phone Contact */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.phone')}</label>
                  <input
                    type="tel"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="Enter 10-digit number..."
                    className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all"
                  />
                </div>

                {/* WhatsApp Contact */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.whatsapp')}</label>
                  <input
                    type="tel"
                    required
                    value={formWhatsapp}
                    onChange={(e) => setFormWhatsapp(e.target.value)}
                    placeholder="Same as phone or different..."
                    className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.description')}</label>
                <textarea
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Provide additional details such as quality, grade, availability time window..."
                  rows="3"
                  className="w-full p-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all resize-none"
                />
              </div>

              {/* Crop Image Upload */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.cropImage', 'Crop Image')}</label>
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  {formImagePreview && (
                    <div className="w-24 h-24 rounded-2xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center shrink-0">
                      <img src={formImagePreview} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 w-full">
                    <label className="w-full h-14 rounded-xl border border-dashed border-gray-300 bg-gray-50 hover:bg-green-50 hover:border-green-300 flex items-center justify-center gap-2 cursor-pointer transition-colors text-gray-500 hover:text-gray-900">
                      <Plus className="w-5 h-5 text-green-600" />
                      <span>{formImagePreview ? t('common.edit', 'Change Selected Image') : t('marketplace.uploadImage', 'Upload Crop Image (JPEG/PNG)')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                className="w-full h-12 rounded-xl font-bold bg-green-600 hover:bg-green-700 text-white transition-all cursor-pointer flex items-center justify-center gap-2 mt-2 shadow-sm"
              >
                <span>{editingCrop ? t('common.save') : t('marketplace.addListing')}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* LEAVE BUYER INTEREST / INQUIRY MODAL */}
      {activeCropForInterest && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-gray-200 rounded-3xl p-6 md:p-8 relative shadow-2xl">
            <button
              onClick={() => setActiveCropForInterest(null)}
              className="absolute right-6 top-6 p-1.5 rounded-lg bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-900 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-bold tracking-wide text-gray-900 flex items-center gap-2 mb-2">
              {t('marketplace.expressInterest')}
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Submit your inquiry details directly. The seller will see your message and contact info inside their dashboard.
            </p>

            <form onSubmit={handleSendInterest} className="flex flex-col gap-4 text-xs font-semibold">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.interestPhone')}</label>
                <input
                  type="tel"
                  required
                  value={interestPhone}
                  onChange={(e) => setInterestPhone(e.target.value)}
                  placeholder="Enter your contact number..."
                  className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all shadow-sm"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">{t('marketplace.interestMessage')}</label>
                <textarea
                  required
                  rows="4"
                  value={interestMessage}
                  onChange={(e) => setInterestMessage(e.target.value)}
                  placeholder="Hi, I am interested in purchasing your crop..."
                  className="w-full p-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all resize-none shadow-sm"
                />
              </div>

              <button
                type="submit"
                disabled={interestSending}
                className="w-full h-12 rounded-xl bg-green-600 hover:bg-green-700 text-white flex items-center justify-center font-bold transition cursor-pointer shadow-sm"
              >
                {interestSending ? t('common.loading') : t('marketplace.expressInterest')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* VIEW INTERESTS DRAWER/MODAL FOR SELLER */}
      {viewingInterestsForCrop && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white border border-gray-200 rounded-3xl p-6 md:p-8 relative flex flex-col max-h-[80vh] shadow-2xl">
            <button
              onClick={() => setViewingInterestsForCrop(null)}
              className="absolute right-6 top-6 p-1.5 rounded-lg bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-900 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-bold tracking-wide text-gray-900 flex items-center gap-2 mb-1">
              {t('marketplace.buyerInterest')}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Inquiries left by dealers and buyers for **{viewingInterestsForCrop.cropName}** ({viewingInterestsForCrop.quantity}).
            </p>

            <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
              {!viewingInterestsForCrop.buyerInterest || viewingInterestsForCrop.buyerInterest.length === 0 ? (
                <div className="text-center py-10 text-gray-500 flex flex-col items-center gap-2">
                  <Info className="w-8 h-8" />
                  <p className="text-xs">{t('marketplace.noInterest')}</p>
                </div>
              ) : (
                viewingInterestsForCrop.buyerInterest.map((interest, i) => (
                  <div key={i} className="bg-gray-50 border border-gray-200 p-4 rounded-2xl flex flex-col gap-2 relative overflow-hidden shadow-sm">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-green-600" />
                        <span className="text-xs font-bold text-gray-900">{interest.buyerName}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-gray-500">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(interest.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <p className="text-xs text-gray-700 italic font-medium bg-white p-2.5 rounded-xl border border-gray-200">
                      "{interest.message}"
                    </p>

                    <div className="flex justify-between items-center mt-1 border-t border-gray-200 pt-2">
                      <span className="text-[10px] text-gray-500">Buyer Contact:</span>
                      <a
                        href={`tel:${interest.buyerPhone}`}
                        className="text-xs text-green-600 hover:underline font-mono font-bold flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3" />
                        {interest.buyerPhone || 'No number left'}
                      </a>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* CART DRAWER SIDEBAR */}
      {showCart && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-gray-900/50 backdrop-blur-sm transition-opacity"
            onClick={() => setShowCart(false)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-white border-l border-gray-200 shadow-2xl flex flex-col h-full animate-slide-left">
              {/* Header */}
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-emerald-600" />
                  <h3 className="text-lg font-bold text-gray-900">{t('marketplace.cart', 'Your Shopping Cart')}</h3>
                </div>
                <button
                  onClick={() => setShowCart(false)}
                  className="p-1.5 rounded-lg bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-900 cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
                {cart.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center gap-3 text-center">
                    <ShoppingBag className="w-16 h-16 text-slate-300 animate-bounce" />
                    <p className="font-bold text-slate-700">{t('marketplace.cartEmpty', 'Your cart is empty')}</p>
                    <p className="text-xs text-slate-450 max-w-xs">Browse the crop listings in the marketplace and add items to your cart.</p>
                  </div>
                ) : (
                  cart.map(item => (
                    <div key={item.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex justify-between gap-3 text-xs">
                      <div className="flex flex-col gap-1.5 flex-1">
                        <span className="font-mono text-[9px] text-emerald-700 uppercase font-bold">
                          {item.sellerName} • {getTranslatedDistrict(item.location)}
                        </span>
                        <h4 className="font-bold text-slate-800 text-sm">{getTranslatedCrop(item.cropName)}</h4>
                        <p className="font-mono text-[11px] text-slate-500 font-bold">₹{item.price} / {item.unit}</p>
                        
                        {/* Quantity adjusting buttons */}
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, -1)}
                            className="w-6 h-6 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center font-bold text-xs cursor-pointer select-none"
                          >
                            -
                          </button>
                          <span className="w-8 text-center font-bold text-slate-800 text-xs">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.id, 1)}
                            className="w-6 h-6 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 flex items-center justify-center font-bold text-xs cursor-pointer select-none"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between items-end gap-2">
                        <span className="font-mono font-bold text-emerald-800 text-sm">
                          ₹{item.price * item.quantity}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="p-1.5 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 hover:border-red-200 cursor-pointer"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Checkout / Footer summary */}
              {cart.length > 0 && (
                <div className="p-6 border-t border-gray-100 bg-slate-50 flex flex-col gap-4">
                  <div className="flex justify-between items-center text-sm font-bold text-slate-800">
                    <span>{t('marketplace.totalCost', 'Total Cost')}:</span>
                    <span className="font-mono text-lg text-emerald-800">
                      ₹{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={clearCart}
                      className="flex-1 py-2.5 rounded-xl border border-gray-300 text-slate-700 bg-white hover:bg-gray-50 text-xs font-bold transition cursor-pointer"
                    >
                      {t('marketplace.clearCart', 'Clear All')}
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer shadow-sm shadow-emerald-600/10"
                    >
                      {t('marketplace.placeOrder', 'Place Order')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
