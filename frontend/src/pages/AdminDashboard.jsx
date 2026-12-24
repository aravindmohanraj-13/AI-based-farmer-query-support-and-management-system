import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { KERALA_DISTRICTS } from '../data/keralaDistricts';
import { 
  BarChart3, Database, ShieldAlert, Sparkles, User, Hammer, 
  TrendingUp, AlertTriangle, Plus, Trash2, Edit, Settings, Key, 
  Upload, FileText, CheckCircle2, X, Search, Users, Shield, 
  CheckCircle, Clock, RefreshCw, MessageSquare, LayoutDashboard,
  UserCog, MessageSquareMore, ShieldCheck, HelpCircle, Send, ArrowRight, ExternalLink
} from 'lucide-react';

import { useLocation, useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const { token, user } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const [activeTab, setActiveTab] = useState('analytics');

  // Sync tab state with URL path
  useEffect(() => {
    if (currentPath.includes('/admin/farmers')) {
      setActiveTab('farmers');
    } else if (currentPath.includes('/admin/experts')) {
      setActiveTab('experts');
    } else if (currentPath.includes('/admin/queries')) {
      setActiveTab('queries');
    } else if (currentPath.includes('/admin/feedbacks')) {
      setActiveTab('feedbacks');
    } else if (currentPath.includes('/admin/knowledge-gaps') || currentPath.includes('/admin/knowledge-base')) {
      setActiveTab('knowledge-gaps');
    } else if (currentPath.includes('/admin/system-settings')) {
      setActiveTab('settings');
    } else if (currentPath === '/admin') {
      setActiveTab('analytics');
    }
  }, [currentPath]);

  const [stats, setStats] = useState(null);
  const [kbArticles, setKbArticles] = useState([]);
  const [experts, setExperts] = useState([]);
  const [farmers, setFarmers] = useState([]);
  const [queries, setQueries] = useState([]);
  const [feedbacks, setFeedbacks] = useState([]);
  const [resolutions, setResolutions] = useState({});
  const [loading, setLoading] = useState(true);

  // Success/Error notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // ----------------------------------------------------
  // EXPERT FORM STATES
  // ----------------------------------------------------
  const [showExpertForm, setShowExpertForm] = useState(false);
  const [editingExpertId, setEditingExpertId] = useState(null);
  const [expertForm, setExpertForm] = useState({
    fullName: '',
    username: '',
    password: '',
    phone: '',
    email: '',
    district: 'Kottayam',
    specialization: 'Crop Disease',
    experience: '',
    crops: 'Banana, Coconut, Paddy'
  });
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);
  const [resetPassUser, setResetPassUser] = useState(null);
  const [newResetPassword, setNewResetPassword] = useState('');

  // ----------------------------------------------------
  // FARMER MANAGEMENT STATES
  // ----------------------------------------------------
  const [farmerSearch, setFarmerSearch] = useState('');
  const [debouncedFarmerSearch, setDebouncedFarmerSearch] = useState('');
  const [showFarmerForm, setShowFarmerForm] = useState(false);
  const [editingFarmerId, setEditingFarmerId] = useState(null);
  const [farmerForm, setFarmerForm] = useState({
    fullName: '',
    username: '',
    password: '',
    phone: '',
    email: '',
    district: 'Thrissur',
    language: 'en',
    farmSize: '2.5',
    primaryCrop: 'Banana',
    farmingType: 'Organic',
    village: ''
  });

  // Debounce farmer search (350ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedFarmerSearch(farmerSearch);
    }, 350);
    return () => clearTimeout(handler);
  }, [farmerSearch]);

  // ----------------------------------------------------
  // QUERY MANAGEMENT STATES
  // ----------------------------------------------------
  const [queryFilters, setQueryFilters] = useState({
    status: '',
    expert_id: '',
    district: ''
  });

  // ----------------------------------------------------
  // KB ARTICLE FORM STATES
  // ----------------------------------------------------
  const [showKbForm, setShowKbForm] = useState(false);
  const [editingKbId, setEditingKbId] = useState(null);
  const [kbForm, setKbForm] = useState({
    crop: 'Coconut',
    problem: '',
    solution: '',
    prevention: '',
    district: '',
    season: '',
    category: 'Crop Disease',
    images: [],
    references: []
  });
  const [tempReference, setTempReference] = useState('');

  // File Upload states
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadType, setUploadType] = useState('image'); // image or pdf
  const [uploading, setUploading] = useState(false);

  // ----------------------------------------------------
  // SETTINGS STATE
  // ----------------------------------------------------
  const [adminPassword, setAdminPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // ML Playground state
  const [mlInput, setMlInput] = useState({
    crop: 'Coconut',
    district: 'Kottayam',
    temperature: 28,
    humidity: 80,
    rainfall: 150,
    soil_ph: 6.5
  });
  const [mlOutput, setMlOutput] = useState(null);
  const [mlLoading, setMlLoading] = useState(false);

  // ----------------------------------------------------
  // EMERGENCY BROADCAST STATES
  // ----------------------------------------------------
  const [emergencyAlerts, setEmergencyAlerts] = useState([]);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);
  const [broadcastingEmergency, setBroadcastingEmergency] = useState(false);
  const [emergencyForm, setEmergencyForm] = useState({
    title: '',
    district: 'All Districts',
    severity: 'Critical Alert',
    message: '',
    affectedCrops: 'All Crops'
  });

  // Farmer District Breakdown Graph View States
  const [districtGraphMetric, setDistrictGraphMetric] = useState('all'); // 'all' | 'farmers' | 'queries'
  const [showAllDistrictsInGraph, setShowAllDistrictsInGraph] = useState(false);

  // ----------------------------------------------------
  // DATA FETCHING
  // ----------------------------------------------------
  const loadAllData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const statsRes = await api.getAdminStats(token);
      const kbRes = await api.getKBArticles(token);
      const expRes = await api.getExperts(token);
      const farmRes = await api.getFarmers(token);
      const queryRes = await api.getAllQueries({}, token);
      const feedRes = await api.getAdminFeedbacks(token);
      const emgRes = await api.getEmergencyAlerts('', token);

      if (statsRes.success) setStats(statsRes.data);
      if (kbRes.success) setKbArticles(kbRes.data);
      if (expRes.success) setExperts(expRes.data);
      if (farmRes.success) setFarmers(farmRes.data);
      if (queryRes.success) setQueries(queryRes.data);
      if (feedRes.success) setFeedbacks(feedRes.data);
      if (emgRes.success) setEmergencyAlerts(emgRes.data || []);
    } catch (error) {
      console.error('Error fetching admin dashboard data:', error);
      setErrorMsg('Failed to load data from backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadAllData();
    }
  }, [token]);

  const triggerToast = (msg, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(''), 4000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(''), 4000);
    }
  };

  // ----------------------------------------------------
  // EMERGENCY BROADCAST ACTIONS
  // ----------------------------------------------------
  const handleBroadcastEmergency = async (e) => {
    e.preventDefault();
    if (!emergencyForm.title || !emergencyForm.message) {
      triggerToast('Alert Title and Emergency Message are required', true);
      return;
    }
    setBroadcastingEmergency(true);
    try {
      const res = await api.broadcastEmergencyAlert(emergencyForm, token);
      if (res.success) {
        triggerToast(res.message || 'District emergency alert broadcasted successfully!');
        setEmergencyForm({
          title: '',
          district: 'All Districts',
          severity: 'Critical Alert',
          message: '',
          affectedCrops: 'All Crops'
        });
        setShowEmergencyModal(false);
        loadAllData();
      } else {
        triggerToast(res.message || 'Failed to broadcast emergency alert', true);
      }
    } catch (err) {
      triggerToast('Emergency broadcast failed. Connection error.', true);
    } finally {
      setBroadcastingEmergency(false);
    }
  };

  const handleDeleteEmergency = async (id) => {
    try {
      const res = await api.deleteEmergencyAlert(id, token);
      if (res.success) {
        triggerToast('Emergency alert revoked successfully');
        loadAllData();
      } else {
        triggerToast('Failed to revoke emergency alert', true);
      }
    } catch (err) {
      triggerToast('Failed to revoke emergency alert', true);
    }
  };

  // ----------------------------------------------------
  // EXPERT ACTIONS
  // ----------------------------------------------------
  const handleExpertSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingExpertId) {
        // Edit Expert
        const res = await api.updateExpert(editingExpertId, expertForm, token);
        if (res.success) {
          triggerToast('Expert profile updated successfully');
          setShowExpertForm(false);
          setEditingExpertId(null);
          loadAllData();
        } else {
          triggerToast(res.message, true);
        }
      } else {
        // Add Expert
        if (!expertForm.password) {
          triggerToast('Password is required for new Experts', true);
          return;
        }
        const res = await api.addExpert(expertForm, token);
        if (res.success) {
          triggerToast('Expert account created successfully');
          setShowExpertForm(false);
          setExpertForm({
            fullName: '',
            username: '',
            password: '',
            phone: '',
            email: '',
            district: 'Kottayam',
            specialization: 'Crop Disease',
            experience: '',
            crops: 'Banana, Coconut, Paddy'
          });
          loadAllData();
        } else {
          triggerToast(res.message, true);
        }
      }
    } catch (e) {
      triggerToast('Error processing expert details', true);
    }
  };

  const handleEditExpertClick = (exp) => {
    setEditingExpertId(exp.id);
    setExpertForm({
      fullName: exp.fullName,
      username: exp.username,
      password: '', // blank password during update
      phone: exp.phone,
      email: exp.email,
      district: exp.district || 'Kottayam',
      specialization: exp.specialization,
      experience: exp.experience,
      crops: exp.crops || 'Banana, Coconut, Paddy'
    });
    setShowExpertForm(true);
  };

  const handleDeleteExpert = async (id) => {
    if (!window.confirm('Are you sure you want to delete this Expert account?')) return;
    try {
      const res = await api.deleteExpert(id, token);
      if (res.success) {
        triggerToast('Expert account deleted');
        loadAllData();
      } else {
        triggerToast(res.message, true);
      }
    } catch (e) {
      triggerToast('Failed to delete expert', true);
    }
  };

  const handleToggleExpertStatus = async (id) => {
    try {
      const res = await api.toggleExpertStatus(id, token);
      if (res.success) {
        triggerToast(res.message);
        loadAllData();
      }
    } catch (e) {
      triggerToast('Status update failed', true);
    }
  };

  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!newResetPassword || newResetPassword.length < 6) {
      triggerToast('Password must be at least 6 characters', true);
      return;
    }
    try {
      const res = await api.resetExpertPassword(resetPassUser.id, newResetPassword, token);
      if (res.success) {
        triggerToast(`Password reset successfully for ${resetPassUser.fullName}`);
        setShowPasswordResetModal(false);
        setResetPassUser(null);
        setNewResetPassword('');
      } else {
        triggerToast(res.message, true);
      }
    } catch (e) {
      triggerToast('Failed to reset password', true);
    }
  };

  // ----------------------------------------------------
  // FARMER ACTIONS
  // ----------------------------------------------------
  const handleToggleFarmerStatus = async (id) => {
    try {
      const res = await api.toggleFarmerStatus(id, token);
      if (res.success) {
        triggerToast(res.message);
        loadAllData();
      }
    } catch (e) {
      triggerToast('Failed to toggle status', true);
    }
  };

  const handleEditFarmerClick = (farm) => {
    setEditingFarmerId(farm.id);
    setFarmerForm({
      fullName: farm.fullName || farm.username || '',
      username: farm.username || '',
      password: '',
      phone: farm.phone || '',
      email: farm.email || '',
      district: farm.district || 'Thrissur',
      language: farm.language || 'en',
      farmSize: farm.farmSize || '2.5',
      primaryCrop: farm.primaryCrop || 'Banana',
      farmingType: farm.farmingType || 'Commercial',
      village: farm.village || farm.location || ''
    });
    setShowFarmerForm(true);
  };

  const handleFarmerSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingFarmerId) {
        // Edit Farmer - Preserves farmerId and user account
        const res = await api.updateFarmer(editingFarmerId, farmerForm, token);
        if (res.success) {
          triggerToast('Farmer profile details updated successfully');
          setShowFarmerForm(false);
          setEditingFarmerId(null);
          loadAllData();
        } else {
          triggerToast(res.message || 'Failed to update farmer details', true);
        }
      } else {
        // Register New Farmer
        if (!farmerForm.password) {
          triggerToast('Password is required for new Farmers', true);
          return;
        }
        const res = await api.addFarmer(farmerForm, token);
        if (res.success) {
          triggerToast('Farmer account created successfully');
          setShowFarmerForm(false);
          setFarmerForm({
            fullName: '',
            username: '',
            password: '',
            phone: '',
            email: '',
            district: 'Thrissur',
            language: 'en',
            farmSize: '2.5',
            primaryCrop: 'Banana',
            farmingType: 'Organic',
            village: ''
          });
          loadAllData();
        } else {
          triggerToast(res.message, true);
        }
      }
    } catch (err) {
      console.error('Farmer submit error:', err);
      triggerToast(err.message || 'Failed to save farmer details', true);
    }
  };

  const filteredFarmers = farmers.filter(farm => {
    if (!debouncedFarmerSearch.trim()) return true;
    const term = debouncedFarmerSearch.toLowerCase();
    const id = String(farm.id || '').toLowerCase();
    const name = (farm.fullName || '').toLowerCase();
    const username = (farm.username || '').toLowerCase();
    const phone = (farm.phone || '').toLowerCase();
    const email = (farm.email || '').toLowerCase();
    const district = (farm.district || '').toLowerCase();
    const village = (farm.village || farm.location || '').toLowerCase();
    const crop = (farm.primaryCrop || '').toLowerCase();

    return id.includes(term) ||
      name.includes(term) ||
      username.includes(term) ||
      phone.includes(term) ||
      email.includes(term) ||
      district.includes(term) ||
      village.includes(term) ||
      crop.includes(term);
  });

  // ----------------------------------------------------
  // QUERY ACTIONS
  // ----------------------------------------------------
  const getOrderedExpertsForQuery = (query) => {
    if (!query) return experts;
    const queryDomain = (query.domain || '').trim().toLowerCase();
    const queryCrop = (query.crop || '').trim().toLowerCase();

    return experts.map(e => {
      let score = 0;
      const spec = (e.specialization || '').trim().toLowerCase();
      if (spec === queryDomain) {
        score += 50;
      }
      const expertCrops = (e.crops || '').toLowerCase().split(',').map(c => c.trim());
      if (queryCrop && queryCrop !== 'unknown' && expertCrops.includes(queryCrop)) {
        score += 25;
      }
      return { ...e, matchScore: score };
    }).sort((a, b) => b.matchScore - a.matchScore);
  };

  const handleReassignQuery = async (queryId, expertId) => {
    if (!expertId) return;
    try {
      const res = await api.reassignQuery(queryId, expertId, token);
      if (res.success) {
        triggerToast('Query successfully reassigned to specialist');
        loadAllData();
      } else {
        triggerToast(res.message, true);
      }
    } catch (e) {
      triggerToast('Failed to reassign query', true);
    }
  };

  const filteredQueries = queries.filter(q => {
    if (queryFilters.status && q.status !== queryFilters.status) return false;
    if (queryFilters.expert_id && q.expert_id !== queryFilters.expert_id) return false;
    if (queryFilters.district && q.district !== queryFilters.district) return false;
    return true;
  });

  // ----------------------------------------------------
  // KB ARTICLE ACTIONS & FILES UPLOAD
  // ----------------------------------------------------
  const handleKbSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.addKBArticle(kbForm, token);
      if (res.success) {
        triggerToast('Article added successfully to Knowledge Base');
        setShowKbForm(false);
        setKbForm({
          crop: 'Coconut',
          problem: '',
          solution: '',
          prevention: '',
          district: '',
          season: '',
          category: 'Crop Disease',
          images: [],
          references: []
        });
        loadAllData();
      } else {
        triggerToast(res.message, true);
      }
    } catch (e) {
      triggerToast('Failed to save article', true);
    }
  };

  const handleDeleteKb = async (id) => {
    if (!window.confirm('Are you sure you want to delete this article?')) return;
    try {
      const res = await api.deleteKBArticle(id, token);
      if (res.success) {
        triggerToast('Knowledge Base article deleted');
        loadAllData();
      } else {
        triggerToast(res.message, true);
      }
    } catch (e) {
      triggerToast('Failed to delete article', true);
    }
  };

  const handleFileUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      triggerToast('Please select a file to upload', true);
      return;
    }
    setUploading(true);
    const formData = new FormData();
    formData.append('file', uploadFile);

    try {
      const res = await api.uploadFile(formData, token);
      if (res.success) {
        triggerToast('File uploaded successfully!');
        if (uploadType === 'image') {
          setKbForm(prev => ({
            ...prev,
            images: [...prev.images, res.url]
          }));
        } else {
          setKbForm(prev => ({
            ...prev,
            references: [...prev.references, `Document: ${res.url}`]
          }));
        }
        setUploadFile(null);
      } else {
        triggerToast(res.message, true);
      }
    } catch (error) {
      triggerToast('Upload failed. Connection error.', true);
    } finally {
      setUploading(false);
    }
  };

  const addReference = () => {
    if (tempReference.trim()) {
      setKbForm(prev => ({
        ...prev,
        references: [...prev.references, tempReference.trim()]
      }));
      setTempReference('');
    }
  };

  // ----------------------------------------------------
  // ADMIN SETTINGS ACTIONS
  // ----------------------------------------------------
  const handleAdminPasswordSubmit = async (e) => {
    e.preventDefault();
    if (adminPassword.newPassword !== adminPassword.confirmPassword) {
      triggerToast('New passwords do not match', true);
      return;
    }
    if (adminPassword.newPassword.length < 6) {
      triggerToast('Password must be at least 6 characters long', true);
      return;
    }
    try {
      const res = await api.changePassword({
        currentPassword: adminPassword.currentPassword,
        newPassword: adminPassword.newPassword
      }, token);

      if (res.success) {
        triggerToast('Administrator password updated successfully!');
        setAdminPassword({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        triggerToast(res.message, true);
      }
    } catch (error) {
      triggerToast('Connection error. Password update failed.', true);
    }
  };

  // ----------------------------------------------------
  // ML SIMULATION
  // ----------------------------------------------------
  const runMLSimulation = async (e) => {
    e.preventDefault();
    setMlLoading(true);
    setMlOutput(null);
    try {
      const res = await api.predictML(mlInput);
      setMlOutput(res);
    } catch (error) {
      triggerToast('ML Playground failed', true);
    } finally {
      setMlLoading(false);
    }
  };

  // Report Export
  const exportPDFReport = () => {
    if (!stats) return;
    try {
      const printWindow = window.open('', '_blank');
      printWindow.document.write(`
        <html>
          <head>
            <title>AgriSaarthi AI: System Analytics</title>
            <style>
              body { font-family: sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
              h1 { color: #059669; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px; }
              h2 { color: #0f766e; margin-top: 30px; border-bottom: 1px solid #f1f5f9; padding-bottom: 5px; }
              .metrics { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0; }
              .card { border: 1px solid #cbd5e1; padding: 15px; border-radius: 12px; background: #f8fafc; }
              .val { font-size: 20px; font-weight: bold; color: #059669; margin-top: 5px; }
              ul { padding-left: 20px; margin-top: 15px; }
              li { margin-bottom: 15px; }
            </style>
          </head>
          <body>
            <h1>AgriSaarthi AI System Performance Report</h1>
            <p style="color: #64748b; font-size: 13px;">Generated on: ${new Date().toLocaleString()}</p>
            
            <h2>Core KPI Indicators</h2>
            <div class="metrics">
              <div class="card">
                <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600;">Total Queries Logged</div>
                <div class="val">${stats.totalQueries}</div>
              </div>
              <div class="card">
                <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600;">AI Auto-Resolution Rate</div>
                <div class="val">${stats.aiResolutionRate}%</div>
              </div>
              <div class="card">
                <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600;">Expert Escalation Rate</div>
                <div class="val">${stats.expertResolutionRate}%</div>
              </div>
              <div class="card">
                <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600;">Average Satisfaction Rating</div>
                <div class="val">${stats.averageSatisfaction} / 5</div>
              </div>
            </div>

            <h2>Identified Knowledge Gaps</h2>
            <ul>
              ${stats.kbGaps?.map(gap => `
                <li>
                  <strong>Domain Sector: ${gap.domain}</strong> (Failure Frequency: ${gap.frequency})<br/>
                  <span style="color: #475569;">Recommendation: ${gap.recommendation}</span>
                </li>
              `).join('') || '<li>No gaps identified. RAG corpus matches all queries.</li>'}
            </ul>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    } catch (err) {
      console.error(err);
      window.print();
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'resolved_ai':
        return <span className="px-2 py-0.5 rounded-full bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-[10px] font-semibold">Resolved AI</span>;
      case 'resolved_expert':
        return <span className="px-2 py-0.5 rounded-full bg-cyan-950/40 border border-cyan-500/20 text-cyan-400 text-[10px] font-semibold">Resolved Expert</span>;
      case 'pending_expert':
        return <span className="px-2 py-0.5 rounded-full bg-amber-950/40 border border-amber-500/20 text-amber-400 text-[10px] font-semibold">Assigned Expert</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-400 text-[10px] font-semibold">Pending AI</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-green-600 animate-spin"></div>
        <span className="text-slate-500 font-mono tracking-widest text-xs uppercase">Loading Console...</span>
      </div>
    );
  }

  const districtsList = ['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur', 'Thiruvananthapuram', 'Kollam', 'Alappuzha', 'Malappuram', 'Kozhikode', 'Kannur'];

  // Derived metrics for Admin Dashboard
  const totalQueriesCount = queries.length || stats?.totalQueries || 0;
  const unsolvedQueries = queries.filter(q => {
    const s = (q.status || '').toLowerCase();
    return s.includes('pending') || s.includes('assigned') || s === 'escalated' || s === 'in_progress';
  });
  const aiResolvedCount = queries.filter(q => {
    const s = (q.status || '').toLowerCase();
    return s.includes('ai') && s.includes('resolve');
  }).length;
  const expertResolvedCount = queries.filter(q => {
    const s = (q.status || '').toLowerCase();
    return s.includes('expert') && s.includes('resolve');
  }).length;

  const activeFarmersCount = farmers.filter(f => f.status === 'active').length;
  const activeExpertsCount = experts.filter(e => e.status === 'active' || e.availability).length;

  // District distribution
  const districtDistribution = districtsList.map(dist => {
    const dFarmers = farmers.filter(f => (f.district || '').toLowerCase() === dist.toLowerCase());
    const dQueries = queries.filter(q => (q.district || '').toLowerCase() === dist.toLowerCase());
    const dCrops = [...new Set(dFarmers.map(f => f.primaryCrop).filter(Boolean))].slice(0, 3);
    return {
      district: dist,
      farmerCount: dFarmers.length,
      queryCount: dQueries.length,
      crops: dCrops.length > 0 ? dCrops.join(', ') : 'Paddy, Banana, Coconut'
    };
  });

  return (
    <div className="flex flex-col gap-6 w-full max-w-6xl mx-auto pb-10 admin-scoped-module">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-emerald-950/10 pb-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
            <Shield className="w-8 h-8 text-green-600" />
            <span>{t('admin.dashboardTitle')}</span>
          </h1>
          <p className="text-slate-500 text-sm">{t('admin.dashboardSubtitle')}</p>
        </div>
        <button
          onClick={loadAllData}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:border-green-200 hover:text-green-600 transition cursor-pointer shadow-sm"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Sync
        </button>
      </div>

      {/* Success/Error Alerts */}
      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/25 text-emerald-400 text-xs font-semibold animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-red-950/40 border border-red-500/25 text-red-400 text-xs font-semibold animate-fade-in">
          <AlertTriangle className="w-4 h-4 text-red-400" />
          <span>{errorMsg}</span>
        </div>
      )}


      {/* ---------------------------------------------------- */}
      {/* ANALYTICS TAB */}
      {/* ---------------------------------------------------- */}
      {/* ---------------------------------------------------- */}
      {/* ANALYTICS TAB (MAIN ADMIN DASHBOARD) */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'analytics' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          {/* Top KPI Metrics Row */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Total System Queries */}
            <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between border border-slate-800 shadow-sm hover:border-emerald-500/30 transition">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold">Total Queries Count</span>
                  <HelpCircle className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="text-3xl font-extrabold text-slate-100 font-mono mt-2 block">{totalQueriesCount}</span>
              </div>
              <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-800/80 text-[10px]">
                <span className="text-emerald-400 font-bold font-mono">AI: {aiResolvedCount || stats?.aiResolutionRate || 0}</span>
                <span className="text-slate-500">•</span>
                <span className="text-cyan-400 font-bold font-mono">Expert: {expertResolvedCount || 0}</span>
              </div>
            </div>

            {/* Expert Unsolved Queries */}
            <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between border border-amber-500/30 bg-amber-950/10 shadow-sm hover:border-amber-500/50 transition">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-amber-400 font-bold">Expert Unsolved Queries</span>
                  <AlertTriangle className="w-4 h-4 text-amber-400 animate-pulse" />
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-extrabold text-amber-400 font-mono">{unsolvedQueries.length}</span>
                  <span className="text-[10px] text-amber-300 font-semibold px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/30">
                    Needs Action
                  </span>
                </div>
              </div>
              <a href="#unsolved-queries-queue" className="text-[10px] text-amber-300 hover:text-amber-200 font-bold flex items-center gap-1 mt-3 pt-2 border-t border-amber-500/20">
                <span>View pending queue</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            </div>

            {/* Registered Farmers */}
            <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between border border-slate-800 shadow-sm hover:border-emerald-500/30 transition">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold">Registered Farmers</span>
                  <Users className="w-4 h-4 text-emerald-400" />
                </div>
                <span className="text-3xl font-extrabold text-slate-100 font-mono mt-2 block">{farmers.length}</span>
              </div>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-800/80 text-[10px]">
                <span className="text-emerald-400 font-bold font-mono">{activeFarmersCount} Active</span>
                <span className="text-slate-400">{districtsList.length} Districts</span>
              </div>
            </div>

            {/* Agriculture Specialists */}
            <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between border border-slate-800 shadow-sm hover:border-emerald-500/30 transition">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold">Agriculture Experts</span>
                  <UserCog className="w-4 h-4 text-cyan-400" />
                </div>
                <span className="text-3xl font-extrabold text-slate-100 font-mono mt-2 block">{experts.length}</span>
              </div>
              <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-800/80 text-[10px]">
                <span className="text-cyan-400 font-bold font-mono">{activeExpertsCount} On-Duty</span>
                <span className="text-amber-400 font-bold font-mono">★ {stats?.averageSatisfaction || '5.0'}/5</span>
              </div>
            </div>

            {/* Emergency District Alerts */}
            <div className="glass-panel p-5 rounded-2xl flex flex-col justify-between border border-red-500/30 bg-red-950/10 shadow-sm hover:border-red-500/50 transition">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-mono tracking-widest text-red-400 font-bold">Emergency Alerts</span>
                  <ShieldAlert className="w-4 h-4 text-red-500 animate-pulse" />
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-3xl font-extrabold text-red-400 font-mono">{emergencyAlerts.length}</span>
                  <span className="text-[10px] text-red-300 font-semibold px-2 py-0.5 rounded-full bg-red-950/60 border border-red-500/30">
                    Live Broadcast
                  </span>
                </div>
              </div>
              <button
                onClick={() => setShowEmergencyModal(true)}
                className="text-[10px] text-red-300 hover:text-white font-bold flex items-center gap-1 mt-3 pt-2 border-t border-red-500/20 cursor-pointer"
              >
                <span>+ Broadcast Alert</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Section 1: EXPERT UNSOLVED QUERIES QUEUE */}
          <div id="unsolved-queries-queue" className="glass-panel rounded-3xl p-6 flex flex-col gap-4 border border-amber-500/30 shadow-xl">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-950/60 text-amber-400 border border-amber-500/30">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-100 flex items-center gap-2">
                    <span>Expert Unsolved Queries Queue</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-950 text-amber-400 border border-amber-500/40 text-xs font-mono font-bold">
                      {unsolvedQueries.length} Pending
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Live agricultural queries requiring specialist review, diagnosis, or expert response.
                  </p>
                </div>
              </div>
              <button
                onClick={() => navigate('/admin/queries')}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:text-emerald-400 hover:border-emerald-500/40 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer self-start sm:self-auto"
              >
                <span>Open Query Management</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {unsolvedQueries.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center justify-center gap-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                <span className="text-sm font-bold text-slate-200">All Expert Queries Are Fully Resolved!</span>
                <p className="text-xs text-slate-400 max-w-md">
                  There are no pending queries awaiting specialist attention. Great work!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-semibold">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-3">Query ID</th>
                      <th className="py-3 px-3">Farmer &amp; District</th>
                      <th className="py-3 px-3">Crop &amp; Domain</th>
                      <th className="py-3 px-3">Question / Issue</th>
                      <th className="py-3 px-3">Assigned Specialist</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-slate-200">
                    {unsolvedQueries.slice(0, 6).map(q => (
                      <tr key={q.id || q._id} className="hover:bg-amber-950/10 transition">
                        <td className="py-3.5 px-3 font-mono text-[11px] text-amber-400 font-bold">
                          {q.id || q._id}
                        </td>
                        <td className="py-3.5 px-3">
                          <div>
                            <span className="font-bold text-slate-100 block">{q.farmer_name || 'Farmer'}</span>
                            <span className="text-[10px] text-slate-400 font-mono">{q.district || 'Kerala'}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold block w-fit mb-0.5">
                            {q.crop || 'Crop'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{q.domain || 'Agriculture'}</span>
                        </td>
                        <td className="py-3.5 px-3 max-w-xs">
                          <p className="text-slate-300 text-xs italic line-clamp-2">"{q.query || q.query_text}"</p>
                          <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                            Logged: {new Date(q.createdAt).toLocaleDateString()}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          {q.expert_name ? (
                            <span className="text-cyan-400 font-bold text-xs">{q.expert_name}</span>
                          ) : (
                            <span className="text-amber-400/80 font-mono text-[11px] italic">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="px-2 py-0.5 rounded-full bg-amber-950/50 border border-amber-500/30 text-amber-400 text-[10px] font-bold">
                            {q.status === 'pending_expert' ? 'Pending Specialist' : q.status === 'expert_assigned' ? 'In Progress' : 'Pending'}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <button
                            onClick={() => navigate('/admin/queries')}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm cursor-pointer transition"
                          >
                            Assign / Resolve
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section 2: DUAL GRIDS - FARMER DISTRICT BREAKDOWN GRAPH & EXPERT WORKLOAD MATRIX */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Col: FARMER DISTRICT BREAKDOWN (INTERACTIVE GRAPH) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="bg-white rounded-3xl p-6 flex flex-col gap-5 border border-[#DCEFD9] shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DCEFD9] pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32]">
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">Farmer District Breakdown</h3>
                      <p className="text-[11px] text-slate-500 font-medium">Regional distribution graph of registered farmers &amp; queries</p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/admin/farmers')}
                    className="text-xs text-[#2E7D32] hover:text-[#1B5E20] font-bold flex items-center gap-1 cursor-pointer self-start sm:self-center"
                  >
                    <span>Manage Farmers</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Graph View Selector & Quick Stats */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="inline-flex p-1 rounded-xl bg-[#F8FFF5] border border-[#DCEFD9] text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setDistrictGraphMetric('all')}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        districtGraphMetric === 'all'
                          ? 'bg-[#2E7D32] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      📊 Comparison
                    </button>
                    <button
                      type="button"
                      onClick={() => setDistrictGraphMetric('farmers')}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        districtGraphMetric === 'farmers'
                          ? 'bg-[#2E7D32] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      👨‍🌾 Farmers
                    </button>
                    <button
                      type="button"
                      onClick={() => setDistrictGraphMetric('queries')}
                      className={`px-3 py-1 rounded-lg transition cursor-pointer ${
                        districtGraphMetric === 'queries'
                          ? 'bg-[#0284C7] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      ❓ Queries
                    </button>
                  </div>

                  <span className="text-[10px] font-mono text-slate-500 bg-[#F8FFF5] px-2.5 py-1 rounded-lg border border-[#DCEFD9]">
                    14 Kerala Districts Mapped
                  </span>
                </div>

                {/* Graph Legend */}
                <div className="flex items-center gap-4 text-[10px] font-mono text-slate-600 px-1">
                  {(districtGraphMetric === 'all' || districtGraphMetric === 'farmers') && (
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2E7D32] inline-block shadow-xs"></span>
                      <span>Registered Farmers</span>
                    </div>
                  )}
                  {(districtGraphMetric === 'all' || districtGraphMetric === 'queries') && (
                    <div className="flex items-center gap-1.5 font-semibold">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#0284C7] inline-block shadow-xs"></span>
                      <span>Query Inquiries</span>
                    </div>
                  )}
                </div>

                {/* Regional Bar Graph Visualization */}
                {(() => {
                  const maxFarmers = Math.max(...districtDistribution.map(d => d.farmerCount), 1);
                  const maxQueries = Math.max(...districtDistribution.map(d => d.queryCount), 1);
                  const sorted = [...districtDistribution].sort((a, b) => {
                    const scoreA = a.queryCount * 2 + a.farmerCount * 8;
                    const scoreB = b.queryCount * 2 + b.farmerCount * 8;
                    return scoreB - scoreA;
                  });
                  const displayed = showAllDistrictsInGraph ? sorted : sorted.slice(0, 5);

                  return (
                    <div className="flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1">
                      {displayed.map((d, idx) => {
                        const farmerPct = Math.round((d.farmerCount / maxFarmers) * 100);
                        const queryPct = Math.round((d.queryCount / maxQueries) * 100);

                        return (
                          <div 
                            key={idx} 
                            className="p-3.5 rounded-2xl bg-[#F8FFF5] border border-[#DCEFD9] hover:border-[#2E7D32]/40 transition flex flex-col gap-2"
                          >
                            <div className="flex justify-between items-center text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-900">{d.district}</span>
                                <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">({d.crops})</span>
                              </div>
                              <div className="flex items-center gap-2 font-mono text-[11px]">
                                {(districtGraphMetric === 'all' || districtGraphMetric === 'farmers') && (
                                  <span className="text-[#2E7D32] font-bold bg-white px-2 py-0.5 rounded border border-[#C8E6C9] shadow-2xs">
                                    {d.farmerCount} Farmers
                                  </span>
                                )}
                                {(districtGraphMetric === 'all' || districtGraphMetric === 'queries') && (
                                  <span className="text-[#0284C7] font-bold bg-white px-2 py-0.5 rounded border border-sky-200 shadow-2xs">
                                    {d.queryCount} Queries
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Graphical Visual Bars */}
                            <div className="flex flex-col gap-1.5 pt-0.5">
                              {/* Farmers Bar */}
                              {(districtGraphMetric === 'all' || districtGraphMetric === 'farmers') && (
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-mono text-emerald-800 font-bold w-14 shrink-0">Farmers</span>
                                  <div className="h-2.5 flex-1 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-[#DCEFD9]">
                                    <div 
                                      className="h-full bg-gradient-to-r from-[#2E7D32] to-[#4CAF50] rounded-full transition-all duration-700 shadow-2xs"
                                      style={{ width: `${Math.max(farmerPct, d.farmerCount > 0 ? 8 : 2)}%` }}
                                      title={`${d.district}: ${d.farmerCount} Farmers (${farmerPct}%)`}
                                    />
                                  </div>
                                  <span className="text-[10px] font-mono text-slate-500 font-bold w-9 text-right">{farmerPct}%</span>
                                </div>
                              )}

                              {/* Queries Bar */}
                              {(districtGraphMetric === 'all' || districtGraphMetric === 'queries') && (
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] font-mono text-sky-800 font-bold w-14 shrink-0">Queries</span>
                                  <div className="h-2.5 flex-1 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-sky-100">
                                    <div 
                                      className="h-full bg-gradient-to-r from-[#0284C7] to-[#38BDF8] rounded-full transition-all duration-700 shadow-2xs"
                                      style={{ width: `${Math.max(queryPct, d.queryCount > 0 ? 8 : 2)}%` }}
                                      title={`${d.district}: ${d.queryCount} Queries (${queryPct}%)`}
                                    />
                                  </div>
                                  <span className="text-[10px] font-mono text-slate-500 font-bold w-9 text-right">{queryPct}%</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}

                      {/* Expand / Collapse All 14 Districts */}
                      <button
                        type="button"
                        onClick={() => setShowAllDistrictsInGraph(!showAllDistrictsInGraph)}
                        className="py-2 text-center text-xs font-bold text-[#2E7D32] hover:underline transition cursor-pointer"
                      >
                        {showAllDistrictsInGraph ? '▲ Show Top 5 Districts Only' : `▼ View All 14 Kerala Districts (${sorted.length})`}
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Right Col: EXPERT WORKLOAD & CASELOAD (ACCURATE LIVE PRESENCE) */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="bg-white rounded-3xl p-6 flex flex-col gap-4 border border-[#DCEFD9] shadow-sm">
                <div className="flex justify-between items-center border-b border-[#DCEFD9] pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32]">
                      <UserCog className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-slate-900 text-base">Expert Workload &amp; Caseload</h3>
                      <p className="text-[11px] text-slate-500 font-medium">Active agronomy specialists and resolution metrics</p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate('/admin/experts')}
                    className="text-xs text-[#2E7D32] hover:text-[#1B5E20] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>Manage Experts</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Experts List with Strict Real-time Presence */}
                <div className="flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {experts.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6 text-center">No expert profiles registered yet.</p>
                  ) : (
                    experts.map(exp => (
                      <div key={exp.id} className="p-3.5 rounded-2xl bg-[#F8FFF5] border border-[#DCEFD9] flex justify-between items-center hover:border-[#2E7D32]/40 transition">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs block">{exp.fullName}</span>
                            {/* Strict Presence: Only ACTIVE if expert is currently using/logged in inside the app */}
                            {exp.isOnline ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                                <span>Active</span>
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase inline-flex items-center gap-1.5 bg-slate-100 text-slate-500 border border-slate-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                <span>Offline</span>
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#2E7D32] font-semibold block mt-0.5">
                            {exp.specialization || 'Agronomist'} • {exp.district}
                          </span>
                        </div>
                        <div className="text-right flex flex-col items-end gap-1">
                          <span className="px-2.5 py-0.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-mono text-[11px] font-bold block shadow-2xs">
                            {exp.assignedQueries || 0} Assigned
                          </span>
                          <span className="text-[10px] text-emerald-700 font-mono font-bold">
                            {exp.resolvedQueries || 0} Solved
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section 3: DISTRICT EMERGENCY ALERT DISPATCHER */}
          <div className="bg-white rounded-3xl p-6 flex flex-col gap-5 border border-red-200 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-red-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-red-600 text-white shadow-md animate-pulse">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                    <span>District Emergency Notification Command Center</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-800 text-xs font-mono font-bold border border-red-200">
                      Live Broadcast
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Instantly broadcast emergency agricultural warnings (weather, floods, pests) directly to the notification bar of farmers in any district.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowEmergencyModal(true)}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md hover:shadow-lg cursor-pointer transition self-start sm:self-auto active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>New District Emergency Broadcast</span>
              </button>
            </div>

            {/* Active Emergency Broadcasts List */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-red-800 font-mono mb-3">
                Active Broadcasted Emergency Advisories ({emergencyAlerts.length})
              </h4>
              {emergencyAlerts.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#F8FFF5] border border-[#DCEFD9] text-center text-slate-500 text-xs">
                  No active emergency alerts at this time. Farmers are operating under normal advisory conditions.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {emergencyAlerts.map(emg => (
                    <div key={emg.id || emg.alertCode} className="p-4 rounded-2xl bg-white border border-red-200 flex flex-col justify-between gap-3 shadow-xs hover:shadow-md transition">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 font-mono font-bold text-[10px] uppercase">
                            🚨 {emg.severity || 'Critical Alert'}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono font-bold text-[10px] border border-slate-200">
                            {emg.district}
                          </span>
                        </div>
                        <h5 className="font-bold text-slate-900 text-sm mt-1">{emg.title}</h5>
                        <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">{emg.message}</p>
                        {emg.affectedCrops && (
                          <span className="text-[10px] text-red-700 font-mono font-semibold">
                            Crops: {emg.affectedCrops}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[10px] text-slate-500 font-mono">
                        <span>{new Date(emg.createdAt).toLocaleDateString()}</span>
                        <button
                          onClick={() => handleDeleteEmergency(emg.id)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 cursor-pointer font-bold transition"
                        >
                          Revoke Alert
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* SEPARATE PAGE: KNOWLEDGE GAPS & ML SANDBOX TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'knowledge-gaps' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/60 p-5 rounded-3xl border border-slate-800">
            <div>
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <Database className="w-6 h-6 text-emerald-400" />
                <span>Knowledge Gaps &amp; Machine Learning Sandbox</span>
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                RAG Corpus Failure Clustering, Knowledge Base Gaps, and Agronomic Climate Decision Tree Simulation
              </p>
            </div>
            <button 
              onClick={exportPDFReport}
              className="px-4 py-2 rounded-xl btn-primary text-slate-100 text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer self-start md:self-auto"
            >
              <FileText className="w-4 h-4" />
              <span>Export Report PDF</span>
            </button>
          </div>

          {/* Dual Column Layout: Knowledge Gaps on Left, ML Sandbox on Right */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Col: Gaps & Failure Clusters */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4 border border-amber-500/20 shadow-xl">
                <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2 text-amber-400">
                    <ShieldAlert className="w-5 h-5" />
                    <h3 className="font-bold text-slate-100">Knowledge Gap alerts</h3>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-400 border border-amber-500/30">
                    {stats?.kbGaps?.length || 0} Domain Gaps
                  </span>
                </div>

                {!stats || !stats.kbGaps || stats.kbGaps.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No knowledge gaps detected. The RAG corpus is resolving queries effectively.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {stats.kbGaps.map((gap, idx) => (
                      <div key={idx} className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/20 flex items-start gap-3 shadow-sm">
                        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs flex flex-col gap-1">
                          <span className="font-bold text-amber-300">Cluster: {gap.domain} ({gap.frequency} failures)</span>
                          <p className="text-slate-300 leading-relaxed">{gap.recommendation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Specialist Working Workloads */}
              {stats && stats.expertWorkloads && (
                <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4 border border-slate-800">
                  <div className="flex items-center gap-2 text-slate-100 border-b border-slate-800 pb-3">
                    <Users className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-bold">Specialist Working Workloads</h3>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    {stats.expertWorkloads.map((exp, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-xs">
                          <span className="font-bold text-slate-200 block">{exp.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{exp.specialization}</span>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-950/40 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/20">
                          {exp.workload} active queries
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Col: Machine Learning Sandbox */}
            <div className="lg:col-span-6 flex flex-col gap-6">
              <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4 border border-emerald-500/20 shadow-xl">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <Hammer className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-slate-100">Machine Learning Sandbox</h3>
                </div>

                <form onSubmit={runMLSimulation} className="flex flex-col gap-4 text-xs font-semibold">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] uppercase font-mono text-slate-400 font-bold">Crop Target</label>
                      <select
                        value={mlInput.crop}
                        onChange={(e) => setMlInput({ ...mlInput, crop: e.target.value })}
                        className="admin-select w-full"
                      >
                        <option value="Coconut">Coconut</option>
                        <option value="Banana">Banana</option>
                        <option value="Paddy">Paddy</option>
                        <option value="Rubber">Rubber</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] uppercase font-mono text-slate-400 font-bold">District Zone</label>
                      <select
                        value={mlInput.district}
                        onChange={(e) => setMlInput({ ...mlInput, district: e.target.value })}
                        className="admin-select w-full"
                      >
                        {districtsList.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400 font-mono">Temperature</span>
                        <span className="text-emerald-400 font-bold font-mono">{mlInput.temperature}°C</span>
                      </div>
                      <input
                        type="range" min="15" max="45" value={mlInput.temperature}
                        onChange={(e) => setMlInput({ ...mlInput, temperature: Number(e.target.value) })}
                        className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400 font-mono">Humidity</span>
                        <span className="text-emerald-400 font-bold font-mono">{mlInput.humidity}%</span>
                      </div>
                      <input
                        type="range" min="40" max="100" value={mlInput.humidity}
                        onChange={(e) => setMlInput({ ...mlInput, humidity: Number(e.target.value) })}
                        className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400 font-mono">Monthly Rainfall</span>
                        <span className="text-emerald-400 font-bold font-mono">{mlInput.rainfall} mm</span>
                      </div>
                      <input
                        type="range" min="20" max="400" value={mlInput.rainfall}
                        onChange={(e) => setMlInput({ ...mlInput, rainfall: Number(e.target.value) })}
                        className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-slate-400 font-mono">Soil pH</span>
                        <span className="text-emerald-400 font-bold font-mono">{mlInput.soil_ph}</span>
                      </div>
                      <input
                        type="range" min="4" max="9" step="0.1" value={mlInput.soil_ph}
                        onChange={(e) => setMlInput({ ...mlInput, soil_ph: Number(e.target.value) })}
                        className="w-full h-1 bg-slate-950 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                      />
                    </div>
                  </div>

                  <button
                    type="submit" disabled={mlLoading}
                    className="w-full py-2.5 rounded-xl btn-primary text-slate-100 font-semibold cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.15)] flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{mlLoading ? 'Simulating...' : 'Evaluate Decision Tree Node'}</span>
                  </button>
                </form>

                {mlOutput && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/20 flex flex-col gap-3 text-[11px] leading-relaxed animate-fade-in shadow-inner">
                    <div className="flex items-center gap-1.5 border-b border-slate-900 pb-2 text-cyan-400 font-bold">
                      <Sparkles className="w-4 h-4" /> Analyzed Crop Risk Parameters
                    </div>
                    <div className="flex flex-col gap-1 text-slate-300">
                      <div><strong>Disease Risk Level:</strong> <span className={mlOutput.diseaseRisk.includes('High') ? 'text-red-400 font-bold':'text-emerald-400'}>{mlOutput.diseaseRisk}</span></div>
                      <div><strong>Pest Outbreak Hazard:</strong> <span className={mlOutput.pestRisk.includes('High') ? 'text-red-400 font-bold':'text-emerald-400'}>{mlOutput.pestRisk}</span></div>
                      <div><strong>Predicted Yield Capacity:</strong> <span className="text-cyan-400 font-mono font-bold">{mlOutput.yieldPrediction}</span></div>
                      <div><strong>Estimated Market price:</strong> <span className="text-amber-400 font-mono font-bold">{mlOutput.marketPrice}</span></div>
                    </div>
                    <div className="border-t border-slate-900 pt-2 flex flex-col gap-1">
                      <strong className="text-emerald-400">Soil Status:</strong> <span className="text-slate-200 font-semibold">{mlOutput.soilStatus}</span>
                      <p className="text-slate-400">{mlOutput.soilAction}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* EXPERT MANAGEMENT TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'experts' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <UserCog className="w-5 h-5 text-emerald-400" />
                <span>Specialist Accounts &amp; Advisory Command</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage agronomy specialists and dispatch district-level emergency farmer notifications.
              </p>
            </div>
            
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setShowEmergencyModal(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md cursor-pointer transition animate-pulse"
                title="Send Emergency Alert to Particular District Farmers"
              >
                <AlertTriangle className="w-4 h-4 text-white" />
                <span>🚨 Broadcast Emergency Alert</span>
              </button>

              <button
                onClick={() => {
                  setEditingExpertId(null);
                  setExpertForm({
                    fullName: '',
                    username: '',
                    password: '',
                    phone: '',
                    email: '',
                    district: 'Kottayam',
                    specialization: 'Crop Disease',
                    experience: ''
                  });
                  setShowExpertForm(!showExpertForm);
                }}
                className="flex items-center gap-1 px-3.5 py-2 rounded-xl btn-primary text-xs font-semibold cursor-pointer text-slate-100"
              >
                <Plus className="w-4 h-4" />
                <span>Add Expert Account</span>
              </button>
            </div>
          </div>

          {/* Expert Creation/Edition Modal */}
          {showExpertForm && createPortal(
            <div
              role="dialog"
              aria-modal="true"
              onClick={() => { setShowExpertForm(false); setEditingExpertId(null); }}
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 sm:p-6 overflow-y-auto animate-fade-in"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-3xl bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-2xl my-auto max-h-[90vh] overflow-y-auto text-gray-900 flex flex-col gap-5 animate-in fade-in zoom-in-95 duration-200"
              >
                <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-1">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <UserCog className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-gray-900">
                        {editingExpertId ? `Edit Specialist Profile: ${expertForm.fullName || expertForm.username}` : 'Provision New Specialist Account'}
                      </h3>
                      <span className="text-[11px] text-emerald-700 font-mono font-semibold">
                        {editingExpertId ? `Specialist ID: ${editingExpertId} (Preserved)` : 'Create a new verified agricultural specialist profile'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExpertForm(false);
                      setEditingExpertId(null);
                    }}
                    className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                    title="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleExpertSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Specialist Full Name *</label>
                    <input
                      type="text" required value={expertForm.fullName}
                      onChange={(e) => setExpertForm({ ...expertForm, fullName: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="Dr. Mathew Thomas"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Unique Username *</label>
                    <input
                      type="text" required value={expertForm.username}
                      disabled={!!editingExpertId}
                      onChange={(e) => setExpertForm({ ...expertForm, username: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs disabled:opacity-50 disabled:bg-gray-50"
                      placeholder="mathew_thomas"
                    />
                  </div>

                  {!editingExpertId && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Temporary Password *</label>
                      <input
                        type="password" required={!editingExpertId} value={expertForm.password}
                        onChange={(e) => setExpertForm({ ...expertForm, password: e.target.value })}
                        className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                        placeholder="Password@123"
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Mobile Number *</label>
                    <input
                      type="tel" required value={expertForm.phone}
                      onChange={(e) => setExpertForm({ ...expertForm, phone: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs font-mono"
                      placeholder="8765432109"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Email Address *</label>
                    <input
                      type="email" required value={expertForm.email}
                      onChange={(e) => setExpertForm({ ...expertForm, email: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="mathew@example.com"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">District Office *</label>
                    <select
                      value={expertForm.district}
                      onChange={(e) => setExpertForm({ ...expertForm, district: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs cursor-pointer"
                    >
                      {districtsList.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Specialization Department *</label>
                    <select
                      value={expertForm.specialization}
                      onChange={(e) => setExpertForm({ ...expertForm, specialization: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs cursor-pointer"
                    >
                      <option value="Crop Disease">Crop Disease</option>
                      <option value="Pest Control">Pest Control</option>
                      <option value="Soil Science">Soil Science</option>
                      <option value="Irrigation">Irrigation</option>
                      <option value="Government Schemes">Government Schemes</option>
                      <option value="Market Price">Market Price</option>
                      <option value="Horticulture">Horticulture</option>
                      <option value="Livestock">Livestock</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Years Experience</label>
                    <input
                      type="text" required value={expertForm.experience}
                      onChange={(e) => setExpertForm({ ...expertForm, experience: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="e.g. 10 years"
                    />
                  </div>

                  <div className="md:col-span-2 flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Crops Expertise</label>
                    <input
                      type="text" required value={expertForm.crops}
                      onChange={(e) => setExpertForm({ ...expertForm, crops: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="e.g. Banana, Coconut, Paddy"
                    />
                  </div>

                  <div className="md:col-span-2 flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => { setShowExpertForm(false); setEditingExpertId(null); }}
                      className="px-5 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-bold text-xs transition cursor-pointer shadow-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <span>{editingExpertId ? 'Save Specialist Profile' : 'Provision Specialist Account'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

          {/* Expert lists */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-semibold">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Specialist</th>
                  <th className="py-3 px-4">Specialization</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">District</th>
                  <th className="py-3 px-4">Queries (Active/Resolved)</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-200">
                {experts.map(exp => (
                  <tr key={exp.id} className="hover:bg-emerald-950/5">
                    <td className="py-4 px-4">
                      <div>
                        <span className="font-bold text-slate-200 block">{exp.fullName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">@{exp.username}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-emerald-400">{exp.specialization}</td>
                    <td className="py-4 px-4 font-mono">{exp.experience}</td>
                    <td className="py-4 px-4">{exp.district}</td>
                    <td className="py-4 px-4 font-mono">
                      {exp.assignedQueries} / {exp.resolvedQueries}
                    </td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => handleToggleExpertStatus(exp.id)}
                        className={`px-2.5 py-0.5 rounded text-[9px] font-bold tracking-wide uppercase cursor-pointer border ${
                          exp.status === 'active'
                            ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400'
                            : 'bg-red-950/40 border-red-500/20 text-red-400'
                        }`}
                      >
                        {exp.status}
                      </button>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleEditExpertClick(exp)}
                          className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-emerald-400 cursor-pointer"
                          title="Edit Specialist"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setResetPassUser(exp);
                            setShowPasswordResetModal(true);
                          }}
                          className="p-1.5 rounded bg-slate-900 border border-slate-800 text-slate-400 hover:text-amber-400 cursor-pointer"
                          title="Reset Password"
                        >
                          <Key className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteExpert(exp.id)}
                          className="p-1.5 rounded bg-red-950/20 border border-red-500/10 text-red-400 hover:border-red-500/40 cursor-pointer"
                          title="Delete Expert"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Reset Password Modal */}
          {showPasswordResetModal && resetPassUser && createPortal(
            <div
              role="dialog"
              aria-modal="true"
              onClick={() => { setShowPasswordResetModal(false); setResetPassUser(null); }}
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto animate-fade-in"
            >
              <div 
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm bg-white p-6 rounded-3xl border border-gray-200 shadow-2xl relative my-auto text-gray-900"
              >
                <button
                  type="button"
                  onClick={() => { setShowPasswordResetModal(false); setResetPassUser(null); }}
                  className="absolute top-4 right-4 p-1.5 rounded-lg bg-gray-100 text-gray-500 hover:text-gray-900 cursor-pointer transition"
                >
                  <X className="w-5 h-5" />
                </button>

                <h3 className="text-sm font-bold text-gray-900 mb-1">Reset Specialist Password</h3>
                <p className="text-xs text-gray-500 mb-4">
                  Account: <strong className="text-gray-900">{resetPassUser.fullName} (@{resetPassUser.username})</strong>
                </p>

                <form onSubmit={handleResetPasswordSubmit} className="flex flex-col gap-4 text-xs font-semibold">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">New Temporary Password</label>
                    <input
                      type="password" required value={newResetPassword}
                      onChange={(e) => setNewResetPassword(e.target.value)}
                      placeholder="Min 6 characters..."
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition"
                    />
                  </div>
                  <button type="submit" className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer transition shadow-sm">
                    Apply Reset
                  </button>
                </form>
              </div>
            </div>,
            document.body
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* FARMER MANAGEMENT TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'farmers' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Users className="w-5 h-5 text-[#2E7D32]" />
                <span>Farmer Profiles Directory</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Manage registered farmers, edit agricultural profiles, and search by ID, name, district, or crop.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              {/* 🔍 Search Bar */}
              <div className="relative w-full sm:w-80">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={farmerSearch}
                  onChange={(e) => setFarmerSearch(e.target.value)}
                  placeholder="🔍 Search farmers..."
                  className="admin-input w-full pl-10 pr-8 h-11 text-xs"
                />
                {farmerSearch && (
                  <button
                    onClick={() => setFarmerSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  setEditingFarmerId(null);
                  setFarmerForm({
                    fullName: '',
                    username: '',
                    password: '',
                    phone: '',
                    email: '',
                    district: 'Thrissur',
                    language: 'en',
                    farmSize: '2.5',
                    primaryCrop: 'Banana',
                    farmingType: 'Organic',
                    village: ''
                  });
                  setShowFarmerForm(!showFarmerForm);
                }}
                className="flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl btn-primary text-xs font-semibold cursor-pointer text-slate-100 shrink-0 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add Farmer Account</span>
              </button>
            </div>
          </div>

          {/* Farmer Creation & Edit Modal */}
          {showFarmerForm && createPortal(
            <div
              role="dialog"
              aria-modal="true"
              onClick={() => {
                setShowFarmerForm(false);
                setEditingFarmerId(null);
              }}
              className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 backdrop-blur-md p-4 sm:p-6 overflow-y-auto animate-fade-in"
            >
              <div 
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-4xl bg-white border border-gray-200 rounded-3xl p-6 sm:p-8 shadow-2xl my-auto max-h-[90vh] overflow-y-auto text-gray-900 flex flex-col gap-5 animate-in fade-in zoom-in-95 duration-200"
              >
                <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-1">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <User className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold text-gray-900">
                        {editingFarmerId ? `Edit Farmer Profile: ${farmerForm.fullName || farmerForm.username}` : 'Register New Farmer Account'}
                      </h3>
                      <span className="text-[11px] text-emerald-700 font-mono font-semibold">
                        {editingFarmerId ? `Farmer ID: ${editingFarmerId} (Preserved)` : 'Create a new verified agricultural profile'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowFarmerForm(false);
                      setEditingFarmerId(null);
                    }}
                    className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer shadow-sm hover:scale-105 active:scale-95"
                    title="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleFarmerSubmit} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-semibold">
                  {editingFarmerId && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Farmer ID (Immutable)</label>
                      <input
                        type="text"
                        disabled
                        value={editingFarmerId}
                        className="w-full h-11 px-3.5 bg-gray-50 border border-gray-200 rounded-xl text-emerald-800 font-mono font-bold opacity-80 cursor-not-allowed shadow-xs"
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Farmer Full Name *</label>
                    <input
                      type="text" required value={farmerForm.fullName}
                      onChange={(e) => setFarmerForm({ ...farmerForm, fullName: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="e.g. Ramesh Kumar"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Username</label>
                    <input
                      type="text" required value={farmerForm.username}
                      disabled={!!editingFarmerId}
                      onChange={(e) => setFarmerForm({ ...farmerForm, username: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs disabled:opacity-50 disabled:bg-gray-50"
                      placeholder="ramesh_kumar"
                    />
                  </div>

                  {!editingFarmerId && (
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Temporary Password *</label>
                      <input
                        type="password" required={!editingFarmerId} value={farmerForm.password}
                        onChange={(e) => setFarmerForm({ ...farmerForm, password: e.target.value })}
                        className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                        placeholder="Min 6 characters..."
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Mobile Phone *</label>
                    <input
                      type="tel" required value={farmerForm.phone}
                      onChange={(e) => setFarmerForm({ ...farmerForm, phone: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs font-mono"
                      placeholder="+91 98765 43210"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Email Address (Optional)</label>
                    <input
                      type="email" value={farmerForm.email}
                      onChange={(e) => setFarmerForm({ ...farmerForm, email: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="farmer@example.com"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">District *</label>
                    <select
                      value={farmerForm.district}
                      onChange={(e) => setFarmerForm({ ...farmerForm, district: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs cursor-pointer"
                    >
                      {KERALA_DISTRICTS.map(dist => (
                        <option key={dist} value={dist}>{dist}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Village / Location</label>
                    <input
                      type="text" value={farmerForm.village}
                      onChange={(e) => setFarmerForm({ ...farmerForm, village: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="e.g. Alathur / Kumarakom"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Preferred Language</label>
                    <select
                      value={farmerForm.language}
                      onChange={(e) => setFarmerForm({ ...farmerForm, language: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs cursor-pointer"
                    >
                      <option value="en">English (EN)</option>
                      <option value="ml">Malayalam (ML - മലയാളം)</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Primary Cultivated Crop</label>
                    <input
                      type="text"
                      value={farmerForm.primaryCrop}
                      onChange={(e) => setFarmerForm({ ...farmerForm, primaryCrop: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs"
                      placeholder="e.g. Paddy, Banana, Coconut, Pepper"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Farm Size (Acres)</label>
                    <input
                      type="number" step="0.1" value={farmerForm.farmSize}
                      onChange={(e) => setFarmerForm({ ...farmerForm, farmSize: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs font-mono"
                      placeholder="2.5"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">Farming Type</label>
                    <select
                      value={farmerForm.farmingType}
                      onChange={(e) => setFarmerForm({ ...farmerForm, farmingType: e.target.value })}
                      className="w-full h-11 px-3.5 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition shadow-xs cursor-pointer"
                    >
                      <option value="Organic">Organic Farming</option>
                      <option value="Commercial">Commercial Cultivation</option>
                      <option value="Mixed">Mixed Farming</option>
                      <option value="Natural">Natural / Traditional</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 lg:col-span-3 flex justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => {
                        setShowFarmerForm(false);
                        setEditingFarmerId(null);
                      }}
                      className="px-5 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-bold text-xs transition cursor-pointer shadow-xs"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition cursor-pointer flex items-center gap-1.5 shadow-sm"
                    >
                      <span>{editingFarmerId ? 'Save Farmer Details' : 'Register Account'}</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

          {/* Farmers Table */}
          <div className="overflow-x-auto bg-slate-950/40 rounded-3xl border border-slate-800/80 p-1">
            <table className="w-full text-left border-collapse text-xs font-semibold">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Farmer ID</th>
                  <th className="py-3 px-4">Farmer</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">District &amp; Location</th>
                  <th className="py-3 px-4">Crop &amp; Land Details</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-200">
                {filteredFarmers.map(farm => (
                  <tr key={farm.id} className="hover:bg-emerald-950/10 transition">
                    <td className="py-4 px-4 font-mono text-[11px] text-emerald-400 font-bold">
                      {farm.farmerId || farm.id}
                    </td>
                    <td className="py-4 px-4">
                      <div>
                        <span className="font-bold text-slate-100 block">{farm.fullName || farm.username}</span>
                        <span className="text-[10px] text-slate-400 font-mono">@{farm.username}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono">
                      <div>{farm.phone}</div>
                      {farm.email && <div className="text-[10px] text-slate-400">{farm.email}</div>}
                    </td>
                    <td className="py-4 px-4">
                      <div>{farm.district}</div>
                      {farm.village && <div className="text-[10px] text-slate-400 font-normal">{farm.village}</div>}
                    </td>
                    <td className="py-4 px-4">
                      {farm.primaryCrop ? (
                        <div>
                          <span className="px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold mr-1">
                            {farm.primaryCrop}
                          </span>
                          <span className="text-slate-400 font-mono text-[10px]">{farm.farmSize ? `${farm.farmSize} ac` : ''}</span>
                          {farm.farmingType && <div className="text-[9px] text-slate-400 mt-0.5">{farm.farmingType}</div>}
                        </div>
                      ) : (
                        <span className="text-slate-500 font-normal italic">Onboarding pending</span>
                      )}
                    </td>
                    <td className="py-4 px-4 uppercase font-mono text-[11px] text-slate-300">
                      {farm.language === 'ml' ? 'Malayalam' : 'English'}
                    </td>
                    <td className="py-4 px-4">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase font-bold border ${
                        farm.status === 'active'
                          ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400'
                          : 'bg-red-950/40 border-red-500/20 text-red-400'
                      }`}>
                        {farm.status === 'active' ? 'Active' : 'Blocked'}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEditFarmerClick(farm)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-900/30 cursor-pointer transition active:scale-95"
                          title="Edit Farmer Details"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleToggleFarmerStatus(farm.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer border transition ${
                            farm.status === 'active'
                              ? 'bg-red-950/20 border-red-500/30 text-red-400 hover:bg-red-950/40'
                              : 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400 hover:bg-emerald-950/40'
                          }`}
                          title="Toggle Status"
                        >
                          {farm.status === 'active' ? 'Block' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredFarmers.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-10 text-center text-slate-400 text-xs">
                      No farmer records found matching your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* QUERY MANAGEMENT TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'queries' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          
          <div className="flex flex-wrap items-center gap-3 bg-white border border-[#DDEEDC] p-4 rounded-2xl text-xs font-semibold shadow-sm">
            {/* Filters */}
            <div className="flex flex-col gap-1 min-w-[120px]">
              <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Status</label>
              <select
                value={queryFilters.status}
                onChange={(e) => setQueryFilters({ ...queryFilters, status: e.target.value })}
                className="admin-select"
              >
                <option value="">All Statuses</option>
                <option value="pending_ai">Pending AI</option>
                <option value="resolved_ai">Resolved AI</option>
                <option value="pending_expert">Pending Expert</option>
                <option value="resolved_expert">Resolved Expert</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 min-w-[150px]">
              <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Specialist Assignment</label>
              <select
                value={queryFilters.expert_id}
                onChange={(e) => setQueryFilters({ ...queryFilters, expert_id: e.target.value })}
                className="admin-select"
              >
                <option value="">All Experts</option>
                {experts.map(e => <option key={e.id} value={e.id}>{e.fullName} ({e.specialization})</option>)}
              </select>
            </div>

            <div className="flex flex-col gap-1 min-w-[120px]">
              <label className="text-[9px] uppercase font-mono text-[#2E7D32]">District Location</label>
              <select
                value={queryFilters.district}
                onChange={(e) => setQueryFilters({ ...queryFilters, district: e.target.value })}
                className="admin-select"
              >
                <option value="">All Districts</option>
                {districtsList.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            
            <button
              onClick={() => setQueryFilters({ status: '', expert_id: '', district: '' })}
              className="mt-4 px-4 py-2.5 rounded-xl border border-[#DDEEDC] bg-white text-[#5F6F52] hover:text-[#2E7D32] hover:bg-[#F8FFF7] cursor-pointer self-start font-bold transition shadow-sm"
            >
              Reset Filters
            </button>
          </div>

          {/* Queries list */}
          <div className="flex flex-col gap-4">
            {filteredQueries.length === 0 ? (
              <p className="text-slate-500 text-center py-6">No queries found matching the selected filters.</p>
            ) : (
              filteredQueries.map(q => (
                <div key={q.id || q._id} className="glass-panel p-5 rounded-2xl flex flex-col gap-4 border border-slate-800">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-900 pb-2">
                    <div className="flex items-center gap-2 text-xs font-semibold">
                      {getStatusBadge(q.status)}
                      <span className="px-2 py-0.5 rounded bg-emerald-950/20 text-emerald-400 font-mono text-[9px] font-bold uppercase">{q.domain}</span>
                      <span className="text-slate-500 font-mono text-[10px]">{new Date(q.createdAt).toLocaleDateString()}</span>
                      <span className="text-[10px] text-slate-400 font-mono">{q.district}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400">Reassign Expert:</span>
                      <select
                        value={q.expert_id || ''}
                        onChange={(e) => handleReassignQuery(q.id || q._id, e.target.value)}
                        className="p-1 rounded bg-slate-950 text-slate-200 border border-slate-800 text-[10px] font-semibold"
                      >
                        <option value="">Select Expert...</option>
                        {getOrderedExpertsForQuery(q).map(e => (
                          <option key={e.id} value={e.id}>
                            {e.fullName} ({e.specialization}) {e.matchScore > 0 ? `[Match Score: ${e.matchScore}]` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="text-xs">
                    <strong className="text-emerald-400 font-mono text-[9px] uppercase tracking-wider block mb-1">Farmer Query Details:</strong>
                    <div className="text-slate-200 font-medium p-3 rounded-xl bg-slate-950/40 border border-slate-900 flex flex-col gap-2">
                      <div className="font-bold text-slate-300">By: {q.farmer_name}</div>
                      <p className="italic text-slate-400">"{q.query}"</p>
                      {q.image && (
                        <div className="mt-2">
                          <img src={q.image} alt="Crop Issue" className="max-w-[200px] rounded-xl border border-slate-800" />
                        </div>
                      )}
                    </div>
                  </div>

                  {q.response && (
                    <div className="text-xs">
                      <strong className="text-cyan-400 font-mono text-[9px] uppercase tracking-wider block mb-1">Response Output:</strong>
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-900 text-slate-300 leading-relaxed whitespace-pre-line">
                        {q.response}
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* KNOWLEDGE BASE TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'kb' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-fade-in">
          
          {/* Left Column: Form (span 5) */}
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col gap-4">
              <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-slate-800 pb-2.5">
                Add Knowledge Article
              </span>

              <form onSubmit={handleKbSubmit} className="flex flex-col gap-3 text-xs font-semibold">
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Crop Category</label>
                    <select
                      value={kbForm.crop}
                      onChange={(e) => setKbForm({ ...kbForm, crop: e.target.value })}
                      className="admin-select w-full"
                    >
                      <option value="Coconut">Coconut</option>
                      <option value="Banana">Banana</option>
                      <option value="Paddy">Paddy</option>
                      <option value="Rubber">Rubber</option>
                    </select>
                  </div>
                  
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Sector Category</label>
                    <select
                      value={kbForm.category}
                      onChange={(e) => setKbForm({ ...kbForm, category: e.target.value })}
                      className="admin-select w-full"
                    >
                      <option value="Crop Disease">Crop Disease</option>
                      <option value="Pest Control">Pest Control</option>
                      <option value="Soil Science">Soil Science</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Problem Title / Disease Name</label>
                  <input
                    type="text" required value={kbForm.problem}
                    onChange={(e) => setKbForm({ ...kbForm, problem: e.target.value })}
                    placeholder="e.g. Leaf rot fungus decay"
                    className="admin-input w-full"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Treatment Solution Details</label>
                  <textarea
                    required rows={3} value={kbForm.solution}
                    onChange={(e) => setKbForm({ ...kbForm, solution: e.target.value })}
                    placeholder="Describe chemical/organic solutions..."
                    className="admin-textarea w-full"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Prevention Guidelines (Optional)</label>
                  <textarea
                    rows={2} value={kbForm.prevention}
                    onChange={(e) => setKbForm({ ...kbForm, prevention: e.target.value })}
                    placeholder="Describe crop spacing/humidity control..."
                    className="admin-textarea w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Regional District</label>
                    <input
                      type="text" value={kbForm.district}
                      onChange={(e) => setKbForm({ ...kbForm, district: e.target.value })}
                      placeholder="e.g. Kottayam"
                      className="admin-input w-full"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Seasonal Suitability</label>
                    <input
                      type="text" value={kbForm.season}
                      onChange={(e) => setKbForm({ ...kbForm, season: e.target.value })}
                      placeholder="e.g. Monsoon"
                      className="admin-input w-full"
                    />
                  </div>
                </div>

                {/* References */}
                <div className="flex flex-col gap-1 border-t border-[#DDEEDC] pt-2">
                  <label className="text-[9px] uppercase font-mono text-[#2E7D32]">Add Reference links</label>
                  <div className="flex gap-1.5">
                    <input
                      type="text" value={tempReference}
                      onChange={(e) => setTempReference(e.target.value)}
                      placeholder="e.g. KAU Advisory Package"
                      className="admin-input flex-1"
                    />
                    <button
                      type="button" onClick={addReference}
                      className="px-4 py-2.5 rounded-xl bg-[#F8FFF7] border border-[#DDEEDC] text-[#2E7D32] font-bold cursor-pointer hover:bg-[#E8F5E9] transition"
                    >
                      Add
                    </button>
                  </div>
                  {kbForm.references.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {kbForm.references.map((ref, i) => (
                        <span key={i} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[9px] text-slate-400">
                          {ref}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button type="submit" className="w-full py-2.5 rounded-xl btn-primary text-slate-100 font-bold cursor-pointer mt-2">
                  Publish Article
                </button>
              </form>

              {/* Upload Panel */}
              <div className="border-t border-slate-800 pt-4 mt-2">
                <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400 font-bold block mb-3">Upload Crop Images / PDF Guidelines</span>
                <form onSubmit={handleFileUpload} className="flex flex-col gap-3 text-xs">
                  <div className="flex gap-2 text-[10px] font-bold">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio" name="uploadType" checked={uploadType === 'image'}
                        onChange={() => setUploadType('image')}
                        className="w-3.5 h-3.5 accent-emerald-500"
                      />
                      <span>Crop Image (Leaf/Basin)</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio" name="uploadType" checked={uploadType === 'pdf'}
                        onChange={() => setUploadType('pdf')}
                        className="w-3.5 h-3.5 accent-emerald-500"
                      />
                      <span>PDF Scientific Guide</span>
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="file"
                      onChange={(e) => setUploadFile(e.target.files[0])}
                      className="flex-1 text-slate-400 border border-slate-800 rounded bg-slate-950 p-1 text-[10px]"
                    />
                    <button
                      type="submit" disabled={uploading}
                      className="px-4 py-1.5 rounded bg-emerald-950/40 border border-emerald-500/25 text-emerald-400 font-bold cursor-pointer disabled:opacity-50 text-[10px]"
                    >
                      {uploading ? 'Uploading...' : 'Upload'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          {/* Right Column: List (span 7) */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <h3 className="font-bold text-slate-100">RAG Knowledge Articles ({kbArticles.length})</h3>
            
            <div className="flex flex-col gap-3 overflow-y-auto max-h-[580px] pr-1">
              {kbArticles.map(art => (
                <div key={art.id || art._id} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex justify-between gap-4 text-xs">
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-emerald-950/40 border border-emerald-500/20 text-[9px] text-emerald-400 font-mono font-bold uppercase">{art.crop}</span>
                      <span className="text-[9px] text-slate-500 font-mono uppercase">{art.category}</span>
                      {art.district && <span className="text-[9px] text-slate-400 font-mono bg-slate-950 px-1.5 py-0.5 rounded">Region: {art.district}</span>}
                    </div>
                    <span className="font-bold text-slate-200 text-sm">{art.problem}</span>
                    
                    <div className="flex flex-col gap-1.5 bg-slate-950/40 border border-slate-950 p-3 rounded-xl">
                      <div><strong className="text-[10px] text-emerald-400 uppercase tracking-wide font-mono block">Solution:</strong> <p className="text-slate-300 leading-normal font-medium">{art.solution}</p></div>
                      {art.prevention && <div className="mt-1"><strong className="text-[10px] text-slate-400 uppercase tracking-wide font-mono block">Prevention:</strong> <p className="text-slate-400 leading-normal">{art.prevention}</p></div>}
                    </div>

                    {art.images && art.images.length > 0 && (
                      <div className="flex gap-2 mt-1">
                        {art.images.map((img, i) => (
                          <img key={i} src={img} alt="Resource" className="w-16 h-16 object-cover rounded-xl border border-slate-800" />
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <button
                    onClick={() => handleDeleteKb(art.id || art._id)}
                    className="p-2 rounded-lg bg-red-950/20 border border-red-500/10 text-red-400 hover:border-red-500/40 cursor-pointer self-start"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* SYSTEM CONFIG & SETTINGS TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start animate-fade-in">
          
          {/* Change Admin Password */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col gap-4">
            <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-slate-800 pb-2.5 flex items-center gap-1.5">
              <Key className="w-4.5 h-4.5 text-emerald-400" /> Change Administrator Password
            </span>

            <form onSubmit={handleAdminPasswordSubmit} className="flex flex-col gap-4 text-xs font-semibold">
              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-[#2E7D32]">Current Admin Password</label>
                <input
                  type="password" required value={adminPassword.currentPassword}
                  onChange={(e) => setAdminPassword({ ...adminPassword, currentPassword: e.target.value })}
                  placeholder="••••••••"
                  className="admin-input w-full"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-[#2E7D32]">New Password</label>
                <input
                  type="password" required value={adminPassword.newPassword}
                  onChange={(e) => setAdminPassword({ ...adminPassword, newPassword: e.target.value })}
                  placeholder="Min 6 characters..."
                  className="admin-input w-full"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[10px] uppercase font-mono text-[#2E7D32]">Confirm New Password</label>
                <input
                  type="password" required value={adminPassword.confirmPassword}
                  onChange={(e) => setAdminPassword({ ...adminPassword, confirmPassword: e.target.value })}
                  placeholder="Re-enter password..."
                  className="admin-input w-full"
                />
              </div>

              <button type="submit" className="w-full py-2.5 rounded-xl btn-primary text-slate-100 font-bold cursor-pointer mt-2">
                Update Admin Password
              </button>
            </form>
          </div>

          {/* System Config */}
          <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col gap-4">
            <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-slate-800 pb-2.5 flex items-center gap-1.5">
              <Settings className="w-4.5 h-4.5 text-emerald-400" /> Manage System Configurations
            </span>

            <div className="flex flex-col gap-3 text-xs text-slate-300">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <strong className="text-slate-200 block mb-0.5">Active RAG Pipeline Mode</strong>
                <span className="text-[10px] text-emerald-400 font-mono font-bold">Vector Similarity Search Enabled</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <strong className="text-slate-200 block mb-0.5">Escalation Workload Threshold</strong>
                <span className="text-[10px] text-slate-400">Escalate automatically when RAG Confidence rating is less than 75%</span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <strong className="text-slate-200 block mb-0.5">Session Expiration Timeout</strong>
                <span className="text-[10px] text-slate-400">15 minutes of user inactivity (Auto-logout triggered on client)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* FEEDBACK MANAGEMENT TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'feedbacks' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-400" />
              <span>{t('admin.feedbacksTitle')}</span>
            </h3>
            <span className="px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] text-slate-400 font-mono font-bold">
              {feedbacks.length} {t('admin.totalSubmissions')}
            </span>
          </div>

          <div className="flex flex-col gap-4">
            {feedbacks.length === 0 ? (
              <div className="text-slate-500 text-center py-12 bg-slate-900/20 border border-slate-800 rounded-3xl">
                {t('admin.noFeedbacks')}
              </div>
            ) : (
              feedbacks.map(fb => (
                <div key={fb.id || fb._id} className="glass-panel p-5 rounded-2xl flex flex-col gap-4 border border-slate-800 bg-slate-900/40">
                  <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-900 pb-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      {fb.status === 'resolved' ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-[10px] font-semibold">{t('admin.statusResolved')}</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-950/40 border border-amber-500/20 text-amber-400 text-[10px] font-semibold">{t('admin.statusPending')}</span>
                      )}

                      {/* Sender Role Badge: Farmer or Expert */}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase font-mono tracking-wider ${
                        (fb.role || '').toLowerCase() === 'expert'
                          ? 'bg-blue-950/80 border border-blue-400/40 text-blue-300'
                          : 'bg-emerald-950/80 border border-emerald-400/40 text-emerald-300'
                      }`}>
                        {(fb.role || 'Farmer').toUpperCase()}
                      </span>

                      {/* Category Badge */}
                      {fb.category && (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-medium">
                          {fb.category}
                        </span>
                      )}

                      {/* Star Rating */}
                      {fb.rating > 0 && (
                        <span className="text-amber-400 font-mono text-[11px] font-bold">
                          ★ {fb.rating}/5
                        </span>
                      )}

                      <span className="font-bold text-slate-200 ml-1">{fb.name}</span>
                      <span className="text-slate-500 font-mono text-[10px]">{new Date(fb.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono flex gap-3">
                      <span>Email: {fb.email}</span>
                      {fb.phone && <span>Phone: {fb.phone}</span>}
                    </div>
                  </div>

                  <div className="text-xs">
                    <strong className="text-emerald-400 font-mono text-[9px] uppercase tracking-wider block mb-1">{t('admin.feedbackMessageLabel')}</strong>
                    <div className="text-slate-200 font-medium p-3 rounded-xl bg-slate-950/40 border border-slate-900">
                      <p className="italic text-slate-400">"{fb.message}"</p>
                    </div>
                  </div>

                  {fb.status === 'resolved' ? (
                    <div className="text-xs">
                      <strong className="text-cyan-400 font-mono text-[9px] uppercase tracking-wider block mb-1">{t('admin.resolutionLabel')}</strong>
                      <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-900 text-slate-300 leading-relaxed whitespace-pre-line">
                        {fb.resolution}
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2 mt-2">
                      <strong className="text-amber-400 font-mono text-[9px] uppercase tracking-wider block">{t('admin.resolveTitle')}</strong>
                      <div className="flex gap-2">
                        <textarea
                          rows={2}
                          value={resolutions[fb.id || fb._id] || ''}
                          onChange={(e) => setResolutions(prev => ({ ...prev, [fb.id || fb._id]: e.target.value }))}
                          placeholder={t('admin.resolvePlaceholder')}
                          className="admin-textarea flex-1 w-full bg-slate-950 border border-slate-800 text-slate-200 p-2.5 rounded-xl text-xs placeholder-slate-600 focus:border-emerald-500 transition-colors"
                        />
                        <button
                          onClick={async () => {
                            const resText = resolutions[fb.id || fb._id];
                            if (!resText || !resText.trim()) {
                              triggerToast('Resolution text is required', true);
                              return;
                            }
                            try {
                              const res = await api.resolveAdminFeedback(fb.id || fb._id, resText, token);
                              if (res.success) {
                                triggerToast('Feedback resolved successfully');
                                loadAllData();
                              } else {
                                triggerToast(res.message, true);
                              }
                            } catch (e) {
                              triggerToast('Failed to resolve feedback', true);
                            }
                          }}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-100 text-xs font-bold font-sans cursor-pointer hover:shadow-lg transition shrink-0 self-end"
                        >
                          {t('admin.resolveBtn')}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* EMERGENCY BROADCAST MODAL (PERFECTLY CENTERED & CRISP) */}
      {/* ---------------------------------------------------- */}
      {showEmergencyModal && createPortal(
        <div 
          className="fixed inset-0 z-[99999] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={() => setShowEmergencyModal(false)}
        >
          <div 
            className="relative w-full max-w-2xl bg-white border border-red-200 rounded-3xl p-6 sm:p-8 shadow-2xl text-slate-900 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start border-b border-slate-200 pb-4 mb-5">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-red-100 text-red-700 border border-red-200 shadow-sm shrink-0">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900">
                      Dispatch District Emergency Alert
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono bg-red-600 text-white uppercase font-bold tracking-wider">
                      Live Broadcast
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 font-medium">
                    Sends an urgent push alert to the notification bar of all registered farmers in the selected district.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowEmergencyModal(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200 transition cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBroadcastEmergency} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Target District Select */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs uppercase font-mono text-slate-800 font-extrabold flex items-center gap-1.5">
                    <span>Target District *</span>
                    <span className="text-emerald-700 text-[10px] font-semibold">(Kerala Region)</span>
                  </label>
                  <div className="relative">
                    <select
                      value={emergencyForm.district}
                      onChange={(e) => setEmergencyForm({ ...emergencyForm, district: e.target.value })}
                      className="w-full py-3 px-4 rounded-xl border-2 border-slate-300 bg-white text-slate-900 font-bold text-sm leading-normal focus:border-red-500 focus:outline-none transition shadow-sm cursor-pointer"
                      style={{ height: 'auto', minHeight: '48px', color: '#0f172a', backgroundColor: '#ffffff' }}
                    >
                      <option value="All Districts" className="text-slate-900 bg-white font-bold py-2">
                        🚨 All Districts (Statewide Kerala)
                      </option>
                      {KERALA_DISTRICTS.map(dist => (
                        <option key={dist} value={dist} className="text-slate-900 bg-white font-semibold py-1.5">
                          {dist} District
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Emergency Category Select */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs uppercase font-mono text-slate-800 font-extrabold">Emergency Category *</label>
                  <div className="relative">
                    <select
                      value={emergencyForm.severity}
                      onChange={(e) => setEmergencyForm({ ...emergencyForm, severity: e.target.value })}
                      className="w-full py-3 px-4 rounded-xl border-2 border-slate-300 bg-white text-slate-900 font-bold text-sm leading-normal focus:border-red-500 focus:outline-none transition shadow-sm cursor-pointer"
                      style={{ height: 'auto', minHeight: '48px', color: '#0f172a', backgroundColor: '#ffffff' }}
                    >
                      <option value="Critical Alert" className="text-slate-900 bg-white font-semibold py-2">Critical Alert (Red High-Urgency Banner)</option>
                      <option value="Weather Warning" className="text-slate-900 bg-white font-semibold py-1.5">Weather Warning (Heavy Rain / Flood / Storm)</option>
                      <option value="Pest Outbreak" className="text-slate-900 bg-white font-semibold py-1.5">Pest &amp; Disease Outbreak Alert</option>
                      <option value="High Priority Advisory" className="text-slate-900 bg-white font-semibold py-1.5">High Priority Advisory</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-mono text-slate-800 font-extrabold">Alert Headline / Title *</label>
                <input
                  type="text"
                  required
                  value={emergencyForm.title}
                  onChange={(e) => setEmergencyForm({ ...emergencyForm, title: e.target.value })}
                  className="w-full py-3 px-4 rounded-xl border-2 border-slate-300 bg-white text-slate-900 font-bold text-sm leading-normal focus:border-red-500 focus:outline-none transition shadow-sm placeholder:text-slate-400 placeholder:font-normal"
                  placeholder="e.g. Flash Flood Warning &amp; Paddy Field Drainage Advisory"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-mono text-slate-800 font-extrabold">Affected Crops / Focus Area</label>
                <input
                  type="text"
                  value={emergencyForm.affectedCrops}
                  onChange={(e) => setEmergencyForm({ ...emergencyForm, affectedCrops: e.target.value })}
                  className="w-full py-3 px-4 rounded-xl border-2 border-slate-300 bg-white text-slate-900 font-bold text-sm leading-normal focus:border-red-500 focus:outline-none transition shadow-sm placeholder:text-slate-400 placeholder:font-normal"
                  placeholder="All Crops"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs uppercase font-mono text-slate-800 font-extrabold">Emergency Advisory Instructions *</label>
                <textarea
                  required
                  rows={4}
                  value={emergencyForm.message}
                  onChange={(e) => setEmergencyForm({ ...emergencyForm, message: e.target.value })}
                  className="w-full p-4 rounded-xl border-2 border-slate-300 bg-white text-slate-900 font-medium text-sm leading-relaxed focus:border-red-500 focus:outline-none transition shadow-sm placeholder:text-slate-400 min-h-[110px]"
                  placeholder="Detail urgent precautions, drainage guidelines, emergency expert contact numbers, or immediate agricultural remedies..."
                />
              </div>

              {/* High-Contrast Live Farmer Notification Bar Preview */}
              <div className="p-4 rounded-2xl bg-amber-50/80 border-2 border-amber-300/80 text-slate-900 shadow-sm">
                <div className="text-xs uppercase font-mono text-amber-900 font-extrabold mb-2.5 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping inline-block" />
                  <span>Preview: How it will appear in farmer's top notification bar</span>
                </div>
                <div className="bg-white border-2 border-red-400 rounded-xl p-3.5 text-slate-900 flex items-start gap-3 shadow-xs">
                  <span className="px-2.5 py-1 rounded bg-red-600 text-white font-mono text-[10px] uppercase font-bold shrink-0 mt-0.5">
                    {emergencyForm.severity || 'CRITICAL ALERT'}
                  </span>
                  <div className="text-xs flex-1">
                    <span className="font-extrabold text-red-900 text-sm block">
                      [{emergencyForm.district}]: {emergencyForm.title || 'Untitled Emergency Advisory'}
                    </span>
                    <p className="text-slate-800 text-xs mt-1 leading-relaxed font-medium">
                      {emergencyForm.message || 'Advisory instructions will appear here.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowEmergencyModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer transition border border-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={broadcastingEmergency}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer shadow-lg shadow-red-500/25 transition active:scale-95 disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{broadcastingEmergency ? 'Broadcasting to Farmers...' : 'Broadcast Emergency Advisory Now'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
