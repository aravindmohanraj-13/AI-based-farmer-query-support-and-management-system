import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import { History, Trash2, RefreshCw, ScanLine, Stethoscope, AlertTriangle, BookOpen } from 'lucide-react';

export default function IdentificationHistory() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [tab, setTab] = useState('identifications');
  const [idents, setIdents] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    const [r1, r2] = await Promise.all([
      api.listPlantIdentifications(token),
      api.listPlantHealthReports(token)
    ]);
    setLoading(false);
    if (r1?.success) setIdents(r1.data || []);
    else setError(r1?.message || '');
    if (r2?.success) setReports(r2.data || []);
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleDeleteIdent = async (id) => {
    if (!window.confirm(t('flowerIntel.confirmDeleteRecord', 'Delete this saved record?'))) return;
    const res = await api.deletePlantIdentification(id, token);
    if (res?.success) setIdents(prev => prev.filter(x => x.id !== id));
    else setError(res?.message || t('flowerIntel.deleteErr', 'Unable to delete record.'));
  };

  const handleDeleteReport = async (id) => {
    if (!window.confirm(t('flowerIntel.confirmDeleteRecord', 'Delete this saved record?'))) return;
    const res = await api.deletePlantHealthReport(id, token);
    if (res?.success) setReports(prev => prev.filter(x => x.id !== id));
    else setError(res?.message || t('flowerIntel.deleteErr', 'Unable to delete record.'));
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />

      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shrink-0">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-[#1B4332]">
                {t('flowerIntel.historyTitle', 'Plant Identification & Health History')}
              </h1>
              <p className="text-xs text-[#5F6F52]">
                {t('flowerIntel.historySubtitle', 'Review your saved flower identifications and possible health reports.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('common.refresh', 'Refresh')}</span>
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('identifications')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'identifications' ? 'bg-[#2E7D32] text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            <ScanLine className="w-3.5 h-3.5" />
            <span>{t('flowerIntel.tabIdentifications', 'Identifications')} ({idents.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('health')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'health' ? 'bg-[#2E7D32] text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            <Stethoscope className="w-3.5 h-3.5" />
            <span>{t('flowerIntel.tabHealthReports', 'Health Reports')} ({reports.length})</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[#2E7D32] font-bold text-sm">
          <RefreshCw className="w-5 h-5 animate-spin" /> {t('common.loading', 'Loading...')}
        </div>
      ) : tab === 'identifications' ? (
        idents.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-sm text-gray-500 flex flex-col items-center gap-3">
            <p>{t('flowerIntel.noIdentHistory', 'No plant identifications saved yet.')}</p>
            <Link to="/flower-intelligence/identify" className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-extrabold">
              {t('flowerIntel.identifyBtn', 'Identify Plant / Flower')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {idents.map(item => (
              <div key={item.id} className="bg-white rounded-2xl border border-[#E5E7EB] p-4 shadow-sm flex gap-3.5">
                {item.thumbnail ? (
                  <img src={item.thumbnail} alt={item.speciesName || 'Plant'} className="w-20 h-20 rounded-xl object-cover shrink-0 bg-gray-100" />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-[#E8F5E9] flex items-center justify-center text-[#2E7D32] shrink-0">
                    <ScanLine className="w-6 h-6" />
                  </div>
                )}
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-[#1B4332] truncate">{item.speciesName || t('flowerIntel.uncertainId', 'Uncertain')}</h3>
                      {item.scientificName && <p className="text-[11px] italic text-gray-500 truncate">{item.scientificName}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteIdent(item.id)}
                      aria-label={t('common.delete', 'Delete')}
                      className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    {item.speciesConfidence !== null && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-900">{item.speciesConfidence}%</span>
                    )}
                    {item.varietyGuess && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-900">{item.varietyGuess}</span>
                    )}
                    {item.needsMorePhotos && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">{t('flowerIntel.lowConfTag', 'Needs More Photos')}</span>
                    )}
                  </div>
                  <div className="mt-auto pt-1 flex items-center justify-between text-[11px] text-gray-500">
                    <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                    {item.matchedCropSlug && (
                      <Link to={`/flower-intelligence/guides/${item.matchedCropSlug}`} className="text-[#2E7D32] font-bold inline-flex items-center gap-1 hover:underline">
                        <BookOpen className="w-3 h-3" /> {t('flowerIntel.guideShort', 'Guide')}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : reports.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-sm text-gray-500 flex flex-col items-center gap-3">
          <p>{t('flowerIntel.noHealthHistory', 'No plant health reports saved yet.')}</p>
          <Link to="/flower-intelligence/diagnose" className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-extrabold">
            {t('flowerIntel.diagnoseBtn', 'Check Plant Health')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map(r => (
            <div key={r.id} className="bg-white rounded-2xl border border-[#E5E7EB] p-4 shadow-sm flex gap-3.5">
              {r.thumbnail ? (
                <img src={r.thumbnail} alt="Health" className="w-20 h-20 rounded-xl object-cover shrink-0 bg-gray-100" />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700 shrink-0">
                  <Stethoscope className="w-6 h-6" />
                </div>
              )}
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#1B4332] truncate">
                    {r.matchedDiseaseName || r.possibleProblem || t('flowerIntel.possibleIssue', 'Possible Health Issue')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => handleDeleteReport(r.id)}
                    aria-label={t('common.delete', 'Delete')}
                    className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 uppercase">{(r.severity || 'unknown').replace('_', ' ')}</span>
                  <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">{(r.diagnosisStatus || 'possible').replace('_', ' ')}</span>
                </div>
                <span className="mt-auto text-[11px] text-gray-500">{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
