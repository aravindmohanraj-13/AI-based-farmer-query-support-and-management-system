import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { History as HistoryIcon, User, MessageSquare, CheckCircle, Clock, Star, AlertCircle, ThumbsUp, ThumbsDown, ChevronRight, Sprout, Trash2 } from 'lucide-react';

export default function History() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(true);

  // For inline feedback
  const [activeFeedbackId, setActiveFeedbackId] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const fetchHistory = async () => {
    if (!token) return;
    try {
      const response = await api.getHistory(token);
      if (response.success) {
        setQueries(response.data);
      }
    } catch (error) {
      console.error('Error fetching history:', error);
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
      if (res.success) {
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
    if (!window.confirm('Are you sure you want to delete this query from your advisory history?')) {
      return;
    }

    try {
      const res = await api.deleteQuery(id, token);
      if (res.success) {
        setQueries(prev => prev.filter(q => (q.id || q._id) !== id));
      } else {
        alert(res.message || 'Failed to delete history record.');
      }
    } catch (err) {
      console.error('Error deleting query:', err);
      alert('Network error. Failed to delete history record.');
    }
  };

  const getStatusBadge = (statusOrQuery, queryObj = null) => {
    const q = typeof statusOrQuery === 'object' && statusOrQuery !== null ? statusOrQuery : (queryObj || {});
    const status = typeof statusOrQuery === 'string' ? statusOrQuery : (q.status || '');
    const s = (status || '').toLowerCase();
    switch (s) {
      case 'resolved_ai':
      case 'ai_resolved':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-200 text-green-800 text-[10px] font-bold tracking-wide">
            <CheckCircle className="w-3.5 h-3.5" />
            <span>{t('history.statusResolvedAi')}</span>
          </span>
        );
      case 'resolved_expert':
      case 'resolved':
      case 'expert_answered':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 border border-green-200 text-green-800 text-[10px] font-bold tracking-wide">
            <User className="w-3.5 h-3.5" />
            <span>{t('history.statusResolvedExpert')}</span>
          </span>
        );
      case 'expert_assigned':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-bold tracking-wide">
            <User className="w-3.5 h-3.5 text-blue-600" />
            <span>{t('history.expertAssigned')}</span>
          </span>
        );
      case 'pending_expert':
      case 'expert_pending':
      case 'expert_responded':
        if (q.expert_name || q.expert_id) {
          return (
            <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-bold tracking-wide">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>{t('history.expertAssigned')}</span>
            </span>
          );
        }
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-50 border border-yellow-200 text-yellow-800 text-[10px] font-bold tracking-wide animate-pulse">
            <Clock className="w-3.5 h-3.5" />
            <span>{t('history.waitingAssignment')}</span>
          </span>
        );
      case 'escalated':
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-800 text-[10px] font-bold tracking-wide">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{t('history.escalated')}</span>
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 border border-gray-200 text-gray-600 text-[10px] font-bold tracking-wide">
            <span>{t('history.pending')}</span>
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col gap-8 max-w-4xl mx-auto w-full text-gray-900 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 flex items-center gap-3">
          <HistoryIcon className="w-8 h-8 text-green-600" />
          <span>{t('history.title')}</span>
        </h1>
        <p className="text-gray-500 text-sm">
          {t('history.desc')}
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-[20px] p-6 border border-gray-200 h-40 animate-pulse flex flex-col gap-4">
              <div className="h-6 bg-gray-100 rounded w-1/3"></div>
              <div className="h-4 bg-gray-100 rounded w-full"></div>
              <div className="h-4 bg-gray-100 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      ) : queries.length === 0 ? (
        <div className="bg-white rounded-[20px] p-16 text-center text-gray-500 flex flex-col items-center justify-center gap-4 border border-gray-200 shadow-sm">
          <div className="bg-green-50 p-4 rounded-full">
            <MessageSquare className="w-8 h-8 text-green-600" />
          </div>
          <p className="font-bold text-gray-900 text-lg">{t('history.noHistory')}</p>
          <p className="text-sm text-gray-500 max-w-sm">{t('history.noHistoryDesc')}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {queries.map((q) => (
            <div key={q.id || q._id} className="bg-white rounded-[20px] p-6 flex flex-col gap-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
              
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-3">
                  {getStatusBadge(q.status, q)}
                  <span className="text-xs font-bold text-gray-600 capitalize px-2.5 py-1 rounded-md bg-gray-100 border border-gray-200">{q.domain}</span>
                  <span className="text-xs text-gray-400 font-medium">{new Date(q.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <div className="flex items-center gap-2">
                  {q.confidence > 0 && q.status === 'resolved_ai' && (
                    <span className="text-xs text-green-700 bg-green-50 px-2 py-1 rounded font-bold border border-green-200">{t('history.aiConfidenceBadge', 'AI Confidence: {confidence}%', { confidence: q.confidence })}</span>
                  )}
                  <button
                    onClick={() => handleDelete(q.id || q._id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                    title={t('history.deleteRecord')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Farmer Query Body */}
              <div className="flex flex-col gap-2 bg-gray-50 p-4 rounded-xl border border-gray-100">
                <span className="text-[10px] uppercase font-mono tracking-widest font-bold text-gray-400 flex items-center gap-1.5"><User className="w-3.5 h-3.5" /> {t('history.yourQuery')}</span>
                <p className="text-gray-900 text-sm font-medium leading-relaxed">{q.query}</p>
              </div>

              {/* Simple Timeline */}
              <div className="flex items-center gap-2 text-[10px] font-bold text-gray-400 uppercase font-mono tracking-wide px-2">
                <span className="text-green-600 flex items-center gap-1"><CheckCircle className="w-3 h-3" /> {t('history.submitted')}</span>
                <ChevronRight className="w-3 h-3" />
                <span className={!['pending_expert', 'expert_pending', 'pending_ai', 'ai_processing'].includes((q.status || '').toLowerCase()) ? "text-green-600 flex items-center gap-1" : "flex items-center gap-1"}><CheckCircle className="w-3 h-3" /> {t('history.aiResponded')}</span>
                <ChevronRight className="w-3 h-3" />
                <span className={['resolved_expert', 'resolved', 'expert_answered'].includes((q.status || '').toLowerCase()) ? "text-green-600 flex items-center gap-1" : (q.expert_name || (q.status || '').toLowerCase() === 'expert_assigned' ? "text-blue-600 flex items-center gap-1" : "flex items-center gap-1")}><CheckCircle className="w-3 h-3" /> {q.expert_name ? t('history.expertAssigned') : t('history.expertReview')}</span>
                <ChevronRight className="w-3 h-3" />
                <span className={(q.status || '').toLowerCase().includes('resolved') || (q.status || '').toLowerCase() === 'expert_answered' ? "text-green-600 flex items-center gap-1" : "flex items-center gap-1"}><CheckCircle className="w-3 h-3" /> {t('history.resolved')}</span>
              </div>

              {/* Response Body */}
              {q.response ? (
                <div className="flex flex-col gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-sm relative">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <span className="text-xs uppercase font-mono tracking-widest font-bold text-green-700 flex items-center gap-1.5"><Sprout className="w-4 h-4" /> {t('history.advisoryResponse')}</span>
                    {q.expert_name ? (
                      <div className="flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-200">
                        <div className="w-5 h-5 rounded-full bg-green-100 text-green-700 flex items-center justify-center text-[10px] font-bold">
                          {q.expert_name[0]}
                        </div>
                        <span className="text-[10px] font-bold text-gray-700">{t('history.expertBadge', 'Expert: {name}', { name: q.expert_name })} {q.expertSpecialization ? `(${q.expertSpecialization})` : ''}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 bg-green-50 px-3 py-1.5 rounded-full border border-green-100">
                        <div className="w-5 h-5 rounded-full bg-green-600 text-white flex items-center justify-center text-[10px] font-bold">
                          AI
                        </div>
                        <span className="text-[10px] font-bold text-green-700">AgriSaarthi AI</span>
                      </div>
                    )}
                  </div>
                  <div className="text-gray-700 text-sm leading-relaxed whitespace-pre-line prose prose-sm prose-green max-w-none">
                    {/* Render sections if formatted that way, else plain text */}
                    {q.response.split('\n\n').map((paragraph, idx) => {
                      if (paragraph.startsWith('**') || paragraph.match(/^[A-Z][a-z]+:/)) {
                        return <p key={idx} className="font-medium text-gray-900">{paragraph.replace(/\*\*/g, '')}</p>
                      }
                      return <p key={idx}>{paragraph}</p>
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-yellow-50 border border-yellow-200 text-yellow-800 text-sm flex items-center justify-center gap-2 font-medium">
                  <Clock className="w-4 h-4 text-yellow-600" />
                  <span>{t('history.waitingExpert')}</span>
                </div>
              )}

              {/* Feedback Summary / Feedback Form */}
              {q.response && (
                <div className="mt-2 border-t border-gray-100 pt-4">
                  {q.feedback && q.feedback.rating ? (
                    <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <span className="font-medium">{t('history.rate')}:</span>
                      <div className="flex gap-0.5 text-yellow-400">
                        {Array.from({ length: q.feedback.rating }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        ))}
                      </div>
                      {q.feedback.comment && <span className="italic ml-2 text-gray-700 font-medium">"{q.feedback.comment}"</span>}
                    </div>
                  ) : activeFeedbackId === q.id || activeFeedbackId === q._id ? (
                    <div className="p-5 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col gap-4 shadow-sm">
                      <span className="text-xs uppercase font-bold text-gray-700">{t('history.rateResolution')}</span>
                      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button key={s} onClick={() => setRating(s)} className="cursor-pointer hover:scale-110 transition-transform">
                              <Star className={`w-6 h-6 ${s <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          value={comment}
                          onChange={(e) => setComment(e.target.value)}
                          placeholder="Tell us what was helpful or what could be better..."
                          className="flex-1 w-full px-4 py-2.5 rounded-xl border border-gray-300 text-sm text-gray-900 focus:outline-none focus:border-green-600 focus:ring-4 focus:ring-green-600/10 transition-all bg-white shadow-sm"
                        />
                        <div className="flex gap-2 w-full sm:w-auto">
                          <button
                            onClick={() => submitFeedback(q.id || q._id)}
                            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold cursor-pointer transition-colors shadow-sm"
                          >
                            {t('common.submit')}
                          </button>
                          <button
                            onClick={() => setActiveFeedbackId(null)}
                            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-bold cursor-pointer transition-colors shadow-sm"
                          >
                            {t('common.cancel')}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setActiveFeedbackId(q.id || q._id); setRating(5); }}
                      className="text-sm text-green-600 font-bold hover:text-green-700 cursor-pointer flex items-center gap-1 bg-green-50 px-4 py-2 rounded-xl border border-green-100 hover:bg-green-100 transition-colors w-max"
                    >
                      <Star className="w-4 h-4" />
                      {t('history.rate')}
                    </button>
                  )}
                </div>
              )}

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
