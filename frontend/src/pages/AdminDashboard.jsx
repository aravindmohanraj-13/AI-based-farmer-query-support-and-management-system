import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { 
  BarChart3, Database, ShieldAlert, Sparkles, User, Hammer, 
  TrendingUp, AlertTriangle, Plus, Trash2, Edit, Settings, Key, 
  Upload, FileText, CheckCircle2, X, Search, Users, Shield, 
  CheckCircle, Clock, RefreshCw, MessageSquare, LayoutDashboard,
  UserCog, MessageSquareMore, ShieldCheck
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
    } else if (currentPath.includes('/admin/knowledge-base')) {
      setActiveTab('kb');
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
  const [showFarmerForm, setShowFarmerForm] = useState(false);
  const [farmerForm, setFarmerForm] = useState({
    fullName: '',
    username: '',
    password: '',
    phone: '',
    email: '',
    district: 'Kottayam',
    language: 'en',
    farmSize: '2.5',
    primaryCrop: 'Banana',
    village: ''
  });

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

      if (statsRes.success) setStats(statsRes.data);
      if (kbRes.success) setKbArticles(kbRes.data);
      if (expRes.success) setExperts(expRes.data);
      if (farmRes.success) setFarmers(farmRes.data);
      if (queryRes.success) setQueries(queryRes.data);
      if (feedRes.success) setFeedbacks(feedRes.data);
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

  const handleFarmerSubmit = async (e) => {
    e.preventDefault();
    try {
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
          district: 'Kottayam',
          language: 'en',
          farmSize: '2.5',
          primaryCrop: 'Banana',
          village: ''
        });
        loadAllData();
      } else {
        triggerToast(res.message, true);
      }
    } catch (err) {
      console.error('Farmer create error:', err);
      triggerToast(err.message, true);
    }
  };

  const filteredFarmers = farmers.filter(farm => 
    farm.fullName.toLowerCase().includes(farmerSearch.toLowerCase()) ||
    farm.username.toLowerCase().includes(farmerSearch.toLowerCase()) ||
    farm.phone.includes(farmerSearch)
  );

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

  const districtsList = ['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur'];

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
      {activeTab === 'analytics' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          {/* Metrics row */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="glass-panel p-5 rounded-2xl flex flex-col">
                <span className="text-[10px] uppercase font-mono tracking-widest text-slate-400">Total System Queries</span>
                <span className="text-2xl font-extrabold text-slate-100 font-mono mt-1">{stats.totalQueries}</span>
              </div>
              <div className="glass-panel p-5 rounded-2xl flex flex-col">
                <span className="text-[10px] uppercase font-mono tracking-widest text-emerald-400 font-bold">AI Resolution Rate</span>
                <span className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">{stats.aiResolutionRate}%</span>
              </div>
              <div className="glass-panel p-5 rounded-2xl flex flex-col">
                <span className="text-[10px] uppercase font-mono tracking-widest text-cyan-400 font-bold">Expert Escalation Rate</span>
                <span className="text-2xl font-extrabold text-cyan-400 font-mono mt-1">{stats.expertResolutionRate}%</span>
              </div>
              <div className="glass-panel p-5 rounded-2xl flex flex-col">
                <span className="text-[10px] uppercase font-mono tracking-widest text-amber-400">Avg Satisfaction (Rating)</span>
                <span className="text-2xl font-extrabold text-amber-400 font-mono mt-1">★ {stats.averageSatisfaction} / 5</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Col: Gaps & Export */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              
              {/* Gap Analysis */}
              <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4 border border-amber-500/10">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-2 text-amber-400">
                    <ShieldAlert className="w-5 h-5" />
                    <h3 className="font-bold">Knowledge Gap alerts</h3>
                  </div>
                  <button 
                    onClick={exportPDFReport}
                    className="px-3 py-1.5 rounded-lg btn-primary text-slate-100 text-[10px] font-bold cursor-pointer"
                  >
                    Export Report PDF
                  </button>
                </div>

                {!stats || !stats.kbGaps || stats.kbGaps.length === 0 ? (
                  <p className="text-xs text-slate-400">No knowledge gaps detected. The RAG corpus is resolving queries effectively.</p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {stats.kbGaps.map((gap, idx) => (
                      <div key={idx} className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/10 flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs flex flex-col gap-1">
                          <span className="font-bold text-amber-300">Cluster: {gap.domain} ({gap.frequency} failures)</span>
                          <p className="text-slate-400">{gap.recommendation}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Expert Workloads */}
              {stats && (
                <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4">
                  <div className="flex items-center gap-2 text-slate-100 border-b border-slate-800 pb-3">
                    <Users className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-bold">Specialist Working Workloads</h3>
                  </div>
                  <div className="flex flex-col gap-3">
                    {stats.expertWorkloads.map((exp, idx) => (
                      <div key={idx} className="flex justify-between items-center p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <div className="text-xs">
                          <span className="font-bold text-slate-200 block">{exp.name}</span>
                          <span className="text-[10px] text-slate-500 font-mono">{exp.specialization}</span>
                        </div>
                        <span className="px-2.5 py-1 rounded bg-emerald-950/30 text-emerald-400 font-mono text-xs font-bold border border-emerald-500/10">
                          {exp.workload} active queries
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Col: ML playground */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="glass-panel rounded-3xl p-6 flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                  <Hammer className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-slate-100">Machine Learning Sandbox</h3>
                </div>

                <form onSubmit={runMLSimulation} className="flex flex-col gap-4 text-xs font-semibold">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] uppercase font-mono text-slate-500">Crop Target</label>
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
                      <label className="text-[9px] uppercase font-mono text-slate-500">District Zone</label>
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
                    className="w-full py-2.5 rounded-xl btn-primary text-slate-100 font-semibold cursor-pointer shadow-[0_0_20px_rgba(16,185,129,0.15)]"
                  >
                    {mlLoading ? 'Simulating...' : 'Evaluate Decision Tree Node'}
                  </button>
                </form>

                {mlOutput && (
                  <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/10 flex flex-col gap-3 text-[11px] leading-relaxed animate-fade-in">
                    <div className="flex items-center gap-1.5 border-b border-slate-900 pb-2 text-cyan-400 font-bold">
                      <Sparkles className="w-4 h-4" /> Analyzed Crop Risk Parameters
                    </div>
                    <div className="flex flex-col gap-1">
                      <div><strong>Disease Risk Level:</strong> <span className={mlOutput.diseaseRisk.includes('High') ? 'text-red-400 font-bold':'text-emerald-400'}>{mlOutput.diseaseRisk}</span></div>
                      <div><strong>Pest Outbreak Hazard:</strong> <span className={mlOutput.pestRisk.includes('High') ? 'text-red-400 font-bold':'text-emerald-400'}>{mlOutput.pestRisk}</span></div>
                      <div><strong>Predicted Yield Capacity:</strong> <span className="text-cyan-400 font-mono font-bold">{mlOutput.yieldPrediction}</span></div>
                      <div><strong>Estimated Market price:</strong> <span className="text-amber-400 font-mono font-bold">{mlOutput.marketPrice}</span></div>
                    </div>
                    <div className="border-t border-slate-900 pt-2 flex flex-col gap-1">
                      <strong>Soil Status:</strong> <span className="text-slate-300 font-semibold">{mlOutput.soilStatus}</span>
                      <p className="text-slate-500">{mlOutput.soilAction}</p>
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
          
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-bold text-slate-100">Specialist Accounts Registered</h3>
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

          {/* Expert Creation/Edition Form */}
          {showExpertForm && (
            <div className="glass-panel p-6 rounded-3xl border border-emerald-500/15 animate-fade-in">
              <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-slate-800 pb-2.5 block mb-4">
                {editingExpertId ? 'Modify Specialist Profiles' : 'Provision New Specialist Account'}
              </span>

              <form onSubmit={handleExpertSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Specialist Full Name</label>
                  <input
                    type="text" required value={expertForm.fullName}
                    onChange={(e) => setExpertForm({ ...expertForm, fullName: e.target.value })}
                    className="admin-input"
                    placeholder="Dr. Mathew Thomas"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Unique Username</label>
                  <input
                    type="text" required value={expertForm.username}
                    disabled={!!editingExpertId}
                    onChange={(e) => setExpertForm({ ...expertForm, username: e.target.value })}
                    className="admin-input disabled:opacity-50"
                    placeholder="mathew_thomas"
                  />
                </div>

                {!editingExpertId && (
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500">Temporary Password</label>
                    <input
                      type="password" required={!editingExpertId} value={expertForm.password}
                      onChange={(e) => setExpertForm({ ...expertForm, password: e.target.value })}
                      className="admin-input"
                      placeholder="Password@123"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Mobile Number</label>
                  <input
                    type="tel" required value={expertForm.phone}
                    onChange={(e) => setExpertForm({ ...expertForm, phone: e.target.value })}
                    className="admin-input"
                    placeholder="8765432109"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Email Address</label>
                  <input
                    type="email" required value={expertForm.email}
                    onChange={(e) => setExpertForm({ ...expertForm, email: e.target.value })}
                    className="admin-input"
                    placeholder="mathew@example.com"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">District Office</label>
                  <select
                    value={expertForm.district}
                    onChange={(e) => setExpertForm({ ...expertForm, district: e.target.value })}
                    className="admin-select"
                  >
                    {districtsList.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Specialization Department</label>
                  <select
                    value={expertForm.specialization}
                    onChange={(e) => setExpertForm({ ...expertForm, specialization: e.target.value })}
                    className="admin-select"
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

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Years Experience</label>
                  <input
                    type="text" required value={expertForm.experience}
                    onChange={(e) => setExpertForm({ ...expertForm, experience: e.target.value })}
                    className="admin-input"
                    placeholder="e.g. 10 years"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Crops Expertise</label>
                  <input
                    type="text" required value={expertForm.crops}
                    onChange={(e) => setExpertForm({ ...expertForm, crops: e.target.value })}
                    className="admin-input"
                    placeholder="e.g. Banana, Coconut, Paddy"
                  />
                </div>

                <div className="md:col-span-2 flex justify-end gap-2 mt-2">
                  <button type="submit" className="px-5 py-2 rounded-xl btn-primary text-slate-100 cursor-pointer">
                    Save Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowExpertForm(false); setEditingExpertId(null); }}
                    className="px-5 py-2 rounded-xl bg-slate-800 text-slate-400 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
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
          {showPasswordResetModal && resetPassUser && (
            <div className="fixed inset-0 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm z-50 p-4 animate-fade-in">
              <div className="w-full max-w-sm glass-panel p-6 rounded-3xl border border-slate-800 relative">
                <button
                  onClick={() => { setShowPasswordResetModal(false); setResetPassUser(null); }}
                  className="absolute top-4 right-4 text-slate-500 hover:text-slate-300 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>

                <h3 className="text-sm font-bold text-slate-100 mb-2.5">Reset Specialist Password</h3>
                <p className="text-[11px] text-slate-400 mb-4">
                  Account: <strong>{resetPassUser.fullName} (@{resetPassUser.username})</strong>
                </p>

                <form onSubmit={handleResetPasswordSubmit} className="flex flex-col gap-4 text-xs">
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] uppercase font-mono text-slate-500 font-bold">New Temporary Password</label>
                    <input
                      type="password" required value={newResetPassword}
                      onChange={(e) => setNewResetPassword(e.target.value)}
                      placeholder="Min 6 characters..."
                      className="admin-input w-full"
                    />
                  </div>
                  <button type="submit" className="w-full py-2.5 rounded-xl btn-primary text-slate-100 font-bold cursor-pointer">
                    Apply Reset
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* FARMER MANAGEMENT TAB */}
      {/* ---------------------------------------------------- */}
      {activeTab === 'farmers' && (
        <div className="flex flex-col gap-6 animate-fade-in">
          
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <h3 className="text-lg font-bold text-slate-100">Farmer Profiles Directory</h3>
            
            <div className="flex items-center gap-3 w-full md:w-auto">
              <button
                onClick={() => {
                  setFarmerForm({
                    fullName: '',
                    username: '',
                    password: '',
                    phone: '',
                    email: '',
                    district: 'Kottayam',
                    language: 'en',
                    farmSize: '2.5',
                    primaryCrop: 'Banana',
                    village: ''
                  });
                  setShowFarmerForm(!showFarmerForm);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl btn-primary text-xs font-semibold cursor-pointer text-slate-100 shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Farmer Account</span>
              </button>

              <div className="relative w-full md:w-64">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={farmerSearch}
                  onChange={(e) => setFarmerSearch(e.target.value)}
                  placeholder="Search farmers by name / username..."
                  className="admin-input w-full pl-9 pr-4"
                />
              </div>
            </div>
          </div>

          {/* Farmer Creation Form */}
          {showFarmerForm && (
            <div className="glass-panel p-6 rounded-3xl border border-emerald-500/15 animate-fade-in">
              <span className="text-xs uppercase font-mono tracking-widest text-emerald-400 font-bold border-b border-slate-800 pb-2.5 block mb-4">
                Register New Farmer Account
              </span>

              <form onSubmit={handleFarmerSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold">
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Farmer Full Name</label>
                  <input
                    type="text" required value={farmerForm.fullName}
                    onChange={(e) => setFarmerForm({ ...farmerForm, fullName: e.target.value })}
                    className="admin-input"
                    placeholder="Vignesh Kumar"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Unique Username</label>
                  <input
                    type="text" required value={farmerForm.username}
                    onChange={(e) => setFarmerForm({ ...farmerForm, username: e.target.value })}
                    className="admin-input"
                    placeholder="vicky_kumar"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Password</label>
                  <input
                    type="password" required value={farmerForm.password}
                    onChange={(e) => setFarmerForm({ ...farmerForm, password: e.target.value })}
                    className="admin-input"
                    placeholder="Min 6 characters..."
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Mobile Number</label>
                  <input
                    type="tel" required value={farmerForm.phone}
                    onChange={(e) => setFarmerForm({ ...farmerForm, phone: e.target.value })}
                    className="admin-input"
                    placeholder="+919876543210"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Email Address (Optional)</label>
                  <input
                    type="email" value={farmerForm.email}
                    onChange={(e) => setFarmerForm({ ...farmerForm, email: e.target.value })}
                    className="admin-input"
                    placeholder="vicky@example.com"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">District Location</label>
                  <select
                    value={farmerForm.district}
                    onChange={(e) => setFarmerForm({ ...farmerForm, district: e.target.value })}
                    className="admin-input"
                  >
                    {['Kottayam', 'Palakkad', 'Idukki', 'Thrissur', 'Wayanad'].map(dist => (
                      <option key={dist} value={dist}>{dist}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Preferred Language</label>
                  <select
                    value={farmerForm.language}
                    onChange={(e) => setFarmerForm({ ...farmerForm, language: e.target.value })}
                    className="admin-input"
                  >
                    <option value="en">English (EN)</option>
                    <option value="ml">Malayalam (ML)</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Farm Size (Acres)</label>
                  <input
                    type="number" step="0.1" required value={farmerForm.farmSize}
                    onChange={(e) => setFarmerForm({ ...farmerForm, farmSize: e.target.value })}
                    className="admin-input"
                    placeholder="2.5"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Primary Crop Specialization</label>
                  <select
                    value={farmerForm.primaryCrop}
                    onChange={(e) => setFarmerForm({ ...farmerForm, primaryCrop: e.target.value })}
                    className="admin-input"
                  >
                    <option value="">Select Primary Crop...</option>
                    {['Banana', 'Coconut', 'Paddy', 'Rubber', 'Pepper', 'Tomato', 'Tapioca'].map(crop => (
                      <option key={crop} value={crop}>{crop}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-[10px] uppercase font-mono text-slate-500">Village Name</label>
                  <input
                    type="text" value={farmerForm.village}
                    onChange={(e) => setFarmerForm({ ...farmerForm, village: e.target.value })}
                    className="admin-input"
                    placeholder="Kumarakom"
                  />
                </div>

                <div className="md:col-span-2 flex justify-end gap-2.5 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowFarmerForm(false)}
                    className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl btn-primary text-slate-100 font-bold cursor-pointer"
                  >
                    Register Account
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-semibold">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4">Farmer</th>
                  <th className="py-3 px-4">Contact Detail</th>
                  <th className="py-3 px-4">District</th>
                  <th className="py-3 px-4">Village</th>
                  <th className="py-3 px-4">Crop & Land Details</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4">Account Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-slate-200">
                {filteredFarmers.map(farm => (
                  <tr key={farm.id} className="hover:bg-emerald-950/5">
                    <td className="py-4 px-4">
                      <div>
                        <span className="font-bold text-slate-200 block">{farm.fullName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">@{farm.username}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 font-mono">
                      <div>{farm.phone}</div>
                      {farm.email && <div className="text-[10px] text-slate-500">{farm.email}</div>}
                    </td>
                    <td className="py-4 px-4">{farm.district}</td>
                    <td className="py-4 px-4">{farm.village || 'N/A'}</td>
                    <td className="py-4 px-4">
                      {farm.primaryCrop ? (
                        <div>
                          <span className="px-2 py-0.5 rounded bg-emerald-950/20 text-emerald-400 font-mono text-[9px] font-bold mr-1">
                            {farm.primaryCrop}
                          </span>
                          <span className="text-slate-400 font-mono text-[10px]">{farm.farmSize} acres</span>
                        </div>
                      ) : (
                        <span className="text-slate-500 font-normal italic">Onboarding incomplete</span>
                      )}
                    </td>
                    <td className="py-4 px-4 uppercase font-mono">{farm.language}</td>
                    <td className="py-4 px-4">
                      <button
                        onClick={() => handleToggleFarmerStatus(farm.id)}
                        className={`px-3 py-1 rounded-xl text-[9px] font-bold tracking-wide uppercase cursor-pointer border ${
                          farm.status === 'active'
                            ? 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400'
                            : 'bg-red-950/40 border-red-500/20 text-red-400'
                        }`}
                      >
                        {farm.status === 'active' ? 'Active' : 'Blocked'}
                      </button>
                    </td>
                  </tr>
                ))}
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
                    <div className="flex items-center gap-2.5 text-xs font-semibold">
                      {fb.status === 'resolved' ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-950/40 border border-emerald-500/20 text-emerald-400 text-[10px] font-semibold">{t('admin.statusResolved')}</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-950/40 border border-amber-500/20 text-amber-400 text-[10px] font-semibold">{t('admin.statusPending')}</span>
                      )}
                      <span className="font-bold text-slate-200">{fb.name}</span>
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

    </div>
  );
}
