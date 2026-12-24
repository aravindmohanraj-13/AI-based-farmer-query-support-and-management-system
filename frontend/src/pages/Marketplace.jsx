import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import {
  Phone, MessageSquare, Plus, Search, MapPin, Tag, RefreshCw,
  ShoppingBag, PlusCircle, Trash2, Edit, AlertCircle, Sparkles,
  CheckCircle2, X, User, Info, DollarSign, Calendar, TrendingUp,
  Scale, CheckCheck, FileText, ArrowUpRight, IndianRupee, Layers,
  ExternalLink, Package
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

  // Seller Sales & Revenue Analytics State
  const [sellerSales, setSellerSales] = useState([]);
  const [salesSummary, setSalesSummary] = useState({
    totalRevenue: 0,
    totalQuantitySold: 0,
    totalOrders: 0,
    cropBreakdown: []
  });
  const [salesLoading, setSalesLoading] = useState(false);

  // Record Offline / Direct Sale Modal State
  const [showRecordSaleModal, setShowRecordSaleModal] = useState(false);
  const [recordForm, setRecordForm] = useState({
    cropId: '',
    cropName: 'Coconut',
    quantity: '',
    price: '',
    buyerName: '',
    buyerPhone: '',
    buyerAddress: '',
    paymentMethod: 'Direct Cash',
    notes: '',
    submitting: false
  });

  // Cart Checkout Confirmation Modal State
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({
    buyerName: user?.fullName || user?.name || '',
    buyerPhone: user?.phone || '',
    buyerAddress: user?.district || '',
    notes: '',
    submitting: false
  });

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
        unit: cropItem.unit || 'kg',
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

  // Open checkout confirmation modal
  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    setCheckoutForm({
      buyerName: user?.fullName || user?.name || '',
      buyerPhone: user?.phone || '',
      buyerAddress: user?.district || '',
      notes: '',
      submitting: false
    });
    setShowCheckoutModal(true);
  };

  // Execute Order Placement and WhatsApp Notification
  const handleConfirmCartCheckout = async (e) => {
    if (e) e.preventDefault();
    if (!checkoutForm.buyerName || !checkoutForm.buyerPhone) {
      setError('Please provide your name and phone number for the order.');
      return;
    }

    setCheckoutForm(prev => ({ ...prev, submitting: true }));
    setError('');

    try {
      // 1. Create order in backend for each item in the cart
      let placedCount = 0;
      for (const item of cart) {
        await api.createCropOrder({
          cropId: item.id,
          quantity: item.quantity,
          buyerPhone: checkoutForm.buyerPhone,
          buyerAddress: checkoutForm.buyerAddress,
          paymentMethod: 'Direct Farm Deal / Cash on Delivery',
          notes: checkoutForm.notes || ''
        }, token);
        placedCount++;
      }

      // 2. Launch WhatsApp composition for seller confirmation
      const groups = {};
      cart.forEach(item => {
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
      contactNumbers.forEach((num) => {
        const group = groups[num];
        let phoneWithCountry = num;
        if (phoneWithCountry.length === 10) {
          phoneWithCountry = '91' + phoneWithCountry;
        }

        let msg = `Hello ${group.sellerName}, I have placed an order for the following crop harvest list via AgriSaarthi:\n\n`;
        let grandTotal = 0;
        group.items.forEach(item => {
          const itemTotal = item.price * item.quantity;
          grandTotal += itemTotal;
          msg += `• Crop: ${item.cropName}\n  Qty: ${item.quantity} ${item.unit}\n  Price: ₹${item.price} / ${item.unit}\n  Subtotal: ₹${itemTotal}\n\n`;
        });
        msg += `Total Order Value: ₹${grandTotal}\n`;
        msg += `Buyer: ${checkoutForm.buyerName} (${checkoutForm.buyerPhone})\n`;
        if (checkoutForm.buyerAddress) msg += `Delivery Location: ${checkoutForm.buyerAddress}\n`;
        msg += `\nPlease confirm order acceptance. Thank you!`;

        const encodedText = encodeURIComponent(msg);
        const url = `https://wa.me/${phoneWithCountry}?text=${encodedText}`;
        window.open(url, '_blank');
      });

      setSuccess(`Order for ${placedCount} crop item(s) placed successfully! Stock updated and seller notified.`);
      setCart([]);
      setShowCart(false);
      setShowCheckoutModal(false);
      fetchCropsData();
      fetchSellerSales();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      console.error('Order checkout error:', err);
      setError('Failed to complete order. Please try again.');
    } finally {
      setCheckoutForm(prev => ({ ...prev, submitting: false }));
    }
  };

  // Record Offline / Direct Mandi Sale
  const handleRecordSaleSubmit = async (e) => {
    e.preventDefault();
    if (!recordForm.buyerName || !recordForm.buyerPhone) {
      setError('Please provide buyer name and phone number.');
      return;
    }
    const qtyNum = parseFloat(recordForm.quantity);
    if (!recordForm.quantity || isNaN(qtyNum) || qtyNum <= 0) {
      setError('Please enter a valid quantity sold.');
      return;
    }
    const priceNum = parseFloat(recordForm.price);
    if (!recordForm.price || isNaN(priceNum) || priceNum <= 0) {
      setError('Please enter a valid price per kg.');
      return;
    }

    try {
      setRecordForm(prev => ({ ...prev, submitting: true }));
      setError('');

      const payload = {
        cropId: recordForm.cropId || undefined,
        cropName: recordForm.cropName,
        quantitySold: qtyNum,
        pricePerUnit: priceNum,
        buyerName: recordForm.buyerName.trim(),
        buyerPhone: recordForm.buyerPhone.trim(),
        buyerAddress: recordForm.buyerAddress.trim(),
        paymentMethod: recordForm.paymentMethod || 'Direct Cash',
        notes: recordForm.notes.trim()
      };

      const res = await api.recordSellerSale(payload, token);
      if (res && res.success) {
        setSuccess(`Recorded sale of ${qtyNum} kg to ${recordForm.buyerName}! Total revenue updated.`);
        setShowRecordSaleModal(false);
        setRecordForm({
          cropId: '',
          cropName: 'Coconut',
          quantity: '',
          price: '',
          buyerName: '',
          buyerPhone: '',
          buyerAddress: '',
          paymentMethod: 'Direct Cash',
          notes: '',
          submitting: false
        });
        fetchCropsData();
        fetchSellerSales();
        setTimeout(() => setSuccess(''), 4000);
      } else {
        setError(res?.message || 'Failed to record sale.');
      }
    } catch (err) {
      console.error(err);
      setError('Failed to record sale.');
    } finally {
      setRecordForm(prev => ({ ...prev, submitting: false }));
    }
  };

  // Fetch farmer sales, sold kg, and revenue
  const fetchSellerSales = async () => {
    if (!token) return;
    setSalesLoading(true);
    try {
      const res = await api.getSellerSales(token);
      if (res && res.success && res.data) {
        setSellerSales(res.data.orders || []);
        if (res.data.summary) {
          setSalesSummary(res.data.summary);
        }
      }
    } catch (err) {
      console.error('Error fetching seller sales:', err);
    } finally {
      setSalesLoading(false);
    }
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

  // Total Estimated Amount = Available KG × Amount Per KG
  const totalEstimatedAmount = Math.max(0, (parseFloat(formQuantity) || 0) * (parseFloat(formPrice) || 0));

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
      const currentUserId = user ? (user.id || user._id) : undefined;
      // Load all crops, passing excludeSellerId so own crops are filtered on the backend
      const filterPayload = {
        cropName: searchCrop,
        location: filterLocation,
        minPrice,
        maxPrice,
        excludeSellerId: currentUserId
      };
      const res = await api.getCrops(filterPayload);
      if (res.success) {
        setCrops(res.data);
      } else {
        setError(res.message || 'Failed to fetch crop listings.');
      }

      // Load my crops and seller sales if logged in
      if (user) {
        const resMy = await api.getCrops({ sellerId: currentUserId });
        if (resMy.success) {
          setMyCrops(resMy.data);
        }
        fetchSellerSales();
      }
    } catch (e) {
      console.error(e);
      setError('Connection to backend failed.');
    } finally {
      setLoading(false);
    }
  };

  const currentUserId = String(user?.id || user?._id || '');
  const currentUserName = (user?.fullName || user?.name || '').toLowerCase().trim();

  // Bulletproof client-side exclusion of own crops from Buyer view
  const buyCrops = useMemo(() => {
    return crops.filter(crop => {
      if (!user) return true;
      if (crop.sellerId && String(crop.sellerId) === currentUserId) return false;
      if (crop.sellerName && currentUserName && crop.sellerName.toLowerCase().trim() === currentUserName) return false;
      return true;
    });
  }, [crops, user, currentUserId, currentUserName]);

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
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload a valid image file (JPEG, PNG, or WebP).');
        e.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Image file size must be less than 5 MB.');
        e.target.value = '';
        return;
      }
      setError('');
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

  const handleOpenRecordSaleModal = () => {
    const firstCrop = myCrops && myCrops.length > 0 ? myCrops[0] : null;
    setRecordForm({
      cropId: firstCrop ? (firstCrop.id || firstCrop._id) : '',
      cropName: firstCrop ? firstCrop.cropName : 'Coconut',
      quantity: '',
      price: firstCrop ? String(firstCrop.price || '') : '',
      buyerName: '',
      buyerPhone: '',
      buyerAddress: '',
      paymentMethod: 'Direct Cash',
      notes: '',
      submitting: false
    });
    setShowRecordSaleModal(true);
  };

  const handleOpenEditModal = (crop) => {
    setEditingCrop(crop);
    setFormCropName(crop.cropName);
    setFormQuantity(crop.quantity);
    setFormPrice(crop.price);
    setFormUnit(crop.unit || 'kg');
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

    const qtyVal = parseFloat(formQuantity);
    if (!formQuantity || isNaN(qtyVal) || qtyVal <= 0) {
      setError('Please enter a valid positive quantity available in KG (e.g., 100).');
      return;
    }
    const priceVal = parseFloat(formPrice);
    if (!formPrice || isNaN(priceVal) || priceVal <= 0) {
      setError('Please enter a valid positive selling price per KG (e.g., 40).');
      return;
    }

    const formData = new FormData();
    formData.append('cropName', formCropName);
    formData.append('quantity', formQuantity);
    formData.append('price', formPrice);
    formData.append('unit', 'kg');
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
        setSuccess(editingCrop ? 'Listing updated successfully!' : 'Product listed for sale successfully!');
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
          ) : buyCrops.length === 0 ? (
            <div className="bg-white shadow-sm p-16 text-center rounded-[20px] border border-gray-200">
              <ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-gray-900">{t('marketplace.noListings', 'No Listings Found')}</h3>
              <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1.5">
                {t('marketplace.noListingsDesc', 'We couldn\'t find any crop listings matching your search parameters. Try expanding your filters.')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {buyCrops.map((crop) => (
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
        <div className="flex flex-col gap-8">
          {/* Top Header & Actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                  Farmer Portal
                </span>
                <h3 className="text-xl font-black text-gray-900 tracking-tight">Sales & Revenue Dashboard</h3>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Real-time tracking of sold harvest (KG), buyer contact details, revenue earned per transaction, and total earnings.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                onClick={handleOpenRecordSaleModal}
                className="h-11 px-4 rounded-xl border border-emerald-600 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-sm"
              >
                <Scale className="w-4 h-4 text-emerald-600" />
                <span>+ Record Direct Sale</span>
              </button>
              <button
                onClick={handleOpenAddModal}
                className="h-11 px-4 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer shadow-sm text-white"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{t('marketplace.addListing')}</span>
              </button>
            </div>
          </div>

          {/* 4 Top KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Revenue Earned */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-emerald-600 to-green-700 text-white shadow-md relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-100 font-bold">Total Revenue Earned</span>
                <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                  <IndianRupee className="w-5 h-5 text-white" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl md:text-3xl font-black tracking-tight font-mono">
                  ₹{salesSummary.totalRevenue.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-100 font-medium">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>Total verified crop earnings</span>
                </div>
              </div>
            </div>

            {/* Total KG Sold */}
            <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-gray-500 font-bold">Total Quantity Sold</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                  <Scale className="w-5 h-5 text-emerald-600" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight font-mono">
                  {salesSummary.totalQuantitySold.toLocaleString('en-IN')} <span className="text-sm font-semibold text-gray-500">kg</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-700 font-semibold">
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Harvest delivered to buyers</span>
                </div>
              </div>
            </div>

            {/* Active Harvest Listed */}
            <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-gray-500 font-bold">Active Listings Stock</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center">
                  <Package className="w-5 h-5 text-blue-600" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight font-mono">
                  {myCrops.reduce((sum, c) => sum + (parseFloat(c.quantity) || 0), 0).toLocaleString('en-IN')} <span className="text-sm font-semibold text-gray-500">kg</span>
                </div>
                <div className="text-[11px] text-gray-500 mt-1 font-medium">
                  Across {myCrops.length} active crop listing(s)
                </div>
              </div>
            </div>

            {/* Total Buyer Deals / Transactions */}
            <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm relative overflow-hidden flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-mono uppercase tracking-wider text-gray-500 font-bold">Buyer Transactions</span>
                <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center">
                  <User className="w-5 h-5 text-purple-600" />
                </div>
              </div>
              <div className="mt-3">
                <div className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight font-mono">
                  {salesSummary.totalOrders} <span className="text-sm font-semibold text-gray-500">deals</span>
                </div>
                <div className="text-[11px] text-purple-700 font-semibold mt-1">
                  Completed orders & sales
                </div>
              </div>
            </div>
          </div>

          {/* Crop Performance Breakdown (if any sales exist) */}
          {salesSummary.cropBreakdown && salesSummary.cropBreakdown.length > 0 && (
            <div className="bg-emerald-50/60 border border-emerald-100 rounded-2xl p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-900 font-bold mb-3 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-emerald-700" />
                <span>Crop Sales & Revenue Breakdown</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {salesSummary.cropBreakdown.map((item, idx) => (
                  <div key={idx} className="bg-white border border-emerald-100 rounded-xl p-3 shadow-xs flex justify-between items-center">
                    <div>
                      <span className="font-bold text-gray-900 text-xs">{getTranslatedCrop(item.cropName)}</span>
                      <div className="text-[10px] text-gray-500">{item.ordersCount} deal(s) completed</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-black text-emerald-700 font-mono">{item.quantitySold} {item.unit || 'kg'} sold</div>
                      <div className="text-[11px] font-bold text-gray-900 font-mono">₹{item.revenue.toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BUYER DETAILS & SALES TRANSACTIONS SECTION */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  <span>Buyer Orders & Sales History</span>
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  Detailed view of how many kg each buyer purchased, buyer phone numbers, delivery addresses, and revenue earned.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {sellerSales.length} Completed Sale(s)
              </span>
            </div>

            {salesLoading ? (
              <div className="flex justify-center items-center py-12">
                <div className="w-8 h-8 border-4 border-emerald-950 border-t-emerald-400 rounded-full animate-spin"></div>
              </div>
            ) : sellerSales.length === 0 ? (
              <div className="bg-white shadow-sm p-10 text-center rounded-2xl border border-gray-200">
                <User className="w-10 h-10 text-gray-300 mx-auto mb-2.5" />
                <h5 className="text-sm font-bold text-gray-800">No Sales Recorded Yet</h5>
                <p className="text-xs text-gray-500 max-w-md mx-auto mt-1 mb-4">
                  When buyers purchase through the marketplace or when you record an offline direct sale (e.g. at the local mandi), the buyer's details, kg sold, and revenue will be tracked here.
                </p>
                <button
                  onClick={handleOpenRecordSaleModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer transition shadow-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Record First Direct Sale</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sellerSales.map((sale, i) => (
                  <div key={sale.id || sale._id || i} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs hover:border-emerald-300 hover:shadow-sm transition flex flex-col justify-between gap-4">
                    {/* Top Row: Crop & Badges */}
                    <div className="flex justify-between items-start border-b border-gray-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-gray-900 text-base">{getTranslatedCrop(sale.cropName)}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold font-mono">
                            {sale.saleType === 'direct_offline' ? 'Direct Farm Deal' : 'Marketplace Order'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-1">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          <span>{new Date(sale.createdAt || Date.now()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>

                      {/* Revenue pill */}
                      <div className="text-right">
                        <span className="text-[10px] font-mono uppercase font-bold text-gray-400 block">Revenue Earned</span>
                        <span className="text-lg font-black text-emerald-700 font-mono">
                          ₹{(sale.totalRevenue || sale.totalAmount || 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    {/* Middle Row: Sold Quantity & Rate */}
                    <div className="grid grid-cols-2 gap-2 bg-gray-50/80 p-3 rounded-xl border border-gray-100 text-xs">
                      <div>
                        <span className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block font-bold">Quantity Sold</span>
                        <span className="font-black text-gray-900 text-sm mt-0.5 block font-mono">
                          {sale.quantitySold || sale.quantity} {sale.unit || 'kg'}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] uppercase font-mono tracking-wider text-gray-400 block font-bold">Selling Price</span>
                        <span className="font-bold text-gray-700 text-xs mt-0.5 block font-mono">
                          ₹{sale.pricePerUnit || (sale.crop ? sale.crop.price : '—')} / {sale.unit || 'kg'}
                        </span>
                      </div>
                    </div>

                    {/* Buyer Information Card */}
                    <div className="flex flex-col gap-2 bg-emerald-50/40 p-3.5 rounded-xl border border-emerald-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs">
                            {sale.buyerName ? sale.buyerName[0] : 'B'}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-gray-900 block">{sale.buyerName || 'Local Buyer'}</span>
                            <span className="text-[10px] text-gray-500 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-emerald-600" />
                              {sale.buyerAddress || 'Local Area Delivery'}
                            </span>
                          </div>
                        </div>
                      </div>

                      {sale.notes && (
                        <p className="text-[11px] text-gray-600 italic bg-white/80 p-2 rounded-lg border border-emerald-100 mt-1">
                          "{sale.notes}"
                        </p>
                      )}

                      {/* Contact Action Buttons */}
                      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-emerald-100">
                        {sale.buyerPhone ? (
                          <>
                            <a
                              href={`tel:${sale.buyerPhone.replace(/\D/g, '')}`}
                              className="flex-1 h-8 rounded-lg bg-white border border-gray-200 hover:border-emerald-300 text-gray-700 hover:text-emerald-700 flex items-center justify-center gap-1.5 text-xs font-bold transition shadow-2xs"
                            >
                              <Phone className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Call Buyer</span>
                            </a>
                            <a
                              href={`https://wa.me/${sale.buyerPhone.replace(/\D/g, '').length === 10 ? '91' + sale.buyerPhone.replace(/\D/g, '') : sale.buyerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${sale.buyerName}, following up regarding your purchase of ${sale.quantitySold || sale.quantity} ${sale.unit || 'kg'} of ${sale.cropName} on AgriSaarthi.`)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex-1 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5 text-xs font-bold transition shadow-2xs"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              <span>WhatsApp</span>
                            </a>
                          </>
                        ) : (
                          <span className="text-[11px] text-gray-400 italic">No buyer phone recorded</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ACTIVE CROP LISTINGS SECTION */}
          <div className="flex flex-col gap-4 border-t border-gray-200 pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Package className="w-5 h-5 text-emerald-600" />
                  <span>My Active Crop Listings</span>
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">
                  Harvest listed in the marketplace for other buyers and dealers.
                </p>
              </div>
              <button
                onClick={handleOpenAddModal}
                className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Crop</span>
              </button>
            </div>

            {myCrops.length === 0 ? (
              <div className="bg-white shadow-sm p-10 text-center rounded-2xl border border-gray-200">
                <ShoppingBag className="w-10 h-10 text-gray-300 mx-auto mb-2.5" />
                <h5 className="text-sm font-bold text-gray-800">{t('marketplace.noCropsListed', 'You haven\'t listed any crops')}</h5>
                <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1 mb-4">
                  {t('marketplace.noCropsListedDesc', 'Post your harvest on the platform so buyers and dealers in your area can browse your listings and reach out.')}
                </p>
                <button
                  onClick={handleOpenAddModal}
                  className="mx-auto h-9 px-4 border border-emerald-600 text-emerald-700 hover:bg-emerald-50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('marketplace.addListing')}</span>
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
                        ₹{crop.price} / {crop.unit || 'kg'}
                      </span>
                      {crop.status === 'sold_out' && (
                        <span className="absolute top-3 left-3 px-2.5 py-1.5 rounded-full bg-red-600 text-white text-[10px] font-mono font-bold uppercase shadow-sm">
                          Sold Out
                        </span>
                      )}
                    </div>

                    {/* Info details */}
                    <div className="p-5 flex-1 flex flex-col gap-2">
                      <div className="flex justify-between items-start">
                        <h4 className="text-base font-bold text-gray-900">{getTranslatedCrop(crop.cropName)}</h4>
                        <span className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200 font-semibold font-mono">
                          {crop.quantity} {crop.unit || 'kg'} in stock
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-gray-500 text-xs mt-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{getTranslatedDistrict(crop.location)}</span>
                      </div>

                      {/* Sold quantity indicator */}
                      {parseFloat(crop.soldQuantity) > 0 && (
                        <div className="flex items-center justify-between text-xs text-emerald-800 bg-emerald-50/70 px-3 py-1.5 rounded-xl border border-emerald-100 mt-1 font-semibold">
                          <span>Sold to date:</span>
                          <span className="font-bold font-mono">{crop.soldQuantity} {crop.unit || 'kg'}</span>
                        </div>
                      )}

                      {/* Interest count badge */}
                      <div className="mt-2 bg-gray-50 border border-gray-100 p-3 rounded-xl flex justify-between items-center">
                        <span className="text-[10px] uppercase font-mono tracking-wider font-bold text-gray-500">{t('marketplace.inquiriesReceived', 'Inquiries Received')}</span>
                        <button
                          onClick={() => setViewingInterestsForCrop(crop)}
                          className="text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                        >
                          {crop.buyerInterest?.length || 0} {t('marketplace.inquiries', 'Inquiries')}
                        </button>
                      </div>
                    </div>

                    {/* Actions footer */}
                    <div className="px-5 pb-5 pt-0 flex gap-2 border-t border-gray-100 pt-3">
                      <button
                        onClick={() => handleOpenEditModal(crop)}
                        className="flex-1 h-9 rounded-xl bg-white border border-gray-200 text-gray-600 hover:text-emerald-600 hover:border-emerald-300 hover:bg-emerald-50 flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer shadow-sm"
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
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Crop Name selector */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Product / Crop Name</label>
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

                {/* Total Quantity Available (KG) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Total Quantity Available (KG)</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={formQuantity}
                    onChange={(e) => setFormQuantity(e.target.value)}
                    placeholder="e.g. 100"
                    className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all"
                  />
                </div>

                {/* Amount Per KG */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Amount Per KG (₹)</label>
                  <div className="relative">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      required
                      value={formPrice}
                      onChange={(e) => setFormPrice(e.target.value)}
                      placeholder="e.g. 40"
                      className="w-full h-12 px-4 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all"
                    />
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center gap-1 bg-gray-50 px-2 py-1 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-green-700 font-bold">/ KG</span>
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

                {/* Location / Working Place */}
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

                {/* Total Estimated Amount Display Card */}
                <div className="md:col-span-2 p-4 bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 rounded-2xl flex items-center justify-between shadow-sm">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-800 font-bold">
                      Total Estimated Amount
                    </span>
                    <span className="text-[10px] text-emerald-600 mt-0.5 font-medium">
                      {parseFloat(formQuantity) > 0 && parseFloat(formPrice) > 0
                        ? `${parseFloat(formQuantity)} KG × ₹${parseFloat(formPrice)} / KG`
                        : 'Auto-calculated: Available KG × Amount Per KG'}
                    </span>
                  </div>
                  <div className="text-xl md:text-2xl font-black text-emerald-900 tracking-tight">
                    ₹{totalEstimatedAmount.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                  </div>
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
                      <span>{formImagePreview ? 'Change Selected Image' : 'Upload Product Image (JPEG, PNG, WebP — Max 5MB)'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/jpg"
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
      {/* RECORD OFFLINE / DIRECT SALE MODAL */}
      {showRecordSaleModal && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white border border-gray-200 rounded-3xl p-6 md:p-8 relative overflow-y-auto max-h-[90vh] shadow-2xl">
            <button
              onClick={() => setShowRecordSaleModal(false)}
              className="absolute right-6 top-6 p-1.5 rounded-lg bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-900 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                <Scale className="w-4 h-4 text-emerald-700" />
              </div>
              <h3 className="text-xl font-bold tracking-wide text-gray-900">
                Record Direct / Offline Sale
              </h3>
            </div>
            <p className="text-xs text-gray-500 mb-6">
              Record sales made directly to local buyers, dealers, or mandi merchants. This updates your sold kg and Total Revenue.
            </p>

            <form onSubmit={handleRecordSaleSubmit} className="flex flex-col gap-4 text-xs font-semibold">
              {/* Select from listed crops or other */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Select Listed Crop</label>
                  <select
                    value={recordForm.cropId}
                    onChange={(e) => {
                      const selectedId = e.target.value;
                      if (!selectedId) {
                        setRecordForm(prev => ({ ...prev, cropId: '', cropName: 'Coconut', price: '' }));
                      } else {
                        const selectedCrop = myCrops.find(c => (c.id || c._id) === selectedId);
                        if (selectedCrop) {
                          setRecordForm(prev => ({
                            ...prev,
                            cropId: selectedId,
                            cropName: selectedCrop.cropName,
                            price: selectedCrop.price || ''
                          }));
                        }
                      }
                    }}
                    className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition appearance-none cursor-pointer"
                  >
                    <option value="">-- Other / Custom Produce --</option>
                    {myCrops.map(c => (
                      <option key={c.id || c._id} value={c.id || c._id}>
                        {getTranslatedCrop(c.cropName)} ({c.quantity} {c.unit || 'kg'} available)
                      </option>
                    ))}
                  </select>
                </div>

                {!recordForm.cropId && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Crop / Produce Name</label>
                    <input
                      type="text"
                      required
                      value={recordForm.cropName}
                      onChange={(e) => setRecordForm(prev => ({ ...prev, cropName: e.target.value }))}
                      placeholder="e.g. Coconut, Rubber, Tomato..."
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                    />
                  </div>
                )}
              </div>

              {/* Quantity Sold & Price */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Quantity Sold (KG)</label>
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    required
                    value={recordForm.quantity}
                    onChange={(e) => setRecordForm(prev => ({ ...prev, quantity: e.target.value }))}
                    placeholder="e.g. 50"
                    className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Selling Price Per KG (₹)</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={recordForm.price}
                    onChange={(e) => setRecordForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="e.g. 40"
                    className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                  />
                </div>
              </div>

              {/* Revenue Preview Banner */}
              <div className="p-3.5 bg-gradient-to-r from-emerald-50 to-green-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-800 font-bold block">
                    Calculated Revenue Earned
                  </span>
                  <span className="text-[10px] text-emerald-600">
                    {parseFloat(recordForm.quantity) > 0 && parseFloat(recordForm.price) > 0
                      ? `${parseFloat(recordForm.quantity)} KG × ₹${parseFloat(recordForm.price)} / KG`
                      : 'Quantity × Price'}
                  </span>
                </div>
                <div className="text-xl font-black text-emerald-900 font-mono">
                  ₹{Math.max(0, (parseFloat(recordForm.quantity) || 0) * (parseFloat(recordForm.price) || 0)).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                </div>
              </div>

              {/* Buyer Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Buyer Full Name *</label>
                  <input
                    type="text"
                    required
                    value={recordForm.buyerName}
                    onChange={(e) => setRecordForm(prev => ({ ...prev, buyerName: e.target.value }))}
                    placeholder="e.g. Suresh Kumar (Fresh Veggies)"
                    className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Buyer Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={recordForm.buyerPhone}
                    onChange={(e) => setRecordForm(prev => ({ ...prev, buyerPhone: e.target.value }))}
                    placeholder="10-digit mobile number..."
                    className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Delivery / Mandi Location</label>
                  <input
                    type="text"
                    value={recordForm.buyerAddress}
                    onChange={(e) => setRecordForm(prev => ({ ...prev, buyerAddress: e.target.value }))}
                    placeholder="e.g. Kottayam Market, Baker Junction..."
                    className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Payment Method</label>
                  <select
                    value={recordForm.paymentMethod}
                    onChange={(e) => setRecordForm(prev => ({ ...prev, paymentMethod: e.target.value }))}
                    className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition appearance-none cursor-pointer"
                  >
                    <option value="Direct Cash">Direct Cash</option>
                    <option value="UPI / GPay / PhonePe">UPI (GPay / PhonePe / Paytm)</option>
                    <option value="Direct Bank Transfer (NEFT/IMPS)">Direct Bank Transfer</option>
                    <option value="Mandi Cheque / Settlement">Mandi Cheque / Settlement</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Notes / Deal Memo (Optional)</label>
                <input
                  type="text"
                  value={recordForm.notes}
                  onChange={(e) => setRecordForm(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="e.g. Direct farm gate pickup, payment settled in full..."
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                />
              </div>

              <div className="flex gap-3 mt-3">
                <button
                  type="button"
                  onClick={() => setShowRecordSaleModal(false)}
                  className="flex-1 h-11 rounded-xl border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 font-bold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordForm.submitting}
                  className="flex-1 h-11 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>{recordForm.submitting ? 'Saving Sale...' : 'Save Sale & Add Revenue'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CART CHECKOUT CONFIRMATION MODAL */}
      {showCheckoutModal && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white border border-gray-200 rounded-3xl p-6 md:p-8 relative shadow-2xl">
            <button
              onClick={() => setShowCheckoutModal(false)}
              className="absolute right-6 top-6 p-1.5 rounded-lg bg-gray-100 border border-gray-200 text-gray-500 hover:text-gray-900 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-xl font-bold tracking-wide text-gray-900 flex items-center gap-2 mb-2">
              <ShoppingBag className="w-5 h-5 text-emerald-600" />
              <span>Confirm Harvest Order</span>
            </h3>
            <p className="text-xs text-gray-500 mb-5">
              Confirm your contact details so the farmer receives your order, records the sale, and coordinates delivery.
            </p>

            <form onSubmit={handleConfirmCartCheckout} className="flex flex-col gap-4 text-xs font-semibold">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Your Full Name *</label>
                <input
                  type="text"
                  required
                  value={checkoutForm.buyerName}
                  onChange={(e) => setCheckoutForm(prev => ({ ...prev, buyerName: e.target.value }))}
                  placeholder="Enter your name..."
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Contact Phone Number *</label>
                <input
                  type="tel"
                  required
                  value={checkoutForm.buyerPhone}
                  onChange={(e) => setCheckoutForm(prev => ({ ...prev, buyerPhone: e.target.value }))}
                  placeholder="10-digit mobile number for order coordination..."
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase font-mono tracking-widest text-gray-500 font-bold">Delivery Address / Location</label>
                <input
                  type="text"
                  value={checkoutForm.buyerAddress}
                  onChange={(e) => setCheckoutForm(prev => ({ ...prev, buyerAddress: e.target.value }))}
                  placeholder="Town, landmark, or delivery address..."
                  className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                />
              </div>

              {/* Items summary */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200">
                <div className="text-[10px] font-mono uppercase font-bold text-gray-400 mb-2">Order Summary ({cart.length} item(s))</div>
                <div className="flex flex-col gap-1.5 max-h-32 overflow-y-auto">
                  {cart.map(item => (
                    <div key={item.id} className="flex justify-between items-center text-xs">
                      <span className="text-gray-700">{item.cropName} × {item.quantity} {item.unit}</span>
                      <span className="font-bold text-gray-900 font-mono">₹{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center text-xs font-black text-gray-900 border-t border-gray-200 pt-2 mt-2">
                  <span>Grand Total:</span>
                  <span className="font-mono text-emerald-800 text-sm">
                    ₹{cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)}
                  </span>
                </div>
              </div>

              <div className="flex gap-3 mt-2">
                <button
                  type="button"
                  onClick={() => setShowCheckoutModal(false)}
                  className="flex-1 h-11 rounded-xl border border-gray-300 text-gray-700 bg-white hover:bg-gray-50 font-bold transition cursor-pointer"
                >
                  Back to Cart
                </button>
                <button
                  type="submit"
                  disabled={checkoutForm.submitting}
                  className="flex-1 h-11 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>{checkoutForm.submitting ? 'Placing Order...' : 'Confirm & Place Order'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
