import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import { compressImageFileToJpegDataUrl } from '../../components/flower/MultiPhotoUploader';
import {
  HeartPulse, Plus, Trash2, CheckSquare, Square, Camera,
  AlertTriangle, RefreshCw, ShieldAlert
} from 'lucide-react';

const STATUS_OPTIONS = [
  'monitoring',
  'treatment_in_progress',
  'improving',
  'needs_attention',
  'recovered',
  'expert_consultation_required'
];

const BUCKET_LABELS = {
  day1: 'Day 1',
  day2_3: 'Days 2–3',
  day4_7: 'Days 4–7',
  day8_15: 'Days 8–15'
};

export default function RecoveryDashboard() {
  const { token } = useAuth();
  const { t } = useI18n();
  const [searchParams] = useSearchParams();
  const [plans, setPlans] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get('plan') || '');
  const [activePlan, setActivePlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // New plan form
  const [showNew, setShowNew] = useState(false);
  const [newDisease, setNewDisease] = useState('');
  const [newIssueType, setNewIssueType] = useState('fungal');

  // Progress log form
  const [checkDay, setCheckDay] = useState('3');
  const [entryType, setEntryType] = useState('observation');
  const [notes, setNotes] = useState('');
  const [treatmentApplied, setTreatmentApplied] = useState('');
  const [symptomTrend, setSymptomTrend] = useState('same');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [logBusy, setLogBusy] = useState(false);

  const loadPlans = async () => {
    setLoading(true);
    const res = await api.listRecoveryPlans(token);
    setLoading(false);
    if (res?.success) {
      const list = res.data || [];
      setPlans(list);
      if (!selectedId && list.length > 0) setSelectedId(list[0].id);
    } else {
      setError(res?.message || '');
    }
  };

  const loadDetail = async (id) => {
    if (!id) { setActivePlan(null); return; }
    const res = await api.getRecoveryPlanById(id, token);
    if (res?.success) setActivePlan(res.data);
  };

  useEffect(() => { loadPlans(); }, [token]);
  useEffect(() => { loadDetail(selectedId); }, [selectedId, token]);

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!newDisease.trim()) return;
    const res = await api.createRecoveryPlan({
      diseaseName: newDisease.trim(),
      issueType: newIssueType,
      createReminders: true
    }, token);
    if (res?.success && res.data) {
      setNewDisease('');
      setShowNew(false);
      await loadPlans();
      setSelectedId(res.data.id);
    } else {
      setError(res?.message || 'Unable to create plan.');
    }
  };

  const handleStatusChange = async (status) => {
    if (!activePlan) return;
    const res = await api.updateRecoveryPlan(activePlan.id, { status }, token);
    if (res?.success) {
      await loadDetail(activePlan.id);
      loadPlans();
    }
  };

  const handleToggleTask = async (task) => {
    const next = !Boolean(task.is_completed);
    const res = await api.toggleRecoveryTask(activePlan.id, task.id, next, token);
    if (res?.success) {
      await loadDetail(activePlan.id);
      loadPlans();
    }
  };

  const handlePickPhoto = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await compressImageFileToJpegDataUrl(file);
      setPhotoDataUrl(url);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddProgress = async (e) => {
    e.preventDefault();
    if (!activePlan) return;
    setLogBusy(true);
    setError('');
    const res = await api.addRecoveryProgress(activePlan.id, {
      checkDay: Number(checkDay) || 1,
      entryType,
      notes,
      treatmentApplied,
      symptomTrend,
      photo: photoDataUrl || null
    }, token);
    setLogBusy(false);
    if (res?.success) {
      setNotes('');
      setTreatmentApplied('');
      setPhotoDataUrl('');
      await loadDetail(activePlan.id);
      loadPlans();
    } else {
      setError(res?.message || 'Unable to log progress.');
    }
  };

  const handleDeletePlan = async (id) => {
    if (!window.confirm(t('flowerIntel.confirmDeleteRecord', 'Delete this saved record?'))) return;
    const res = await api.deleteRecoveryPlan(id, token);
    if (res?.success) {
      if (selectedId === id) { setSelectedId(''); setActivePlan(null); }
      loadPlans();
    }
  };

  const photoEntries = (activePlan?.progress || []).filter(p => Boolean(p.photo_data_url));
  const beforePhoto = photoEntries[0];
  const afterPhoto = photoEntries.length >= 2 ? photoEntries[photoEntries.length - 1] : null;

  return (
    <div className="max-w-6xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />

      <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shrink-0">
            <HeartPulse className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#1B4332]">
              {t('flowerIntel.recoveryTitle', 'Plant Recovery & Progress Tracker')}
            </h1>
            <p className="text-xs text-[#5F6F52]">
              {t('flowerIntel.recoverySubtitle', 'Follow Day 1–15 care checklists, log treatments, and compare before/after photos.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowNew(v => !v)}
          className="px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t('flowerIntel.newRecoveryPlan', 'New Recovery Plan')}</span>
        </button>
      </div>

      {showNew && (
        <form onSubmit={handleCreatePlan} className="bg-white rounded-2xl border border-[#C8E6C9] p-4 flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="text-[11px] font-bold text-[#5F6F52] block mb-1">{t('flowerIntel.issueNameLabel', 'Disease / Pest / Issue Name')}</label>
            <input
              required
              value={newDisease}
              onChange={(e) => setNewDisease(e.target.value)}
              placeholder="e.g., Leaf Spot in Madurai Malli"
              className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-[#5F6F52] block mb-1">{t('flowerIntel.issueTypeLabel', 'Type')}</label>
            <select value={newIssueType} onChange={(e) => setNewIssueType(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-300 text-xs font-bold">
              <option value="fungal">Fungal</option>
              <option value="pest">Pest</option>
              <option value="nutrient_deficiency">Nutrient Deficiency</option>
              <option value="viral">Viral</option>
              <option value="bacterial">Bacterial</option>
            </select>
          </div>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-extrabold cursor-pointer min-h-[38px]">
            {t('common.create', 'Create')}
          </button>
        </form>
      )}

      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" /> <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-[#2E7D32] font-bold text-sm">
          <RefreshCw className="w-5 h-5 animate-spin" /> {t('common.loading', 'Loading...')}
        </div>
      ) : plans.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-200 p-10 text-center text-sm text-gray-500 flex flex-col items-center gap-3">
          <p>{t('flowerIntel.noRecoveryPlans', 'No recovery plans yet. Start one above or from a Plant Health report.')}</p>
          <Link to="/flower-intelligence/diagnose" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-extrabold">
            {t('flowerIntel.diagnoseBtn', 'Check Plant Health')}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Plan List */}
          <div className="flex flex-col gap-2.5">
            {plans.map(p => (
              <div
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  selectedId === p.id ? 'bg-[#F8FFF5] border-[#2E7D32] shadow-sm' : 'bg-white border-[#E5E7EB] hover:border-[#C8E6C9]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-extrabold text-[#1B4332]">{p.disease_name}</p>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); handleDeletePlan(p.id); }}
                    className="text-red-600 hover:bg-red-50 p-1 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 uppercase">{(p.status || '').replace(/_/g, ' ')}</span>
                  <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">{p.taskStats?.done || 0}/{p.taskStats?.total || 0} tasks</span>
                </div>
              </div>
            ))}
          </div>

          {/* Active Plan Detail */}
          {activePlan && (
            <div className="lg:col-span-2 flex flex-col gap-4 min-w-0">
              <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold text-[#1B4332]">{activePlan.disease_name}</h2>
                  <select
                    value={activePlan.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-[#C8E6C9] bg-[#F8FFF5] text-xs font-extrabold text-[#1B4332]"
                  >
                    {STATUS_OPTIONS.map(s => (
                      <option key={s} value={s}>{s.replace(/_/g, ' ').toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                {Boolean(activePlan.expert_alert_flag) && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs font-bold flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <span>{t('flowerIntel.expertAlertMsg', 'Attention recommended: Consider consulting an expert via Chat with Expert.')}</span>
                  </div>
                )}

                {/* Checkable Adaptive Buckets */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {['day1', 'day2_3', 'day4_7', 'day8_15'].map(bucket => {
                    const items = (activePlan.tasks || []).filter(tk => tk.day_bucket === bucket);
                    if (items.length === 0) return null;
                    return (
                      <div key={bucket} className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col gap-2">
                        <span className="text-[11px] font-extrabold uppercase text-[#2E7D32]">{BUCKET_LABELS[bucket]}</span>
                        {items.map(task => (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => handleToggleTask(task)}
                            className="text-left flex items-start gap-2 text-xs text-gray-800 cursor-pointer"
                          >
                            {task.is_completed ? (
                              <CheckSquare className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                            )}
                            <span className={task.is_completed ? 'line-through text-gray-400' : ''}>{task.title}</span>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Before & After Comparison */}
              {beforePhoto && afterPhoto && (
                <div className="bg-white rounded-3xl border border-[#C8E6C9] p-5 shadow-sm">
                  <h3 className="text-sm font-extrabold text-[#1B4332] mb-3">{t('flowerIntel.beforeAfterTitle', 'Before & After Comparison')}</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <img src={beforePhoto.photo_data_url} alt="Before" className="w-full aspect-square object-cover rounded-2xl bg-gray-100" />
                      <span className="text-[11px] font-bold text-gray-600 text-center">Day {beforePhoto.check_day}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <img src={afterPhoto.photo_data_url} alt="After" className="w-full aspect-square object-cover rounded-2xl bg-gray-100" />
                      <span className="text-[11px] font-bold text-[#2E7D32] text-center">Day {afterPhoto.check_day}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Log Progress Form */}
              <form onSubmit={handleAddProgress} className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-3">
                <h3 className="text-sm font-extrabold text-[#1B4332]">{t('flowerIntel.logProgressHeading', 'Log Progress / Follow-Up Photo')}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <input
                    type="number"
                    min="1"
                    max="365"
                    value={checkDay}
                    onChange={(e) => setCheckDay(e.target.value)}
                    placeholder="Day #"
                    className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold"
                  />
                  <select value={entryType} onChange={(e) => setEntryType(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold">
                    <option value="observation">Observation</option>
                    <option value="treatment">Treatment</option>
                    <option value="fertilizer">Fertilizer</option>
                    <option value="photo">Photo</option>
                  </select>
                  <select value={symptomTrend} onChange={(e) => setSymptomTrend(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold">
                    <option value="better">Improving</option>
                    <option value="same">Same</option>
                    <option value="worse">Worse (Alert)</option>
                  </select>
                </div>
                <input
                  value={treatmentApplied}
                  onChange={(e) => setTreatmentApplied(e.target.value)}
                  placeholder={t('flowerIntel.treatmentAppliedPlaceholder', 'Treatment / spray applied (optional)')}
                  className="px-3 py-2 rounded-xl border border-gray-200 text-xs"
                />
                <textarea
                  rows="2"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t('flowerIntel.progressNotesPlaceholder', 'What did you observe on leaves, buds, or vigor?')}
                  className="px-3 py-2 rounded-xl border border-gray-200 text-xs"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="px-3.5 py-2 rounded-xl border border-[#C8E6C9] bg-[#F8FFF5] text-[#1B4332] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                    <Camera className="w-4 h-4" />
                    <span>{photoDataUrl ? t('flowerIntel.photoReady', 'Photo Attached') : t('flowerIntel.addFollowUpPhoto', 'Add Follow-Up Photo')}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" onChange={handlePickPhoto} />
                  </label>
                  <button
                    type="submit"
                    disabled={logBusy}
                    className="px-5 py-2 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  >
                    {logBusy ? t('common.loading', 'Saving...') : t('flowerIntel.saveLog', 'Save Entry')}
                  </button>
                </div>

                {/* Progress Timeline */}
                {activePlan.progress?.length > 0 && (
                  <div className="border-t border-gray-100 pt-3 mt-1 flex flex-col gap-2">
                    {activePlan.progress.map(pr => (
                      <div key={pr.id} className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex gap-3 text-xs">
                        {pr.photo_data_url && (
                          <img src={pr.photo_data_url} alt={`Day ${pr.check_day}`} className="w-14 h-14 rounded-lg object-cover shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 font-bold text-[#1B4332]">
                            <span>Day {pr.check_day}</span>
                            <span className="uppercase text-[10px] px-2 py-0.5 rounded bg-white border border-gray-200">{pr.entry_type}</span>
                            {pr.symptom_trend && (
                              <span className={`uppercase text-[10px] px-2 py-0.5 rounded ${
                                pr.symptom_trend === 'better' ? 'bg-emerald-100 text-emerald-900' : pr.symptom_trend === 'worse' ? 'bg-red-100 text-red-900' : 'bg-gray-200 text-gray-800'
                              }`}>{pr.symptom_trend}</span>
                            )}
                          </div>
                          {pr.treatment_applied && <p className="text-[#2E7D32] font-semibold mt-0.5">{pr.treatment_applied}</p>}
                          {pr.notes && <p className="text-gray-700 mt-0.5">{pr.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
