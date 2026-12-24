import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { 
  History as HistoryIcon, User, MessageSquare, CheckCircle2, Clock, 
  Star, AlertCircle, Search, Bot, UserCheck, ChevronRight, Sprout, 
  Trash2, ShieldCheck, Sparkles, Filter, Calendar, Tag, ArrowRight
} from 'lucide-react';

export default function History() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);

  // Tab State: 'ai_responses' | 'expert_solved'
  const [activeTab, setActiveTab] = useState('ai_responses');

  // Search State with instant filtering
  const [searchTerm, setSearchTerm] = useState('');

  // Inline feedback state
  const [activeFeedbackId, setActiveFeedbackId] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const fetchHistory = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const response = await api.getHistory(token);
      if (response && response.success) {
        setQueries(response.data || []);
      }
    } catch (error) {
      console.error('Error fetching advisory history:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchHistory();
    }
  }, [token]);

  const submitFeedback = async (id) => {
    try {
      const res = await api.submitFeedback(id, { rating, comment }, token);
      if (res && res.success) {
        fetchHistory();
        setActiveFeedbackId(null);
        setComment('');
        setRating(5);
      }
    } catch (error) {
      console.error('Error submitting history feedback:', error);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to remove this query from your advisory history?')) {
      return;
    }

    try {
      const res = await api.deleteQuery(id, token);
      if (res && res.success) {
        setQueries(prev => prev.filter(q => (q.id || q._id || q.query_id) !== id));
      } else {
        alert(res?.message || 'Failed to delete record.');
      }
    } catch (err) {
      console.error('Error deleting query:', err);
      alert('Network error. Failed to delete history record.');
    }
  };

  // Check if expert has answered
  const isExpertSolved = (q) => {
    const s = (q.status || '').toUpperCase();
    return Boolean(
      q.expert_response || 
      q.expertResponse || 
      ['EXPERT_SOLVED', 'EXPERT_ANSWERED', 'RESOLVED', 'RESOLVED_EXPERT'].includes(s)
    );
  };

  // Search Filtering across Question, AI Response, Expert Response, Crop, Category, Query ID, Expert, District, Status, Date
  const filteredQueries = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return queries;

    return queries.filter(q => {
      const queryId = (q.query_id || q.id || '').toLowerCase();
      const question = (q.query || q.query_text || '').toLowerCase();
      const aiResp = (q.ai_response || q.aiResponse || q.response || '').toLowerCase();
      const expResp = (q.expert_response || q.expertResponse || '').toLowerCase();
      const crop = (q.crop || '').toLowerCase();
      const domain = (q.domain || q.category || '').toLowerCase();
      const district = (q.district || '').toLowerCase();
      const expertName = (q.expert_name || '').toLowerCase();
      const status = (q.status || '').toLowerCase();
      const date = q.createdAt ? new Date(q.createdAt).toLocaleDateString().toLowerCase() : '';

      return (
        queryId.includes(term) ||
        question.includes(term) ||
        aiResp.includes(term) ||
        expResp.includes(term) ||
        crop.includes(term) ||
        domain.includes(term) ||
        district.includes(term) ||
        expertName.includes(term) ||
        status.includes(term) ||
        date.includes(term)
      );
    });
  }, [queries, searchTerm]);

  // Split into Tab 1 (All AI Responses) and Tab 2 (Expert Solved)
  const aiQueries = useMemo(() => {
    // Tab 1 displays all queries with AI responses
    return filteredQueries;
  }, [filteredQueries]);

  const expertSolvedQueries = useMemo(() => {
    // Tab 2 displays queries where human expert submitted resolution
    return filteredQueries.filter(q => isExpertSolved(q));
  }, [filteredQueries]);

  const activeList = activeTab === 'expert_solved' ? expertSolvedQueries : aiQueries;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Recent';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    } catch (e) {
      return dateStr;
    }
  };

  const formatAiResponse = (content, fallbackText) => {
    const raw = content || fallbackText;
    if (!raw) return 'AI generated agronomic advice.';

    if (typeof raw === 'string' && raw.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed.answer && typeof parsed.answer === 'string') {
          return <div className="whitespace-pre-line">{parsed.answer}</div>;
        }
        if (parsed.solution && typeof parsed.solution === 'string') {
          return (
            <div className="flex flex-col gap-2">
              {parsed.problem && (
                <div>
                  <span className="font-bold text-[#1B5E20]">Diagnosis: </span>
                  <span className="text-slate-800 font-semibold">{parsed.problem}</span>
                </div>
              )}
              {parsed.reason && (
                <div>
                  <span className="font-bold text-[#1B5E20]">Symptoms & Causes: </span>
                  <span className="text-slate-700">{parsed.reason}</span>
                </div>
              )}
              <div>
                <span className="font-bold text-[#1B5E20]">Recommended Treatment: </span>
                <span className="text-slate-800 whitespace-pre-line">{parsed.solution}</span>
              </div>
              {Array.isArray(parsed.steps) && parsed.steps.length > 0 && (
                <div className="mt-1">
                  <span className="font-bold text-[#1B5E20]">Action Steps:</span>
                  <ul className="list-disc list-inside mt-0.5 space-y-0.5 text-slate-700">
                    {parsed.steps.map((st, i) => (
                      <li key={i}>{st}</li>
                    ))}
                  </ul>
                </div>
              )}
              {parsed.prevention && (
                <div className="mt-1">
                  <span className="font-bold text-[#1B5E20]">Prevention: </span>
                  <span className="text-slate-700 whitespace-pre-line">{parsed.prevention}</span>
                </div>
              )}
            </div>
          );
        }
      } catch (e) {
        // Fall back
      }
    }

    if (fallbackText && typeof fallbackText === 'string' && !fallbackText.trim().startsWith('{')) {
      return <div className="whitespace-pre-line">{fallbackText}</div>;
    }

    return <div className="whitespace-pre-line">{raw}</div>;
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full text-slate-900 pb-16 animate-in fade-in duration-300">
      
      {/* Page Title & Context */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center font-bold shadow-sm">
              <HistoryIcon className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
                Advisory History
              </h1>
              <p className="text-xs md:text-sm text-slate-500 font-medium">
                Review your dual agricultural advisories (Instant AI Advice + Expert Solutions)
              </p>
            </div>
          </div>
        </div>

        {/* Query Summary Counters */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-600 shadow-xs flex items-center gap-2">
            <Bot className="w-4 h-4 text-emerald-600" />
            <span>AI Responses: <strong className="text-slate-900 font-bold">{queries.length}</strong></span>
          </div>
          <div className="px-3.5 py-1.5 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] text-xs font-semibold text-[#2E7D32] shadow-xs flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#2E7D32]" />
            <span>Expert Solved: <strong className="text-[#1B5E20] font-bold">{queries.filter(isExpertSolved).length}</strong></span>
          </div>
        </div>
      </div>

      {/* Prominent Top Search Bar (Section 12, 14, 53) */}
      <div className="relative w-full">
        <div className="relative flex items-center">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="🔍 Search your advisory history by question, crop, AI advice, expert, district, or query ID..."
            className="w-full h-13 pl-12 pr-10 rounded-2xl bg-white border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#2E7D32] focus:ring-4 focus:ring-[#2E7D32]/10 transition shadow-sm font-medium"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3.5 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
        {searchTerm && (
          <div className="mt-2 text-xs font-semibold text-slate-500 flex items-center justify-between px-2">
            <span>Filtering across all queries &bull; {filteredQueries.length} record{filteredQueries.length === 1 ? '' : 's'} matched</span>
            <button onClick={() => setSearchTerm('')} className="text-[#2E7D32] hover:underline cursor-pointer">
              Clear filter
            </button>
          </div>
        )}
      </div>

      {/* Two Logical Sections / Tabs (Section 13) */}
      <div className="flex border-b border-slate-200/90 gap-2">
        <button
          onClick={() => setActiveTab('ai_responses')}
          className={`px-5 py-3 rounded-t-2xl font-bold text-xs md:text-sm flex items-center gap-2.5 transition cursor-pointer border-b-2 ${
            activeTab === 'ai_responses'
              ? 'border-[#2E7D32] text-[#2E7D32] bg-white font-extrabold shadow-xs'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
          }`}
        >
          <Bot className="w-4.5 h-4.5 text-emerald-600" />
          <span>🤖 AI Responses</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            activeTab === 'ai_responses' ? 'bg-[#E8F5E9] text-[#2E7D32]' : 'bg-slate-200 text-slate-600'
          }`}>
            {aiQueries.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('expert_solved')}
          className={`px-5 py-3 rounded-t-2xl font-bold text-xs md:text-sm flex items-center gap-2.5 transition cursor-pointer border-b-2 ${
            activeTab === 'expert_solved'
              ? 'border-[#2E7D32] text-[#2E7D32] bg-white font-extrabold shadow-xs'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100/60'
          }`}
        >
          <UserCheck className="w-4.5 h-4.5 text-[#2E7D32]" />
          <span>👨🌾 Expert Solved</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            activeTab === 'expert_solved' ? 'bg-[#E8F5E9] text-[#2E7D32]' : 'bg-slate-200 text-slate-600'
          }`}>
            {expertSolvedQueries.length}
          </span>
        </button>
      </div>

      {/* Advisory Query List */}
      {loading ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-3xl p-6 border border-slate-200 h-48 animate-pulse flex flex-col gap-4">
              <div className="h-5 bg-slate-100 rounded w-1/4"></div>
              <div className="h-4 bg-slate-100 rounded w-3/4"></div>
              <div className="h-16 bg-slate-50 rounded w-full"></div>
            </div>
          ))}
        </div>
      ) : activeList.length === 0 ? (
        /* Empty State (Section 54) */
        <div className="bg-white rounded-3xl p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3 border border-slate-200 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F5E9] text-[#2E7D32] flex items-center justify-center shadow-inner">
            <MessageSquare className="w-7 h-7" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-base mt-1">
            No advisory records found.
          </h3>
          <p className="text-xs text-slate-400 max-w-sm">
            {searchTerm 
              ? 'Try changing your search keywords or clear the search filter above.' 
              : activeTab === 'expert_solved'
              ? 'Queries submitted to the AI Advisory are automatically routed to our human expert queue. Once an expert provides their final assessment, it will appear here.'
              : 'You have not submitted any AI Advisory questions yet. Start by asking an agricultural question.'}
          </p>
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="mt-2 px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold rounded-xl transition cursor-pointer"
            >
              Reset Search
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {activeList.map((q) => {
            const hasExpertAnswer = isExpertSolved(q);
            const rawId = q.query_id || q.queryId || q.id || '';
            const isOfficialQryId = rawId && String(rawId).startsWith('QRY-');
            const displayQueryId = isOfficialQryId ? rawId : null;
            const aiAnswer = q.ai_response || q.aiResponse || q.response;
            const expertAnswer = q.expert_response || q.expertResponse;

            return (
              <div 
                key={q.id || q._id || rawId}
                className="bg-white rounded-3xl p-6 md:p-7 flex flex-col gap-5 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200"
              >
                {/* Query Header: Query ID, Crop, Badges, Date */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center gap-2.5">
                    {/* Unique Query ID - Only displayed if official QRY- identifier, raw internal IDs like q_17... are removed */}
                    {displayQueryId && (
                      <span className="font-mono text-xs font-black px-3 py-1 rounded-xl bg-slate-900 text-slate-100 border border-slate-800 shadow-2xs">
                        {displayQueryId}
                      </span>
                    )}

                    {/* Crop Badge */}
                    {q.crop && (
                      <span className="px-3 py-1 rounded-xl bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9] text-xs font-bold flex items-center gap-1">
                        <Sprout className="w-3.5 h-3.5" />
                        <span>{q.crop}</span>
                      </span>
                    )}

                    {/* District Badge */}
                    {q.district && (
                      <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-600 border border-slate-200 text-xs font-semibold">
                        {q.district}
                      </span>
                    )}

                    {/* AI Confidence Badge */}
                    {q.confidence !== undefined && (
                      <span className="px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-mono font-bold">
                        AI Match: {typeof q.confidence === 'number' ? (q.confidence > 1 ? q.confidence : Math.round(q.confidence * 100)) : 90}%
                      </span>
                    )}
                  </div>

                  {/* Right side: Status and Delete action */}
                  <div className="flex items-center gap-2.5">
                    {/* Status Badge (Section 15) */}
                    {hasExpertAnswer ? (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-extrabold border border-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Expert Solved</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 text-amber-900 text-xs font-bold border border-amber-300">
                        <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                        <span>Waiting for Expert</span>
                      </span>
                    )}

                    {/* Date */}
                    <span className="text-xs text-slate-400 font-medium">
                      {formatDate(q.createdAt || q.created_at)}
                    </span>

                    {/* Delete action */}
                    <button
                      onClick={() => handleDelete(q.id || q._id || rawId)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer ml-1"
                      title="Delete record from history"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Farmer Question */}
                <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 flex flex-col gap-1.5">
                  <span className="text-[10px] uppercase font-mono tracking-widest font-black text-slate-400 flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-500" /> Farmer Question
                  </span>
                  <p className="text-slate-900 text-sm font-semibold leading-relaxed">
                    {q.query || q.query_text}
                  </p>
                  {q.image && (
                    <div className="w-24 h-24 rounded-xl overflow-hidden border border-slate-200 mt-2 bg-white">
                      <img src={q.image} alt="Crop sample" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>

                {/* DUAL RESPONSES: RESPONSE 1 - AI RESPONSE (Section 8, 9, 13) */}
                <div className="p-5 rounded-2xl bg-[#F7FFF6] border border-[#C8E6C9] flex flex-col gap-2.5 relative">
                  <div className="flex items-center justify-between border-b border-[#DCEFD9] pb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-[#2E7D32] text-white flex items-center justify-center font-bold text-xs">
                        <Bot className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-black text-[#1B5E20] uppercase tracking-wider font-mono">
                        🤖 AI Response (Immediate Botanical Advice)
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[#2E7D32] px-2 py-0.5 rounded-md bg-white border border-[#DCEFD9]">
                      Available Immediately
                    </span>
                  </div>
                  <div className="text-slate-800 text-xs md:text-sm leading-relaxed font-medium">
                    {formatAiResponse(aiAnswer, q.response)}
                  </div>
                </div>

                {/* DUAL RESPONSES: RESPONSE 2 - EXPERT RESPONSE (Section 8, 9, 13) */}
                {hasExpertAnswer ? (
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-[#F0FDF4] to-[#E8F5E9] border-2 border-[#2E7D32]/30 flex flex-col gap-2.5 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between border-b border-[#C8E6C9] pb-2 gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-[#1B5E20] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                          <UserCheck className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-black text-[#1B5E20] uppercase tracking-wider font-mono">
                          👨🌾 Expert Response (Human Specialist Final Resolution)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        {q.expert_name && (
                          <span className="text-xs font-bold text-slate-700 bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                            Expert: {q.expert_name} {q.expertSpecialization ? `(${q.expertSpecialization})` : ''}
                          </span>
                        )}
                        <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-200/80 px-2 py-0.5 rounded-md border border-emerald-300">
                          Expert Solved
                        </span>
                      </div>
                    </div>
                    <div className="text-slate-900 text-xs md:text-sm leading-relaxed whitespace-pre-line font-medium pt-1">
                      {expertAnswer}
                    </div>
                    {q.expert_responded_at && (
                      <span className="text-[10px] text-slate-400 font-mono self-end pt-1">
                        Answered: {formatDate(q.expert_responded_at)}
                      </span>
                    )}
                  </div>
                ) : (
                  /* Waiting for Expert Banner */
                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between text-xs font-semibold text-amber-900">
                    <div className="flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        👨🌾 <strong>Expert Response:</strong> Waiting for human specialist review. Every query submitted to AgriSaarthi is routed to a verified agricultural officer.
                      </span>
                    </div>
                    <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 bg-amber-200 text-amber-950 rounded-md shrink-0 ml-2">
                      Queue Pending
                    </span>
                  </div>
                )}

                {/* Farmer Resolution Rating Form */}
                <div className="border-t border-slate-100 pt-3">
                  {q.feedback && q.feedback.rating ? (
                    <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
                      <span className="font-semibold">Your Rating:</span>
                      <div className="flex gap-0.5 text-amber-400">
                        {Array.from({ length: q.feedback.rating }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      {q.feedback.comment && (
                        <span className="italic ml-2 text-slate-700 font-medium">
                          "{q.feedback.comment}"
                        </span>
                      )}
                    </div>
                  ) : activeFeedbackId === (q.id || q._id || queryId) ? (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col gap-3">
                      <span className="text-xs uppercase font-bold text-slate-700 font-mono">
                        Rate Advisory Resolution
                      </span>
                      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button 
                              key={s} 
                              type="button"
                              onClick={() => setRating(s)} 
                              className="cursor-pointer hover:scale-110 transition-transform"
                            >
                              <Star className={`w-5 h-5 ${s <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="How accurate was this recommendation? Leave a note..."
                          className="flex-1 w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#2E7D32] bg-white shadow-2xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => submitFeedback(q.id || q._id || queryId)}
                            className="px-4 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold cursor-pointer transition shadow-2xs"
                          >
                            Submit
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveFeedbackId(null)}
                            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs font-bold cursor-pointer hover:bg-slate-50 transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setActiveFeedbackId(q.id || q._id || queryId); setRating(5); }}
                      className="text-xs text-[#2E7D32] font-bold hover:text-[#1B5E20] cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E8F5E9] border border-[#C8E6C9] hover:bg-[#C8E6C9]/40 transition w-max"
                    >
                      <Star className="w-3.5 h-3.5 fill-[#2E7D32]" />
                      <span>Rate Advisory</span>
                    </button>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
