import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import MultiPhotoUploader from '../../components/flower/MultiPhotoUploader';
import {
  Stethoscope, RefreshCw, AlertTriangle, ShieldAlert,
  HeartPulse, CheckCircle2, Info, ExternalLink
} from 'lucide-react';

const FOLLOW_UP_FIELDS = [
  { key: 'startedWhen', labelKey: 'flowerIntel.qStartedWhen', fallback: 'When did symptoms first start?', placeholder: 'e.g., 5 days ago' },
  { key: 'affectedPart', labelKey: 'flowerIntel.qAffectedPart', fallback: 'Which parts are affected?', placeholder: 'e.g., Lower leaves, buds, stem' },
  { key: 'recentWeather', labelKey: 'flowerIntel.qWeather', fallback: 'Recent rain / humidity / heat?', placeholder: 'e.g., Heavy rain 3 days ago' },
  { key: 'irrigationFreq', labelKey: 'flowerIntel.qIrrigation', fallback: 'Watering / drainage condition?', placeholder: 'e.g., Daily drip, waterlogging after rain' },
  { key: 'recentSprays', labelKey: 'flowerIntel.qSprays', fallback: 'Any recent sprays or fertilizers?', placeholder: 'e.g., Neem oil last week / none' },
  { key: 'spreadPattern', labelKey: 'flowerIntel.qSpread', fallback: 'Is it spreading across plants?', placeholder: 'e.g., 10 plants in one corner' },
  { key: 'plantAge', labelKey: 'flowerIntel.qPlantAge', fallback: 'Approximate crop age / stage?', placeholder: 'e.g., 6 months, flowering stage' }
];

const SEVERITY_BADGE = {
  low: 'bg-emerald-100 text-emerald-900',
  moderate: 'bg-amber-100 text-amber-900',
  high: 'bg-orange-100 text-orange-900',
  critical_alert: 'bg-red-100 text-red-900',
  unknown: 'bg-gray-100 text-gray-700'
};

export default function DiagnosePlantDisease() {
  const { token } = useAuth();
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [photos, setPhotos] = useState([]);
  const [plantName, setPlantName] = useState(searchParams.get('plant') || '');
  const [matchedCropId] = useState(searchParams.get('cropId') || null);
  const [identificationId] = useState(searchParams.get('identId') || null);
  const [language, setLanguage] = useState(locale || 'en');
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [reportId, setReportId] = useState(null);
  const [startingPlan, setStartingPlan] = useState(false);
  const [recentReports, setRecentReports] = useState([]);

  useEffect(() => {
    setLanguage(locale || 'en');
  }, [locale]);

  useEffect(() => {
    api.listPlantHealthReports(token).then(res => {
      if (res?.success) setRecentReports((res.data || []).slice(0, 4));
    });
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (photos.length === 0) {
      setError(t('flowerIntel.needOnePhoto', 'Please take or upload at least one clear photo.'));
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    setReportId(null);

    const res = await api.diagnosePlantHealth({
      photos,
      plantName: plantName.trim(),
      matchedCropId,
      identificationId,
      answers,
      language
    }, token);

    setLoading(false);
    if (res?.success && res.data) {
      setResult(res.data);
      setReportId(res.id || null);
      api.listPlantHealthReports(token).then(r => {
        if (r?.success) setRecentReports((r.data || []).slice(0, 4));
      });
    } else {
      setError(res?.message || t('flowerIntel.diagnoseError', 'Unable to assess plant health right now.'));
    }
  };

  const handleStartRecovery = async () => {
    if (!result) return;
    setStartingPlan(true);
    const res = await api.createRecoveryPlan({
      healthReportId: reportId,
      flowerCropId: matchedCropId || null,
      diseaseName: result.possibleProblem || result.matchedDisease?.nameEn || 'Plant Health Recovery',
      issueType: result.issueType || 'fungal',
      immediateActions: result.immediateActions || [],
      preventiveActions: result.preventiveActions || [],
      monitoringNotes: result.monitoringNotes || [],
      createReminders: true
    }, token);
    setStartingPlan(false);
    if (res?.success && res.data?.id) {
      navigate(`/flower-intelligence/recovery?plan=${encodeURIComponent(res.data.id)}`);
    } else {
      setError(res?.message || t('flowerIntel.planCreateError', 'Unable to create recovery plan.'));
    }
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B4332]">
              {t('flowerIntel.diagnoseTitle', 'Disease, Pest & Deficiency Detection')}
            </h1>
            <p className="text-xs sm:text-sm text-[#5F6F52] mt-0.5">
              {t('flowerIntel.diagnoseSubtitle', 'Upload affected leaf/bud/stem photos and answer quick optional questions for a safe IPM-first possible diagnosis.')}
            </p>
          </div>
        </div>

        <MultiPhotoUploader photos={photos} onChange={setPhotos} maxPhotos={4} defaultPart="leaf" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 flex flex-col gap-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5F6F52]">
              {t('flowerIntel.plantNameOptional', 'Plant / Flower Name (Optional)')}
            </label>
            <input
              type="text"
              value={plantName}
              onChange={(e) => setPlantName(e.target.value)}
              placeholder={t('flowerIntel.plantNamePlaceholder', 'e.g., Madurai Malli, Rose, Marigold...')}
              className="px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-medium min-h-[42px]"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5F6F52]">
              {t('flowerIntel.resultLanguage', 'Result Language')}
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-bold min-h-[42px]"
            >
              <option value="en">English</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
              <option value="ml">മലയാളം (Malayalam)</option>
              <option value="tanglish">Tanglish</option>
            </select>
          </div>
        </div>

        {/* 7 Optional Follow-up Questions */}
        <details className="bg-[#F8FFF5] border border-[#C8E6C9] rounded-2xl p-4" open>
          <summary className="text-xs font-extrabold text-[#1B4332] cursor-pointer">
            {t('flowerIntel.followUpHeading', 'Helpful Context Questions (Optional — improves accuracy)')}
          </summary>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
            {FOLLOW_UP_FIELDS.map(f => (
              <div key={f.key} className="flex flex-col gap-1">
                <label className="text-[11px] font-bold text-[#5F6F52]">{t(f.labelKey, f.fallback)}</label>
                <input
                  type="text"
                  value={answers[f.key] || ''}
                  onChange={(e) => setAnswers(prev => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs"
                />
              </div>
            ))}
          </div>
        </details>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || photos.length === 0}
          className="px-6 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-extrabold min-h-[46px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 w-full sm:w-fit"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Stethoscope className="w-4 h-4" />}
          <span>{loading ? t('flowerIntel.diagnosingPhotos', 'Inspecting symptoms with AI...') : t('flowerIntel.diagnoseBtn', 'Check Plant Health')}</span>
        </button>
      </form>

      {/* Result Card */}
      {result && (
        <div className="bg-white rounded-3xl border border-amber-200 p-5 sm:p-6 shadow-sm flex flex-col gap-4">
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>{t('flowerIntel.possibleDiagnosisLabel', 'Possible Diagnosis (NOT confirmed):')}</strong>{' '}
              {result.safetyNotice || t('flowerIntel.diagnosisDisclaimer', 'AI visual assessment cannot replace lab testing or a local Horticulture Officer.')}
            </span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#1B4332]">{result.possibleProblem}</h2>
              <div className="flex flex-wrap gap-2 mt-1.5 text-[11px] font-bold">
                <span className={`px-2.5 py-0.5 rounded-full uppercase ${SEVERITY_BADGE[(result.severity || '').toLowerCase()] || SEVERITY_BADGE.unknown}`}>
                  {t('flowerIntel.severityLabel', 'Severity')}: {(result.severity || 'unknown').replace('_', ' ')}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 uppercase">
                  {(result.issueType || 'unknown').replace('_', ' ')}
                </span>
                {result.confidence !== null && result.confidence !== undefined && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-900">
                    {t('flowerIntel.confidenceLabel', 'Estimate')}: {result.confidence}%
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={startingPlan}
              onClick={handleStartRecovery}
              className="px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <HeartPulse className="w-4 h-4" />
              <span>{startingPlan ? t('common.loading', 'Creating...') : t('flowerIntel.startRecoveryPlan', 'Create Recovery Plan')}</span>
            </button>
          </div>

          {result.isQuarantineAlert && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-bold flex items-start gap-2">
              <ShieldAlert className="w-5 h-5 text-red-700 shrink-0" />
              <span>{t('flowerIntel.quarantineAlertMsg', 'Quarantine alert: Isolate affected plants immediately and contact your local Horticulture Officer or KVK.')}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {result.observedSymptoms?.length > 0 && (
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
                <h3 className="font-extrabold text-[#1B4332] mb-2">{t('flowerIntel.observedSymptoms', 'Observed Symptoms')}</h3>
                <ul className="list-disc pl-4 space-y-1 text-gray-800">
                  {result.observedSymptoms.map((s, i) => <li key={i}>{s}</li>)}
                </ul>
              </div>
            )}
            {result.likelyCauses?.length > 0 && (
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
                <h3 className="font-extrabold text-[#1B4332] mb-2">{t('flowerIntel.likelyCauses', 'Likely Contributing Causes')}</h3>
                <ul className="list-disc pl-4 space-y-1 text-gray-800">
                  {result.likelyCauses.map((c, i) => <li key={i}>{c}</li>)}
                </ul>
              </div>
            )}
          </div>

          {result.immediateActions?.length > 0 && (
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs">
              <h3 className="font-extrabold text-[#1B4332] mb-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                {t('flowerIntel.immediateActions', 'Immediate Safe Actions')}
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-gray-800">
                {result.immediateActions.map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </div>
          )}

          {result.treatmentOptions?.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5F6F52]">
                {t('flowerIntel.treatmentOptions', 'Treatment Options (Cultural / Biological / IPM First)')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.treatmentOptions.map((tr, i) => (
                  <div key={i} className="p-3.5 rounded-2xl border border-gray-200 bg-white text-xs flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#1B4332]">{tr.summary || tr.action || tr.title}</span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-900 shrink-0">
                        {(tr.type || tr.category || 'ipm').replace('_', ' ')}
                      </span>
                    </div>
                    {tr.verifiedSource && (
                      <span className="text-[10px] font-bold text-[#2E7D32]">✓ Verified University / IPM Guidance</span>
                    )}
                    {tr.labelIntervalNote && <p className="text-[11px] font-semibold text-amber-900">{tr.labelIntervalNote}</p>}
                    {tr.waitingPeriodNote && <p className="text-[11px] text-amber-900">{tr.waitingPeriodNote}</p>}
                    {tr.safetyPrecautions && <p className="text-[11px] text-red-800">⚠ {tr.safetyPrecautions}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.preventiveActions?.length > 0 && (
            <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 text-xs">
              <h3 className="font-extrabold text-blue-950 mb-1.5">{t('flowerIntel.preventiveActions', 'Preventive Measures')}</h3>
              <ul className="list-disc pl-4 space-y-1 text-blue-900">
                {result.preventiveActions.map((p, i) => <li key={i}>{p}</li>)}
              </ul>
            </div>
          )}

          {result.monitoringNotes?.length > 0 && (
            <div className="text-xs text-gray-700 border-t border-gray-100 pt-3">
              <strong className="text-[#1B4332]">{t('flowerIntel.monitoringNotes', 'Monitoring Notes')}:</strong> {result.monitoringNotes.join(' • ')}
            </div>
          )}
        </div>
      )}

      {/* Recent Reports */}
      {recentReports.length > 0 && (
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-5 shadow-sm flex flex-col gap-3">
          <h3 className="text-sm font-extrabold text-[#1B4332]">
            {t('flowerIntel.recentHealthReports', 'Recent Health Reports')}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentReports.map(r => (
              <div key={r.id} className="p-3 rounded-xl border border-gray-200 bg-gray-50 flex items-center gap-3">
                {r.thumbnail && <img src={r.thumbnail} alt="" className="w-12 h-12 rounded-lg object-cover shrink-0" />}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-extrabold text-[#1B4332] truncate">{r.matchedDiseaseName || r.possibleProblem || t('flowerIntel.possibleIssue', 'Possible Issue')}</p>
                  <p className="text-[11px] text-gray-500">{new Date(r.createdAt).toLocaleDateString()} • {(r.severity || 'unknown').replace('_', ' ')}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
