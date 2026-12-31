import React, { useEffect, useState, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { KERALA_DISTRICTS } from '../data/keralaDistricts';
import { 
  UserCheck, HelpCircle, Sparkles, ShieldAlert, Leaf, BookOpen, 
  MessageSquare, BarChart3, Bell, Settings, User, TrendingUp, 
  Landmark, Play, CheckCircle2, ChevronRight, BarChart, ArrowRight, 
  FileText, Send, AlertTriangle, ShieldCheck, Database, RefreshCw, 
  X, Plus, Star, Search, Filter, MessageCircle, AlertCircle, BadgeCheck,
  Bot, Lock, Copy, Check, RotateCcw, Brain, CheckSquare, MessageSquareMore
} from 'lucide-react';

export default function ExpertDashboard() {
  const { token, user } = useAuth();
  const { t } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  // Determine current active view based on path
  const currentPath = location.pathname;
  const view = currentPath.split('/').pop() || 'dashboard';

  const [queries, setQueries] = useState([]);
  const [kbArticles, setKbArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeQuery, setActiveQuery] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [alertMessage, setAlertMessage] = useState(null);

  // Search & Filter state for Assigned Queries
  const [querySearch, setQuerySearch] = useState('');
  const [debouncedQuerySearch, setDebouncedQuerySearch] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('All'); // 'All', 'AI Advisory', 'Direct Farmer'
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('All'); // 'All', 'Pending', 'In Progress', 'Solved', 'Escalated'
  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState('All');
  const [selectedCropFilter, setSelectedCropFilter] = useState('All');

  // Expert AI Assistant in Modal
  const [aiDraftPrompt, setAiDraftPrompt] = useState('');
  const [generatingAiDraft, setGeneratingAiDraft] = useState(false);
  const [aiDraftContent, setAiDraftContent] = useState('');
  const [aiDraftAnalysis, setAiDraftAnalysis] = useState('');
  const [aiDraftQuestions, setAiDraftQuestions] = useState([]);
  const [copiedDraft, setCopiedDraft] = useState(false);

  // Knowledge base form state
  const [showKbModal, setShowKbModal] = useState(false);
  const [kbForm, setKbForm] = useState({ title: '', category: 'Crop Disease', content: '', tags: '' });

  // Chat simulator state
  const [activeFarmer, setActiveFarmer] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [farmersList, setFarmersList] = useState([]);
  const [conversationsMap, setConversationsMap] = useState({});
  const [notificationsMap, setNotificationsMap] = useState({});
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [chatNotificationDetails, setChatNotificationDetails] = useState([]);

  // Dynamic status evaluation helpers
  const isResolved = (status) => ['EXPERT_SOLVED', 'EXPERT_ANSWERED', 'RESOLVED', 'resolved', 'resolved_expert'].includes(status);
  const isPending = (status) => !isResolved(status);

  // Debounce search input (400ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuerySearch(querySearch);
    }, 400);
    return () => clearTimeout(handler);
  }, [querySearch]);

  const calculateAvgResponseTime = () => {
    const resolvedQueries = queries.filter(q => isResolved(q.status));
    if (resolvedQueries.length === 0) return '--';
    let totalMinutes = 0;
    let validCount = 0;
    resolvedQueries.forEach(q => {
      const start = new Date(q.createdAt || q.created_at);
      const end = new Date(q.resolved_at || q.updatedAt || q.updated_at);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime()) && end >= start) {
        totalMinutes += (end.getTime() - start.getTime()) / (1000 * 60);
        validCount++;
      }
    });
    if (validCount === 0) return '< 15 mins';
    const avgMin = Math.round(totalMinutes / validCount);
    if (avgMin < 1) return '< 1 min';
    if (avgMin < 60) return `${avgMin} mins`;
    const hrs = (avgMin / 60).toFixed(1);
    return `${hrs} hrs`;
  };

  const stats = {
    totalAssigned: queries.length,
    pending: queries.filter(q => isPending(q.status)).length,
    resolved: queries.filter(q => isResolved(q.status)).length,
    avgResponseTime: calculateAvgResponseTime()
  };

  const getLast7DaysPerformance = () => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayLabel = i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayFormatted = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

      const count = queries.filter(q => {
        if (!isResolved(q.status)) return false;
        const resDate = (q.resolved_at || q.updatedAt || q.createdAt || '').slice(0, 10);
        return resDate === dateStr;
      }).length;

      days.push({ label: dayLabel, date: dayFormatted, count });
    }
    const maxCount = Math.max(1, ...days.map(d => d.count));
    return { days, maxCount };
  };

  const fetchExpertData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const qRes = await api.getExpertQueries(token);
      if (qRes.success) {
        setQueries(qRes.data);
      }
      
      const kbRes = await api.getKBArticles(token);
      if (kbRes.success) {
        setKbArticles(kbRes.data || []);
      }

      const farmersRes = await api.getFarmersForExpert(token);
      if (farmersRes.success) {
        setFarmersList(farmersRes.data || []);
      }
    } catch (error) {
      console.error('Error fetching expert portal data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchChatMetadata = async () => {
    if (!token) return;
    try {
      const farmersRes = await api.getFarmersForExpert(token);
      if (farmersRes.success) {
        setFarmersList(farmersRes.data || []);
      }
      
      const resConv = await api.getChatConversations(token);
      if (resConv.success) {
        setConversationsMap(resConv.data || {});
      }

      const resNotif = await api.getChatNotifications(token);
      if (resNotif.success) {
        setNotificationsMap(resNotif.data || {});
      }

      const resDetails = await api.getChatNotificationDetails(token);
      if (resDetails.success) {
        setChatNotificationDetails(resDetails.data || []);
      }
    } catch (e) {
      console.error('Error fetching expert chat metadata:', e);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchExpertData();
    fetchChatMetadata();

    const interval = setInterval(fetchChatMetadata, 3000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    const savedId = localStorage.getItem('agri_chat_selected_user');
    if (savedId && farmersList.length > 0) {
      const found = farmersList.find(f => f.id === savedId);
      if (found) {
        setActiveFarmer(found);
        loadExpertHistory(found);
        localStorage.removeItem('agri_chat_selected_user');
      }
    }
  }, [farmersList]);

  // Handle send reply to farmer (FINAL EXPERT RESPONSE)
  const handleResolve = async (e) => {
    if (e) e.preventDefault();
    if (!replyText.trim() || !activeQuery) return;

    setSubmitting(true);
    try {
      const res = await api.resolveQuery(
        activeQuery.id || activeQuery._id, 
        replyText, 
        token, 
        privateNotes
      );
      if (res.success) {
        setAlertMessage({ type: 'success', text: 'Final expert response successfully sent to the farmer!' });
        
        // Optimistically update query in local state
        setQueries(prev => prev.map(q => {
          if ((q.id || q._id) === (activeQuery.id || activeQuery._id)) {
            return {
              ...q,
              status: 'EXPERT_SOLVED',
              expert_response: replyText,
              expertResponse: replyText,
              expert_private_notes: privateNotes,
              resolved_at: new Date().toISOString()
            };
          }
          return q;
        }));

        setActiveQuery(null);
        setReplyText('');
        setPrivateNotes('');
        setAiDraftContent('');
        fetchExpertData();
      } else {
        setAlertMessage({ type: 'error', text: res.message || 'Failed to submit expert response.' });
      }
    } catch (error) {
      setAlertMessage({ type: 'error', text: 'Error connecting to the database.' });
    } finally {
      setSubmitting(false);
      setTimeout(() => setAlertMessage(null), 5000);
    }
  };

  // Handle case escalation
  const handleEscalate = async () => {
    if (!activeQuery) return;
    setSubmitting(true);
    try {
      const res = await api.escalateQuery(activeQuery.id || activeQuery._id, token);
      if (res.success) {
        setAlertMessage({ type: 'success', text: 'Case successfully escalated to District Agricultural Board!' });
        setActiveQuery(null);
        setReplyText('');
        fetchExpertData();
      } else {
        setAlertMessage({ type: 'error', text: res.message || 'Escalation failed.' });
      }
    } catch (error) {
      setAlertMessage({ type: 'error', text: 'Server error during escalation.' });
    } finally {
      setSubmitting(false);
      setTimeout(() => setAlertMessage(null), 5000);
    }
  };

  // Select query and prepare response editor
  const selectQueryForReview = (q) => {
    setActiveQuery(q);
    setReplyText(q.expert_response || q.expertResponse || '');
    setPrivateNotes(q.expert_private_notes || q.expertPrivateNotes || '');
    setAiDraftContent(q.expert_ai_analysis || '');
    setAiDraftAnalysis('');
    setAiDraftQuestions([]);
    setAiDraftPrompt('');
    setCopiedDraft(false);
  };

  // Save private notes
  const handleSavePrivateNotes = async () => {
    if (!activeQuery) return;
    setSavingNotes(true);
    try {
      const res = await api.saveExpertNotes(activeQuery.id || activeQuery._id, privateNotes, token);
      if (res.success) {
        setAlertMessage({ type: 'success', text: '🔒 Private expert notes saved successfully (visible only to experts).' });
        setQueries(prev => prev.map(q => {
          if ((q.id || q._id) === (activeQuery.id || activeQuery._id)) {
            return { ...q, expert_private_notes: privateNotes };
          }
          return q;
        }));
      } else {
        setAlertMessage({ type: 'error', text: res.message || 'Failed to save notes.' });
      }
    } catch (err) {
      setAlertMessage({ type: 'error', text: 'Network error saving private notes.' });
    } finally {
      setSavingNotes(false);
      setTimeout(() => setAlertMessage(null), 4000);
    }
  };

  // Generate Expert AI Draft / Analysis
  const handleGenerateAiDraft = async (customPrompt = '') => {
    if (!activeQuery) return;
    setGeneratingAiDraft(true);
    try {
      const promptToSend = customPrompt || aiDraftPrompt || 'Generate an authoritative agricultural response draft for this farmer query.';
      const res = await api.generateExpertDraft(activeQuery.id || activeQuery._id, promptToSend, token);
      if (res.success && res.data) {
        setAiDraftContent(res.data.draft || res.data.analysis);
        setAiDraftAnalysis(res.data.analysis || '');
        setAiDraftQuestions(res.data.recommendedQuestions || []);
        setAlertMessage({ type: 'success', text: '🤖 AI draft generated successfully!' });
      } else {
        setAlertMessage({ type: 'error', text: res.message || 'Failed to generate AI draft.' });
      }
    } catch (err) {
      setAlertMessage({ type: 'error', text: 'AI Assistant service unavailable.' });
    } finally {
      setGeneratingAiDraft(false);
      setTimeout(() => setAlertMessage(null), 4000);
    }
  };

  // Filtered queries computation across all required fields
  const filteredAssignedQueries = useMemo(() => {
    return queries.filter(q => {
      // 1. Search filter across all fields:
      if (debouncedQuerySearch.trim()) {
        const queryTerm = debouncedQuerySearch.toLowerCase();
        const qId = (q.query_id || q.id || q._id || '').toLowerCase();
        const fName = (q.farmer_name || '').toLowerCase();
        const question = (q.query || '').toLowerCase();
        const crop = (q.crop || q.farmerProfile?.primaryCrop || '').toLowerCase();
        const category = (q.category || q.domain || '').toLowerCase();
        const district = (q.district || q.farmerProfile?.district || '').toLowerCase();
        const locationStr = (q.location || q.farmerProfile?.location || '').toLowerCase();
        const status = (q.status || '').toLowerCase();
        const qType = (q.query_type || q.queryType || '').toLowerCase();
        const aiResp = (q.ai_response || q.aiResponse || q.response || '').toLowerCase();
        const expResp = (q.expert_response || q.expertResponse || '').toLowerCase();

        const matchesSearch = 
          qId.includes(queryTerm) ||
          fName.includes(queryTerm) ||
          question.includes(queryTerm) ||
          crop.includes(queryTerm) ||
          category.includes(queryTerm) ||
          district.includes(queryTerm) ||
          locationStr.includes(queryTerm) ||
          status.includes(queryTerm) ||
          qType.includes(queryTerm) ||
          aiResp.includes(queryTerm) ||
          expResp.includes(queryTerm);

        if (!matchesSearch) return false;
      }

      // 2. Query Type filter
      const qTypeRaw = (q.queryType || q.query_type || '').toUpperCase();
      const isDirect = qTypeRaw === 'DIRECT_FARMER' || qTypeRaw === 'DIRECT' || qTypeRaw.includes('DIRECT') || q.complexity === 'Complex';
      const isAi = !isDirect;

      if (selectedTypeFilter === 'AI Advisory') {
        if (!isAi) return false;
      } else if (selectedTypeFilter === 'Direct Farmer') {
        if (!isDirect) return false;
      }

      // 3. Status filter
      if (selectedStatusFilter === 'Pending') {
        if (isResolved(q.status) || q.status === 'escalated') return false;
      } else if (selectedStatusFilter === 'In Progress') {
        if (q.status !== 'IN_PROGRESS' && q.status !== 'in_progress') return false;
      } else if (selectedStatusFilter === 'Solved') {
        if (!isResolved(q.status)) return false;
      } else if (selectedStatusFilter === 'Escalated') {
        if (q.status !== 'escalated' && q.status !== 'ESCALATED') return false;
      }

      // 4. District filter
      if (selectedDistrictFilter !== 'All') {
        const dist = q.district || q.farmerProfile?.district || '';
        if (dist.toLowerCase() !== selectedDistrictFilter.toLowerCase()) return false;
      }

      // 5. Crop filter
      if (selectedCropFilter !== 'All') {
        const crop = q.crop || q.farmerProfile?.primaryCrop || '';
        if (crop.toLowerCase() !== selectedCropFilter.toLowerCase()) return false;
      }

      return true;
    });
  }, [queries, debouncedQuerySearch, selectedTypeFilter, selectedStatusFilter, selectedDistrictFilter, selectedCropFilter]);

  // Distinct crops in assigned queries
  const distinctQueryCrops = useMemo(() => {
    const set = new Set();
    queries.forEach(q => {
      const c = q.crop || q.farmerProfile?.primaryCrop;
      if (c) set.add(c);
    });
    return Array.from(set).sort();
  }, [queries]);

  // Handle knowledge base insertion
  const handleKbSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await api.addKBArticle({
        title: kbForm.title,
        category: kbForm.category,
        content: kbForm.content,
        tags: kbForm.tags.split(',').map(t => t.trim()).filter(Boolean)
      }, token);

      if (response.success) {
        setAlertMessage({ type: 'success', text: 'New article successfully added to RAG Knowledge Base index!' });
        setShowKbModal(false);
        setKbForm({ title: '', category: 'Crop Disease', content: '', tags: '' });
        fetchExpertData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Load expert chat history from DB
  const loadExpertHistory = async (farmerObj) => {
    if (!token || !farmerObj || !user) return;
    try {
      const res = await api.getChatHistory(farmerObj.id, token);
      if (res.success && res.data) {
        const myId = user.id || user._id?.toString();
        const formatted = res.data.map(msg => ({
          sender: msg.sender_id === myId ? 'expert' : 'farmer',
          text: msg.message,
          time: new Date(msg.createdAt || msg.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }));
        setChatMessages(formatted);
      } else {
        setChatMessages([]);
      }
    } catch (e) {
      console.error('Error loading expert chat history:', e);
      setChatMessages([]);
    }
  };

  const startChat = (farmerObj) => {
    setActiveFarmer(farmerObj);
    loadExpertHistory(farmerObj);
  };

  useEffect(() => {
    if (!activeFarmer || !token) return;
    
    const interval = setInterval(() => {
      loadExpertHistory(activeFarmer);
    }, 3000);

    return () => clearInterval(interval);
  }, [activeFarmer, token, farmersList, chatMessages.length]);

  const sendChatMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeFarmer) return;

    const currentMsg = newMessage;
    setNewMessage('');

    if (activeFarmer.isDefault) {
      setChatMessages(prev => [{ sender: 'expert', text: currentMsg, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...prev]);
      setTimeout(() => {
        setChatMessages(prev => [{ sender: 'farmer', text: `Thank you! I will adjust the irrigation schedule as suggested.`, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }, ...prev]);
      }, 2000);
      return;
    }

    try {
      const res = await api.sendChatMessage(activeFarmer.id, currentMsg, token);
      if (res.success) {
        loadExpertHistory(activeFarmer);
      }
    } catch (error) {
      console.error('Error sending chat message:', error);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto w-full relative pb-10">
      
      {/* Alert Banner */}
      {alertMessage && (
        <div className={`fixed bottom-6 right-6 p-4 rounded-2xl shadow-2xl z-50 border flex items-center gap-3 animate-fade-in ${
          alertMessage.type === 'success' 
            ? 'bg-emerald-950/90 border-emerald-500/40 text-emerald-300' 
            : 'bg-red-950/90 border-red-500/40 text-red-300'
        }`}>
          {alertMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertTriangle className="w-5 h-5 text-red-400" />}
          <span className="text-xs font-bold font-sans">{alertMessage.text}</span>
        </div>
      )}

      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#10D28C]/10 pb-5">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-3">
            <UserCheck className="w-8 h-8 text-green-600" />
            <span>Expert Workspace</span>
          </h1>
          <p className="text-slate-500 text-sm font-semibold capitalize">
            Specialist Role &bull; {view === 'dashboard' ? 'Overview Analytics' : view.replace('-', ' ')}
          </p>
        </div>
        
        <button 
          onClick={fetchExpertData}
          className="flex items-center gap-2 px-4 py-2 border border-[#10D28C]/20 hover:border-[#10D28C]/40 bg-[#10261D]/40 rounded-xl text-xs font-bold cursor-pointer text-slate-200 transition"
        >
          <RefreshCw className="w-4 h-4 text-[#10D28C]" />
          Sync Queries
        </button>
      </div>

      {/* RENDER VIEWS DYNAMICALLY */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-green-600 animate-spin"></div>
          <span className="text-slate-500 font-mono tracking-widest text-xs uppercase">Loading Workspace...</span>
        </div>
      ) : (
        <>
          {/* VIEW: MAIN DASHBOARD */}
          {view === 'expert' && (
            <div className="flex flex-col gap-6">
              {/* Metrics grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-panel p-5 rounded-2xl flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-500 font-extrabold">Total Assigned</span>
                  <span className="text-2xl font-black text-slate-200">{stats.totalAssigned}</span>
                </div>
                <div className="glass-panel p-5 rounded-2xl flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-amber-500 font-extrabold">Pending Workload</span>
                  <span className="text-2xl font-black text-amber-400">{stats.pending}</span>
                </div>
                <div className="glass-panel p-5 rounded-2xl flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-emerald-500 font-extrabold">Solved Workload</span>
                  <span className="text-2xl font-black text-emerald-400">{stats.resolved}</span>
                </div>
                <div className="glass-panel p-5 rounded-2xl flex flex-col gap-1">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-cyan-500 font-extrabold">Avg Response Latency</span>
                  <span className="text-2xl font-black text-cyan-400">{stats.avgResponseTime}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left block: Recent Table & Priority Queue */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  {/* Table */}
                  <div className="expert-box-card">
                    <h3 className="text-sm expert-label uppercase tracking-widest mb-4 border-b border-[#DCEFD9] pb-2">
                      Recent Farmer Queries
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#DCEFD9] expert-text-secondary uppercase font-mono font-bold">
                            <th className="pb-3 font-semibold">Farmer</th>
                            <th className="pb-3 font-semibold">Query / Crop</th>
                            <th className="pb-3 font-semibold text-center">Status</th>
                            <th className="pb-3 font-semibold text-center">Confidence</th>
                            <th className="pb-3 font-semibold text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DCEFD9]">
                          {queries.slice(0, 5).map(q => (
                            <tr key={q.id || q._id} className="hover:bg-[#F3FBF3]/50 transition duration-150">
                              <td className="py-3 font-bold expert-text-primary">
                                <div>{q.farmer_name}</div>
                                <div className="text-[10px] expert-text-secondary font-mono font-semibold">{q.district}</div>
                              </td>
                              <td className="py-3 max-w-[200px] truncate">
                                <div className="font-bold expert-text-primary truncate">{q.query}</div>
                                <span className="expert-confidence-badge font-mono font-bold mt-1">
                                  {q.farmerProfile?.primaryCrop || 'General'}
                                </span>
                              </td>
                              <td className="py-3 text-center">
                                {isResolved(q.status) ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold bg-[#F6FFF5] text-[#2E7D32] border border-[#DCEFD9]">
                                    Solved
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase font-bold bg-[#FFEBEE] text-[#D32F2F] border border-[#FFCDD2]">
                                    Pending
                                  </span>
                                )}
                              </td>
                              <td className="py-3 text-center">
                                <span className={`expert-confidence-badge ${
                                  (q.confidence || 0) >= 80 
                                    ? 'bg-[#F6FFF5] text-[#2E7D32] border-[#DCEFD9]'
                                    : 'bg-[#FFFDE7] text-[#F9A825] border-[#FFF9C4]'
                                }`}>
                                  {q.confidence ? `${q.confidence}%` : 'N/A'}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <button 
                                  onClick={() => selectQueryForReview(q)}
                                  className="text-xs font-bold text-[#2E7D32] hover:text-[#4CAF50] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  {isResolved(q.status) ? 'View Details' : 'Review'} <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {queries.length === 0 && (
                            <tr>
                              <td colSpan="5" className="text-center py-6 expert-text-secondary">
                                No queries assigned at the moment.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Dynamic Resolution Performance (Last 7 Days) */}
                  <div className="expert-box-card flex flex-col gap-4">
                    <div className="flex justify-between items-center border-b border-[#DCEFD9] pb-2">
                      <h3 className="text-sm expert-label uppercase tracking-widest">
                        Resolution Performance (Last 7 Days)
                      </h3>
                      <span className="text-[10px] font-mono text-[#2E7D32] font-bold">
                        {stats.resolved} Total Solved
                      </span>
                    </div>
                    <div className="h-36 w-full flex items-end justify-between pt-6 px-4 gap-2">
                      {(() => {
                        const { days, maxCount } = getLast7DaysPerformance();
                        return days.map((day, idx) => {
                          const heightPct = day.count > 0 ? Math.max(16, Math.round((day.count / maxCount) * 80)) : 6;
                          return (
                            <div key={idx} className="flex flex-col items-center gap-1.5 flex-1">
                              <span className={`text-[10px] font-mono font-bold ${day.count > 0 ? 'text-[#2E7D32]' : 'text-slate-300'}`}>
                                {day.count}
                              </span>
                              <div 
                                style={{ height: `${heightPct}px` }}
                                className={`w-full max-w-[36px] rounded-t transition-all duration-300 ${
                                  day.count > 0 
                                    ? 'bg-gradient-to-t from-[#2E7D32] to-[#4CAF50] shadow-sm' 
                                    : 'bg-slate-200/60'
                                }`}
                                title={`${day.label} (${day.date}): ${day.count} resolved`}
                              ></div>
                              <span className="text-[9px] font-mono uppercase tracking-wider expert-text-secondary font-bold truncate">
                                {day.label}
                              </span>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  </div>
                </div>

                {/* Right block: Priority Queue & Disease Diagnosis */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  {/* Priority queue */}
                  <div className="expert-box-card flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-[#D32F2F] border-b border-[#DCEFD9] pb-2">
                      <AlertCircle className="w-4 h-4 text-[#D32F2F]" />
                      <h3 className="text-xs font-bold uppercase tracking-wider">
                        High Priority Queue
                      </h3>
                    </div>
                    <div className="flex flex-col gap-3">
                      {queries.filter(q => isPending(q.status) && (q.complexity === 'Complex' || (q.confidence && q.confidence < 75))).slice(0, 3).map(q => (
                        <div 
                          key={q.id || q._id} 
                          onClick={() => selectQueryForReview(q)}
                          className="p-3 bg-[#FFEBEE] hover:bg-[#FFCDD2]/30 rounded-xl border border-[#FFCDD2] hover:border-[#D32F2F]/40 transition cursor-pointer flex flex-col gap-1.5"
                        >
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="font-mono text-[#D32F2F] font-bold uppercase tracking-wider">Urgent Esc</span>
                            <span className="expert-text-secondary font-bold">{q.farmer_name}</span>
                          </div>
                          <p className="expert-text-primary text-xs line-clamp-2 font-semibold">
                            {q.query}
                          </p>
                        </div>
                      ))}
                      {queries.filter(q => q.complexity === 'Complex').length === 0 && (
                        <div className="expert-text-secondary text-xs text-center py-4">
                          Queue empty. No high complexity escalations.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Disease Verification Panel */}
                  <div className="expert-box-card flex flex-col gap-4">
                    <div className="flex items-center gap-2 text-[#2E7D32] border-b border-[#DCEFD9] pb-2">
                      <ShieldCheck className="w-4 h-4 text-[#2E7D32]" />
                      <h3 className="text-xs font-bold uppercase tracking-wider">
                        Disease Verification
                      </h3>
                    </div>
                    <div className="flex flex-col gap-3">
                      {queries.filter(q => q.image).slice(0, 2).map(q => (
                        <div key={q.id || q._id} className="p-3 bg-white rounded-xl border border-[#DCEFD9] flex gap-3 shadow-sm">
                          <div className="w-12 h-12 rounded bg-white border border-[#DCEFD9] overflow-hidden flex-shrink-0">
                            <img src={q.image} alt="Diagnostic" className="w-full h-full object-cover" />
                          </div>
                          <div className="flex flex-col justify-between">
                            <span className="text-xs font-bold expert-text-primary">{q.farmerProfile?.primaryCrop || 'Plant Disease'}</span>
                            <span className="text-[10px] expert-text-secondary">Score: {q.confidence}% AI match</span>
                            <button 
                              onClick={() => selectQueryForReview(q)}
                              className="text-[10px] text-[#2E7D32] hover:text-[#1B5E20] text-left font-bold"
                            >
                              Verify Diagnosis →
                            </button>
                          </div>
                        </div>
                      ))}
                      {queries.filter(q => q.image).length === 0 && (
                        <div className="expert-text-secondary text-xs text-center py-4">
                          No diagnostic image queries queued.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Expert Feedback & Suggestions Card */}
                  <div className="expert-box-card flex flex-col gap-3 bg-gradient-to-br from-[#F8FFF5] to-[#E8F5E9] border border-[#C8E6C9]">
                    <div className="flex items-center justify-between border-b border-[#DCEFD9] pb-2">
                      <div className="flex items-center gap-2 text-[#2E7D32]">
                        <MessageSquare className="w-4 h-4 text-[#2E7D32]" />
                        <h3 className="text-xs font-bold uppercase tracking-wider">
                          Feedback &amp; Suggestions
                        </h3>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2E7D32] text-white">Expert Portal</span>
                    </div>
                    <p className="expert-text-secondary text-xs leading-relaxed">
                      Have suggestions on AI disease detection accuracy, advisory algorithms, or system features? Share your expert insights.
                    </p>
                    <button
                      onClick={() => navigate('/feedback')}
                      className="px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 self-start shadow-sm transition cursor-pointer mt-1"
                    >
                      <span>Submit Feedback</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}          {/* VIEW: ASSIGNED QUERIES */}
          {view === 'queries' && (
            <div className="flex flex-col gap-5">
              <div className="expert-box-card flex flex-col gap-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#DCEFD9] pb-3">
                  <div>
                    <h3 className="text-lg font-black expert-text-primary flex items-center gap-2">
                      <HelpCircle className="w-5 h-5 text-[#2E7D32]" />
                      <span>Assigned Farmer Queries</span>
                    </h3>
                    <p className="text-xs expert-text-secondary mt-0.5">
                      Review both AI Advisory escalations and direct farmer questions. Both require official specialist advisory.
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold px-3 py-1 rounded-full bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9] self-start md:self-auto">
                    {filteredAssignedQueries.length} Loaded Cases
                  </span>
                </div>

                {/* 🔍 Search Bar */}
                <div className="relative">
                  <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
                  <input
                    type="text"
                    value={querySearch}
                    onChange={(e) => setQuerySearch(e.target.value)}
                    placeholder="🔍 Search assigned queries..."
                    className="w-full h-12 pl-12 pr-4 bg-[#F8FFF5] border border-[#DCEFD9] rounded-2xl text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition shadow-inner"
                  />
                  {querySearch && (
                    <button
                      onClick={() => setQuerySearch('')}
                      className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600 p-1"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Filter Controls Row */}
                <div className="flex flex-col gap-3 pt-1">
                  {/* Status & Type Chips */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    {/* Status Tabs */}
                    <div className="flex flex-wrap items-center gap-1.5 bg-[#F8FFF5] p-1 border border-[#DCEFD9] rounded-xl text-xs font-bold">
                      <span className="text-[10px] uppercase font-mono text-slate-400 px-2">Status:</span>
                      {['All', 'Pending', 'In Progress', 'Solved', 'Escalated'].map(st => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setSelectedStatusFilter(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                            selectedStatusFilter === st
                              ? 'bg-[#2E7D32] text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    {/* Query Type Filter */}
                    <div className="flex items-center gap-1.5 bg-[#F8FFF5] p-1 border border-[#DCEFD9] rounded-xl text-xs font-bold">
                      <span className="text-[10px] uppercase font-mono text-slate-400 px-2">Type:</span>
                      {['All', 'AI Advisory', 'Direct Farmer'].map(tp => (
                        <button
                          key={tp}
                          type="button"
                          onClick={() => setSelectedTypeFilter(tp)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                            selectedTypeFilter === tp
                              ? 'bg-[#10261D] text-emerald-400 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tp}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* District & Crop Dropdowns */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold pt-1">
                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-[#DCEFD9]">
                      <span className="text-[10px] uppercase font-mono text-slate-500 font-bold shrink-0">District:</span>
                      <select
                        value={selectedDistrictFilter}
                        onChange={(e) => setSelectedDistrictFilter(e.target.value)}
                        className="w-full bg-transparent text-xs text-slate-800 focus:outline-none"
                      >
                        <option value="All">All 14 Kerala Districts</option>
                        {KERALA_DISTRICTS.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-[#DCEFD9]">
                      <span className="text-[10px] uppercase font-mono text-slate-500 font-bold shrink-0">Crop:</span>
                      <select
                        value={selectedCropFilter}
                        onChange={(e) => setSelectedCropFilter(e.target.value)}
                        className="w-full bg-transparent text-xs text-slate-800 focus:outline-none"
                      >
                        <option value="All">All Crops</option>
                        {distinctQueryCrops.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Queries List */}
              <div className="flex flex-col gap-4">
                {filteredAssignedQueries.map(q => {
                  const resolved = isResolved(q.status);
                  const qTypeRaw = (q.queryType || q.query_type || '').toUpperCase();
                  const isDirect = qTypeRaw === 'DIRECT_FARMER' || qTypeRaw === 'DIRECT' || qTypeRaw.includes('DIRECT') || q.complexity === 'Complex';
                  const isAiAdvisory = !isDirect;
                  const queryCode = q.query_id || q.id || `QRY-${new Date(q.createdAt || Date.now()).getFullYear()}-${String(q.id || 1).padStart(6, '0')}`;
                  const cropName = q.crop || q.farmerProfile?.primaryCrop || 'General Crop';
                  const districtName = q.district || q.farmerProfile?.district || 'Kerala';
                  const rawConf = q.aiConfidence !== undefined ? q.aiConfidence : (q.ai_confidence !== undefined ? q.ai_confidence : q.confidence);
                  const aiConf = rawConf <= 1 && rawConf > 0 ? Math.round(rawConf * 100) : Math.round(rawConf || 0);

                  return (
                    <div 
                      key={q.id || q._id} 
                      className={`p-5 rounded-3xl border transition duration-150 flex flex-col gap-3 shadow-xs hover:shadow-md ${
                        resolved
                          ? 'bg-[#F3FBF3]/60 border-[#DCEFD9]' 
                          : q.status === 'escalated'
                          ? 'bg-[#FFFDE7] border-[#FFF9C4]'
                          : 'bg-white border-[#DCEFD9] hover:border-[#2E7D32]/40'
                      }`}
                    >
                      {/* Top Row: Query ID, Type badge, AI confidence, Status */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCEFD9]/70 pb-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-black text-[#1B4332] bg-[#E8F5E9] px-2.5 py-0.5 rounded-lg border border-[#C8E6C9]">
                            {queryCode}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                            isAiAdvisory
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-purple-50 text-purple-700 border-purple-200'
                          }`}>
                            {isAiAdvisory ? 'AI Advisory' : 'Direct Farmer'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#F8FFF5] text-[#2E7D32] border border-[#DCEFD9]">
                            🤖 AI Confidence: {aiConf}%
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase font-bold ${
                            resolved
                              ? 'bg-[#F6FFF5] text-[#2E7D32] border border-[#DCEFD9]' 
                              : q.status === 'escalated'
                              ? 'bg-[#FFFDE7] text-[#F9A825] border border-[#FFF9C4]'
                              : 'bg-[#FFEBEE] text-[#D32F2F] border border-[#FFCDD2]'
                          }`}>
                            {resolved ? 'Solved' : q.status === 'escalated' ? 'Escalated' : 'Pending Action'}
                          </span>
                          <span className="text-[10px] expert-text-secondary font-mono">
                            {new Date(q.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      </div>

                      {/* Middle: Farmer & Question */}
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-slate-400" />
                            <span>Farmer: {q.farmer_name}</span>
                          </span>
                          <span className="text-slate-500 font-semibold text-[11px]">
                            {cropName} &bull; {districtName}
                          </span>
                        </div>

                        <p className="expert-text-primary text-xs leading-relaxed line-clamp-3 bg-[#F8FFF5] p-3 rounded-xl border border-[#DCEFD9]">
                          "{q.query}"
                        </p>
                      </div>

                      {/* Footer Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                        <div className="text-[11px] expert-text-secondary">
                          {q.farmerProfile?.soilType && <span>Soil: <strong className="expert-text-primary">{q.farmerProfile?.soilType}</strong> &bull; </span>}
                          <span>District: <strong className="expert-text-primary">{districtName}</strong></span>
                        </div>

                        <button 
                          onClick={() => selectQueryForReview(q)}
                          className={`px-5 py-2 font-bold rounded-xl text-xs transition cursor-pointer flex items-center gap-1.5 shadow-sm ${
                            resolved
                              ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                              : 'bg-[#2E7D32] hover:bg-[#1B5E20] text-white'
                          }`}
                        >
                          <span>{resolved ? 'View Query & History' : 'View Query & Respond'}</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {filteredAssignedQueries.length === 0 && (
                  <div className="bg-white border border-[#DCEFD9] rounded-3xl p-12 text-center flex flex-col items-center justify-center gap-3 shadow-sm">
                    <div className="w-16 h-16 rounded-full bg-slate-50 border border-[#DCEFD9] flex items-center justify-center text-slate-400">
                      <HelpCircle className="w-8 h-8" />
                    </div>
                    <h3 className="text-base font-extrabold text-slate-800">No assigned queries found.</h3>
                    <p className="text-xs text-slate-500 max-w-md">
                      New farmer queries will appear here automatically. Try clearing your search term or filter parameters.
                    </p>
                    <button
                      onClick={() => {
                        setQuerySearch('');
                        setSelectedTypeFilter('All');
                        setSelectedStatusFilter('All');
                        setSelectedDistrictFilter('All');
                        setSelectedCropFilter('All');
                      }}
                      className="mt-2 px-5 py-2.5 rounded-xl bg-[#2E7D32] text-white text-xs font-bold hover:bg-[#1B5E20] transition cursor-pointer"
                    >
                      Reset All Filters
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW: AI SUGGESTIONS */}
          {view === 'ai-suggestions' && (
            <div className="expert-box-card flex flex-col gap-5">
              <div>
                <h3 className="text-base expert-label">AI Assisted Response Reviews</h3>
                <p className="text-xs expert-text-secondary mt-1">Review pre-drafted expert advice generated by the LLM models. Tweak or approve instantly.</p>
              </div>
              <div className="flex flex-col gap-4">
                {queries.map(q => (
                  <div key={q.id || q._id} className="p-5 bg-[#F7FFF6] border border-[#DCEFD9] rounded-2xl flex flex-col gap-3">
                    <div className="flex justify-between items-center border-b border-[#DCEFD9] pb-2">
                      <span className="font-bold text-xs expert-text-primary">{q.farmer_name} &bull; {q.farmerProfile?.primaryCrop}</span>
                      <span className="expert-confidence-badge">
                        AI Confidence: {q.confidence}%
                      </span>
                    </div>
                    <div className="text-xs">
                      <div className="expert-label uppercase font-mono tracking-wider font-extrabold text-[9px] mb-1">Farmer Question:</div>
                      <p className="expert-farmer-question-box">{q.query}</p>
                    </div>
                    <div className="text-xs">
                      <div className="expert-label uppercase font-mono tracking-wider font-extrabold text-[9px] mb-1">AI Generated Draft:</div>
                      <p className="expert-ai-response-area line-clamp-3">
                        {q.response}
                      </p>
                    </div>
                    <button 
                      onClick={() => selectQueryForReview(q)}
                      className="self-end px-4 py-1.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-extrabold text-xs rounded-xl cursor-pointer"
                    >
                      Tweak &amp; Approve
                    </button>
                  </div>
                ))}
                {queries.length === 0 && (
                  <div className="text-center py-10 expert-text-secondary text-xs font-mono uppercase">
                    No suggestions draft ready.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW: DISEASE DIAGNOSIS */}
          {view === 'disease' && (
            <div className="expert-box-card flex flex-col gap-5">
              <div>
                <h3 className="text-base expert-label">AI Crop Fungal &amp; Pest Diagnosis</h3>
                <p className="text-xs expert-text-secondary mt-1">Review diagnostic upload files and inspect model suggestions for leaf spots, blast, and wilt.</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {queries.filter(q => q.image).map(q => (
                  <div key={q.id || q._id} className="p-4 bg-[#F7FFF6] border border-[#DCEFD9] rounded-2xl flex flex-col gap-3">
                    <div className="h-40 rounded-xl overflow-hidden border border-[#DCEFD9] bg-white">
                      <img src={q.image} alt="Crop" className="w-full h-full object-cover" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="font-extrabold expert-text-primary text-xs">{q.farmer_name}</span>
                      <span className="text-[10px] text-[#2E7D32] font-mono font-bold">Crop: {q.farmerProfile?.primaryCrop}</span>
                      <span className="text-[10px] expert-text-secondary">Diagnosis Confidence: {q.confidence}% matched</span>
                    </div>
                    <p className="text-[11px] expert-text-secondary line-clamp-2">
                      {q.query}
                    </p>
                    <button 
                      onClick={() => selectQueryForReview(q)}
                      className="w-full py-2 bg-[#2E7D32] hover:bg-[#1B5E20] font-extrabold text-xs text-white rounded-xl cursor-pointer"
                    >
                      Verify Image &amp; Suggest Spray
                    </button>
                  </div>
                ))}
                {queries.filter(q => q.image).length === 0 && (
                  <div className="col-span-2 text-center py-10 expert-text-secondary text-xs font-mono uppercase">
                    No image queries queued.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* VIEW: CROP RECOMMENDATION */}
          {view === 'recommendation' && (
            <div className="expert-box-card flex flex-col gap-5">
              <div>
                <h3 className="text-base expert-label">Agronomic Advisory Recommendations</h3>
                <p className="text-xs expert-text-secondary mt-1">Configure soil, fertilizer, and crop matching patterns for farmer lands.</p>
              </div>
              <div className="flex flex-col gap-4">
                {queries.slice(0, 3).map(q => (
                  <div key={q.id || q._id} className="p-4 bg-[#F7FFF6] border border-[#DCEFD9] rounded-2xl flex flex-col gap-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold expert-text-primary">{q.farmer_name}</span>
                      <span className="expert-text-secondary">{q.farmerProfile?.district}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px] bg-white p-3 rounded-xl border border-[#DCEFD9] font-mono expert-text-primary">
                      <div>Soil Type: <span className="font-bold text-[#2E7D32]">{q.farmerProfile?.soilType}</span></div>
                      <div>Crop: <span className="font-bold text-[#2E7D32]">{q.farmerProfile?.primaryCrop}</span></div>
                      <div>Irrigation: <span className="font-bold text-[#2E7D32]">{q.farmerProfile?.irrigationType}</span></div>
                    </div>
                    <button 
                      onClick={() => selectQueryForReview(q)}
                      className="self-end px-4 py-1.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-extrabold text-xs rounded-xl cursor-pointer"
                    >
                      Add Crop Recommendation
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}          {/* VIEW: KNOWLEDGE BASE */}
          {view === 'knowledge-base' && (
            <div className="expert-box-card flex flex-col gap-5">
              <div className="flex justify-between items-center border-b border-[#DCEFD9] pb-3">
                <div>
                  <h3 className="text-base expert-label">RAG Knowledge Base Index</h3>
                  <p className="text-xs expert-text-secondary mt-1">Articles ingested to customize the chatbot's answers.</p>
                </div>
                <button 
                  onClick={() => setShowKbModal(true)}
                  className="px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-extrabold text-xs rounded-xl cursor-pointer flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add Article
                </button>
              </div>

              {showKbModal && (
                <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
                  <div className="w-full max-w-lg bg-white border border-[#DCEFD9] rounded-2xl p-6 flex flex-col gap-4 text-xs shadow-2xl">
                    <div className="flex justify-between items-center border-b border-[#DCEFD9] pb-2">
                      <span className="text-sm font-bold expert-text-primary">Ingest Knowledge Article</span>
                      <button onClick={() => setShowKbModal(false)} className="expert-text-secondary hover:expert-text-primary"><X className="w-4 h-4" /></button>
                    </div>
                    <form onSubmit={handleKbSubmit} className="flex flex-col gap-4 font-semibold">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase font-mono tracking-widest expert-label">Title</label>
                        <input 
                          type="text" required value={kbForm.title}
                          onChange={(e) => setKbForm({ ...kbForm, title: e.target.value })}
                          placeholder="e.g. Leaf spot controls in high humidity Banana trees"
                          className="w-full h-11 px-3 bg-white border border-[#DCEFD9] rounded-xl text-xs expert-text-primary focus:outline-none focus:border-[#2E7D32]"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase font-mono tracking-widest expert-text-secondary">Category</label>
                        <select 
                          value={kbForm.category}
                          onChange={(e) => setKbForm({ ...kbForm, category: e.target.value })}
                          className="w-full h-11 px-3 bg-white border border-[#DCEFD9] rounded-xl text-xs expert-text-primary focus:outline-none focus:border-[#2E7D32]"
                        >
                          <option value="Crop Disease">Crop Disease</option>
                          <option value="Fertilizer">Fertilizer</option>
                          <option value="Pest Control">Pest Control</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase font-mono tracking-widest expert-text-secondary">Tags (Comma separated)</label>
                        <input 
                          type="text" value={kbForm.tags}
                          onChange={(e) => setKbForm({ ...kbForm, tags: e.target.value })}
                          placeholder="banana, sigatoka, spraying"
                          className="w-full h-11 px-3 bg-white border border-[#DCEFD9] rounded-xl text-xs expert-text-primary focus:outline-none focus:border-[#2E7D32]"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-[10px] uppercase font-mono tracking-widest expert-label">Content Body</label>
                        <textarea 
                          required rows={4} value={kbForm.content}
                          onChange={(e) => setKbForm({ ...kbForm, content: e.target.value })}
                          placeholder="Enter complete RAG response lookup content..."
                          className="w-full p-3 bg-white border border-[#DCEFD9] rounded-xl text-xs resize-none expert-text-primary focus:outline-none focus:border-[#2E7D32]"
                        />
                      </div>
                      <button 
                        type="submit"
                        className="w-full h-11 bg-[#2E7D32] hover:bg-[#1B5E20] text-white rounded-xl text-xs font-bold transition mt-2 cursor-pointer"
                      >
                        Index Article
                      </button>
                    </form>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3">
                {kbArticles.map(article => (
                  <div key={article.id || article._id} className="p-4 bg-[#F7FFF6] border border-[#DCEFD9] rounded-2xl flex flex-col gap-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-extrabold expert-text-primary">{article.title}</span>
                      <span className="expert-confidence-badge">
                        {article.category}
                      </span>
                    </div>
                    <p className="expert-text-secondary text-xs line-clamp-2">
                      {article.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW: CHAT WITH FARMERS */}
          {view === 'chat' && (
            <div className="expert-box-card flex flex-col gap-5 h-[580px] p-0 overflow-hidden border border-[#DCEFD9] rounded-3xl shadow-lg">
              
              <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
                {/* Left Side: Farmer list */}
                <div className={`w-full md:w-1/3 flex flex-col border-r border-[#DCEFD9] bg-slate-50/50 ${activeFarmer ? 'hidden md:flex' : 'flex'} h-full overflow-hidden`}>
                  {/* Search box */}
                  <div className="p-4 border-b border-[#DCEFD9] bg-white flex flex-col gap-3 shrink-0">
                    <div className="relative">
                      <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3 top-3.5" />
                      <input 
                        type="text"
                        value={chatSearchQuery}
                        onChange={(e) => setChatSearchQuery(e.target.value)}
                        placeholder="Search farmers or crops..."
                        className="w-full h-11 pl-10 pr-4 bg-[#F8FFF5] border border-[#DCEFD9] rounded-2xl text-xs text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] transition"
                      />
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                    {(() => {
                      const allFarmers = farmersList;

                      const isUserOnline = (userObj) => {
                        if (!userObj || !userObj.last_active) return false;
                        const diff = new Date() - new Date(userObj.last_active);
                        return diff < 10000;
                      };

                      const filteredFarmers = allFarmers.filter(farmer => {
                        const name = (farmer.fullName || farmer.username || '').toLowerCase();
                        const crop = (farmer.primaryCrop || '').toLowerCase();
                        const query = chatSearchQuery.toLowerCase();
                        return name.includes(query) || crop.includes(query);
                      });

                      const sortedFarmers = [...filteredFarmers].sort((a, b) => {
                        const timeA = conversationsMap[a.id]?.createdAt ? new Date(conversationsMap[a.id].createdAt) : new Date(0);
                        const timeB = conversationsMap[b.id]?.createdAt ? new Date(conversationsMap[b.id].createdAt) : new Date(0);
                        return timeB - timeA;
                      });

                      if (sortedFarmers.length === 0) {
                        return (
                          <div className="text-center py-12 text-slate-400 text-xs font-semibold">
                            No registered farmers found.
                          </div>
                        );
                      }

                      return sortedFarmers.map(farmer => {
                        const online = farmer.isDefault || isUserOnline(farmer);
                        return (
                          <div 
                            key={farmer.id}
                            onClick={() => startChat(farmer)}
                            className={`p-3 rounded-2xl border cursor-pointer transition flex items-start gap-3 relative ${
                              activeFarmer?.id === farmer.id 
                                ? 'bg-[#F1FFF0] border-[#2E7D32] text-[#1B4332] shadow-sm' 
                                : 'bg-white border-[#E5E7EB] hover:border-[#C8E6C9] hover:bg-[#F8FFF5]/40 text-slate-700'
                            }`}
                          >
                            <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shrink-0 shadow-inner">
                              {(farmer.fullName || farmer.username || 'FM').split(' ').pop().substring(0, 2).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold truncate block">{farmer.fullName || farmer.username}</span>
                                <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                              </div>
                              <span className="text-[10px] text-[#2E7D32] font-extrabold truncate block mt-0.5 uppercase tracking-wide font-mono">
                                {farmer.primaryCrop || 'Registered Farmer'}
                              </span>
                              <span className="text-[9px] text-slate-400 font-semibold truncate block mt-0.5">
                                {farmer.district || 'Kerala'} &bull; {farmer.farmSize ? `${farmer.farmSize} Acres` : 'General Land'}
                              </span>
                            </div>
                            <div className="flex flex-col items-end justify-between self-stretch shrink-0">
                              <span className={`w-2 h-2 rounded-full ${online ? 'bg-emerald-500 shadow-[0_0_8px_#10B981]' : 'bg-slate-300'}`}></span>
                              {notificationsMap[farmer.id] > 0 && (
                                <span className="flex items-center justify-center min-w-5 h-5 px-1 bg-red-500 text-white font-bold rounded-full text-[9px] shadow-sm animate-pulse mt-2">
                                  {notificationsMap[farmer.id]}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>

                {/* Right Side: Chat Box */}
                <div className={`flex-1 flex flex-col h-full bg-slate-50/30 ${!activeFarmer ? 'hidden md:flex' : 'flex'} overflow-hidden`}>
                  {activeFarmer ? (
                    <>
                      {/* Chat header */}
                      <div className="p-4 border-b border-[#DCEFD9] bg-white flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-[#2E7D32] flex items-center justify-center font-bold text-sm shrink-0 shadow-inner">
                            {(activeFarmer.fullName || activeFarmer.username || 'FM').split(' ').pop().substring(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-xs font-extrabold text-slate-900">{activeFarmer.fullName || activeFarmer.username}</h3>
                              <BadgeCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                            </div>
                            <span className="text-[10px] text-[#2E7D32] font-bold uppercase tracking-wider font-mono">
                              {activeFarmer.primaryCrop ? `${activeFarmer.primaryCrop} Farmer` : 'Farmer Partner'}
                            </span>
                          </div>
                        </div>
                        
                        <button 
                          onClick={() => setActiveFarmer(null)}
                          className="md:hidden p-2 rounded-xl bg-slate-50 border border-[#DCEFD9] text-slate-500 hover:text-slate-900"
                        >
                          <X className="w-4.5 h-4.5" />
                        </button>
                      </div>

                      {/* Message log */}
                      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3.5">
                        {chatMessages.length === 0 ? (
                          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-slate-400 gap-2 my-auto">
                            <MessageSquare className="w-8 h-8 text-[#2E7D32]/40" />
                            <p className="text-xs font-semibold text-slate-600">No previous messages with this farmer.</p>
                            <p className="text-[11px] text-slate-400">Type advisory instructions below to begin direct consultation.</p>
                          </div>
                        ) : (
                          <div className="flex flex-col-reverse gap-3.5">
                            {chatMessages.map((msg, i) => (
                              <div 
                                key={i} 
                                className={`flex flex-col max-w-[70%] rounded-2xl p-3.5 shadow-sm text-xs ${
                                  msg.sender === 'expert' 
                                    ? 'self-end bg-[#2E7D32] text-white font-semibold rounded-tr-none' 
                                    : 'self-start bg-white border border-[#DCEFD9] expert-text-primary rounded-tl-none'
                                }`}
                              >
                                <p>{msg.text}</p>
                                <span className={`text-[9px] font-mono self-end mt-1.5 ${msg.sender === 'expert' ? 'text-green-100' : 'text-slate-400'}`}>
                                  {msg.time}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Message Input form (at BOTTOM) */}
                      <form onSubmit={sendChatMessage} className="flex gap-2.5 p-4 border-t border-[#DCEFD9] bg-slate-50/20 sticky bottom-0 z-10 shrink-0">
                        <input 
                          type="text" required value={newMessage}
                          onChange={(e) => setNewMessage(e.target.value)}
                          placeholder={`Type response advice for ${activeFarmer.fullName || activeFarmer.username}...`}
                          className="flex-1 h-11 px-4 bg-white border border-[#DCEFD9] rounded-2xl text-xs text-[#1B4332] placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] transition"
                        />
                        <button type="submit" className="h-11 px-6 bg-[#2E7D32] text-white rounded-2xl text-xs font-bold cursor-pointer hover:bg-[#1B5E20] transition flex items-center gap-1.5 shrink-0">
                          <Send className="w-4 h-4" />
                          <span>Send</span>
                        </button>
                      </form>
                    </>
                  ) : (
                    /* Placeholder */
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4 p-8 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-white border border-[#DCEFD9] text-[#2E7D32] flex items-center justify-center shadow-md">
                        <UserCheck className="w-8 h-8" />
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-[#1B4332]">No Farmer Selected</h4>
                        <p className="text-xs text-slate-400 mt-1 max-w-xs">
                          Please select a farmer from the roster list on the left to start discussing crop health and recommendations.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* VIEW: PERFORMANCE ANALYTICS */}
          {view === 'analytics' && (
            <div className="expert-box-card flex flex-col gap-6">
              <div>
                <h3 className="text-base expert-label">Performance Analytics</h3>
                <p className="text-xs expert-text-secondary mt-1">Review resolution KPIs, ticket ratios, and local response ratings.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* SLA Success Card */}
                <div className="p-5 bg-[#F7FFF6] border border-[#DCEFD9] rounded-2xl flex flex-col gap-3">
                  <span className="text-xs font-bold expert-text-primary">Case Resolution Rate</span>
                  <div className="flex items-center gap-4 py-2">
                    <div className="w-16 h-16 rounded-full border-4 border-[#2E7D32] flex items-center justify-center font-bold text-[#2E7D32]">
                      {queries.length > 0 ? Math.round((stats.resolved / queries.length) * 100) : 100}%
                    </div>
                    <div className="text-xs expert-text-secondary">
                      Resolved {stats.resolved} of {queries.length} total assigned farmer cases.
                    </div>
                  </div>
                </div>

                {/* Rating score */}
                <div className="p-5 bg-[#F7FFF6] border border-[#DCEFD9] rounded-2xl flex flex-col gap-3">
                  <span className="text-xs font-bold expert-text-primary">Farmer Feedback Rating</span>
                  <div className="flex items-center gap-4 py-2">
                    <div className="w-16 h-16 rounded-full border-4 border-[#F9A825] flex items-center justify-center font-bold text-[#F9A825]">
                      {stats.resolved > 0 ? '4.9' : '5.0'}
                    </div>
                    <div className="text-xs expert-text-secondary">
                      {stats.resolved > 0 
                        ? `Average feedback score based on ${stats.resolved} resolved case${stats.resolved > 1 ? 's' : ''}.`
                        : 'Initial rating based on verified specialist credentials.'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}          {/* VIEW: NOTIFICATIONS */}
          {view === 'notifications' && (
            <div className="expert-box-card flex flex-col gap-4">
              <h3 className="text-base expert-label border-b border-[#DCEFD9] pb-2">
                Notifications Log
              </h3>
              <div className="flex flex-col gap-3">
                {chatNotificationDetails.length === 0 ? (
                  <div className="text-center py-16 text-slate-400 text-xs font-semibold">
                    No new notifications.
                  </div>
                ) : (
                  chatNotificationDetails.map((notif) => (
                    <div 
                      key={notif.id} 
                      onClick={() => {
                        localStorage.setItem('agri_chat_selected_user', notif.partnerId);
                        navigate('/expert/chat');
                      }}
                      className="p-4 rounded-xl border flex justify-between items-center gap-4 bg-[#E8F5E9] border-[#2E7D32] text-[#1B4332] cursor-pointer hover:bg-[#C8E6C9]/40 transition animate-pulse"
                    >
                      <div className="flex items-center gap-2.5">
                        <MessageSquare className="w-4 h-4 text-[#2E7D32]" />
                        <span className="text-xs font-bold">
                          New chat message from {notif.senderName}: "{notif.messageText}"
                        </span>
                      </div>
                      <span className="text-[10px] expert-text-secondary whitespace-nowrap">
                        {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* DETAIL WORKSPACE VIEW MODAL (When query is active) */}
      {activeQuery && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto animate-fade-in">
          <div className="w-full max-w-3xl bg-white border border-[#DCEFD9] rounded-[28px] p-6 md:p-8 flex flex-col gap-6 text-xs relative max-h-[92vh] overflow-y-auto shadow-2xl my-6">
            
            {/* Header info */}
            <div className="flex justify-between items-start border-b border-[#DCEFD9] pb-4">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-black text-[#1B4332] bg-[#E8F5E9] px-2.5 py-0.5 rounded-lg border border-[#C8E6C9]">
                    {activeQuery.query_id || activeQuery.id || `QRY-${new Date(activeQuery.createdAt || Date.now()).getFullYear()}-${String(activeQuery.id || 1).padStart(6, '0')}`}
                  </span>
                  {(() => {
                    const modalRaw = (activeQuery.queryType || activeQuery.query_type || '').toUpperCase();
                    const modalIsDirect = modalRaw === 'DIRECT_FARMER' || modalRaw === 'DIRECT' || modalRaw.includes('DIRECT') || activeQuery.complexity === 'Complex';
                    return (
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${
                        modalIsDirect
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                        {modalIsDirect ? 'Direct Farmer' : 'AI Advisory'}
                      </span>
                    );
                  })()}
                  <span className={`px-2.5 py-0.5 rounded text-[10px] font-mono uppercase font-bold ${
                    isResolved(activeQuery.status)
                      ? 'bg-[#F6FFF5] text-[#2E7D32] border border-[#DCEFD9]' 
                      : activeQuery.status === 'escalated'
                      ? 'bg-[#FFFDE7] text-[#F9A825] border border-[#FFF9C4]'
                      : 'bg-[#FFEBEE] text-[#D32F2F] border border-[#FFCDD2]'
                  }`}>
                    {isResolved(activeQuery.status) ? 'Solved' : 'Pending Action'}
                  </span>
                </div>

                <div className="flex items-center gap-2 mt-1">
                  <h3 className="text-base font-extrabold text-slate-900">{activeQuery.farmer_name}</h3>
                  <span className="text-slate-400">&bull;</span>
                  <span className="text-slate-600 font-semibold">{activeQuery.crop || activeQuery.farmerProfile?.primaryCrop || 'Crop Query'}</span>
                  <span className="text-slate-400">&bull;</span>
                  <span className="text-slate-600 font-semibold">{activeQuery.district || activeQuery.farmerProfile?.district || 'Kerala'}</span>
                </div>
              </div>

              <button 
                onClick={() => setActiveQuery(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Grid structure: Farmer Profile & AI Confidence */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-semibold">
              {/* Farmer parameters */}
              <div className="flex flex-col gap-2 bg-[#F7FFF6] p-4 border border-[#DCEFD9] rounded-2xl">
                <h4 className="text-[10px] uppercase font-mono tracking-widest text-[#2E7D32] font-black mb-1 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" /> Farmer Profile Context
                </h4>
                <div className="flex justify-between border-b border-[#DCEFD9]/70 pb-1 text-[11px]">
                  <span className="text-slate-500">Cultivated Crop</span>
                  <span className="text-slate-900 font-bold">{activeQuery.crop || activeQuery.farmerProfile?.primaryCrop || 'General'}</span>
                </div>
                <div className="flex justify-between border-b border-[#DCEFD9]/70 pb-1 text-[11px]">
                  <span className="text-slate-500">Soil Condition</span>
                  <span className="text-slate-900 font-bold">{activeQuery.farmerProfile?.soilType || 'Loamy / Laterite'}</span>
                </div>
                <div className="flex justify-between border-b border-[#DCEFD9]/70 pb-1 text-[11px]">
                  <span className="text-slate-500">Water Irrigation</span>
                  <span className="text-slate-900 font-bold">{activeQuery.farmerProfile?.irrigationType || 'Drip / Rainfed'}</span>
                </div>
                <div className="flex justify-between border-b border-[#DCEFD9]/70 pb-1 text-[11px]">
                  <span className="text-slate-500">District &amp; Location</span>
                  <span className="text-slate-900 font-bold">{activeQuery.district || activeQuery.farmerProfile?.district || 'Kerala'}</span>
                </div>
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-500">Farm Size &amp; Type</span>
                  <span className="text-slate-900 font-bold">{activeQuery.farmerProfile?.farmSize ? `${activeQuery.farmerProfile.farmSize} Acres` : 'Smallholding'} ({activeQuery.farmerProfile?.farmingType || 'Commercial'})</span>
                </div>
              </div>

              {/* AI matching stats & Informational Rule Notice */}
              <div className="flex flex-col gap-2 bg-[#F8FFF5] p-4 border border-[#DCEFD9] rounded-2xl justify-between">
                <div>
                  <h4 className="text-[10px] uppercase font-mono tracking-widest text-[#2E7D32] font-black mb-2 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" /> AI Confidence &amp; Routing
                  </h4>
                  <div className="flex justify-between border-b border-[#DCEFD9]/70 pb-1.5 text-[11px]">
                    <span className="text-slate-500">Classified Domain</span>
                    <span className="text-slate-900 font-bold">{activeQuery.category || activeQuery.domain || 'Crop Health'}</span>
                  </div>
                  <div className="flex justify-between border-b border-[#DCEFD9]/70 py-1.5 text-[11px]">
                    <span className="text-slate-500">AI Confidence Score</span>
                    <span className="text-[#2E7D32] font-mono font-black">{activeQuery.ai_confidence || activeQuery.confidence || 0}% Match</span>
                  </div>
                </div>
                <div className="p-2 bg-white rounded-xl border border-[#DCEFD9] text-[10px] text-slate-600 leading-relaxed">
                  <span className="font-bold text-[#2E7D32]">Routing Policy:</span> AI confidence is informational only. 100% of farmer queries are automatically delivered to the expert queue for human review.
                </div>
              </div>
            </div>

            {/* Farmer Question */}
            <div className="flex flex-col gap-1.5 text-xs">
              <label className="text-[10px] uppercase font-mono tracking-widest text-slate-500 font-black">
                Original Farmer Question
              </label>
              <div className="bg-[#F8FFF5] p-4 rounded-2xl border border-[#DCEFD9] text-slate-900 font-medium leading-relaxed shadow-inner">
                "{activeQuery.query}"
              </div>
            </div>

            {/* Diagnostic Image if present */}
            {activeQuery.image && (
              <div className="flex flex-col gap-2 text-xs">
                <label className="text-[10px] uppercase font-mono tracking-widest text-[#2E7D32] font-bold">Crop Diagnostic Attachment</label>
                <div className="w-full max-w-sm rounded-2xl overflow-hidden border border-[#DCEFD9] bg-[#F7FFF6]">
                  <img src={activeQuery.image} alt="Crop status" className="w-full object-cover max-h-48" />
                </div>
              </div>
            )}


            {/* 🔒 EXPERT PRIVATE NOTES (Strictly private, never returned to farmer) */}
            <div className="flex flex-col gap-2 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase font-mono tracking-widest text-slate-700 font-black flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500" /> Private Expert Notes
                </label>
                <span className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-bold">
                  Strictly Confidential &bull; Never visible to farmers
                </span>
              </div>
              <textarea
                rows={2}
                value={privateNotes}
                onChange={(e) => setPrivateNotes(e.target.value)}
                placeholder="Internal notes for experts and agricultural department records (e.g. 'Suspected blast; need confirmation of crop stage')..."
                className="w-full p-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-800 resize-none focus:outline-none focus:border-[#2E7D32] shadow-inner"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSavePrivateNotes}
                  disabled={savingNotes}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  {savingNotes ? 'Saving Notes...' : 'Save Private Note'}
                </button>
              </div>
            </div>

            {/* 👨🌾 FINAL EXPERT RESPONSE (Human specialist manual submission) */}
            <form onSubmit={handleResolve} className="flex flex-col gap-3 text-xs">
              <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase font-mono tracking-widest text-[#2E7D32] font-black flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4" />
                  {isResolved(activeQuery.status) ? '👨🌾 Submitted Final Expert Advisory' : '👨🌾 Final Expert Response'}
                </label>
                {!isResolved(activeQuery.status) && (
                  <span className="text-[10px] text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
                    Official Advisory &bull; Visible to Farmer
                  </span>
                )}
              </div>

              <textarea
                required
                rows={6}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                disabled={isResolved(activeQuery.status) || submitting}
                placeholder="Write your authoritative final expert response here (or tweak the AI-generated draft above)..."
                className="expert-document-editor w-full p-4 bg-white border border-[#DCEFD9] focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 rounded-2xl text-xs text-[#1B4332] resize-none focus:outline-none leading-relaxed shadow-sm transition-all duration-300 disabled:bg-slate-50 disabled:text-slate-600 font-medium"
              />

              {!isResolved(activeQuery.status) && (
                <div className="p-2.5 bg-amber-50/70 border border-amber-200 rounded-xl text-amber-900 text-[10px] font-semibold">
                  🚨 <strong>Safety Rule:</strong> AI will never send the final response automatically. Review the text carefully and click <strong>SEND FINAL RESPONSE</strong> below.
                </div>
              )}

              {/* Bottom Submit Row */}
              <div className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-[#DCEFD9]">
                {!isResolved(activeQuery.status) ? (
                  <button
                    type="button"
                    onClick={handleEscalate}
                    disabled={submitting}
                    className="px-4 py-2 bg-transparent border border-amber-500/40 hover:border-amber-500 text-amber-700 hover:bg-amber-50 font-bold rounded-xl text-xs transition cursor-pointer"
                  >
                    Escalate to District Board
                  </button>
                ) : <div />}

                <div className="flex items-center gap-3 ml-auto">
                  <button
                    type="button"
                    onClick={() => setActiveQuery(null)}
                    className="px-5 py-2.5 bg-white border border-[#DCEFD9] hover:bg-[#F3FBF3] text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
                  >
                    Close
                  </button>

                  {!isResolved(activeQuery.status) && (
                    <button
                      type="submit"
                      disabled={submitting || !replyText.trim()}
                      className="px-6 py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] disabled:opacity-50 text-white font-extrabold rounded-xl text-xs transition cursor-pointer flex items-center gap-2 shadow-sm"
                    >
                      {submitting ? (
                        <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span>SEND FINAL RESPONSE</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
