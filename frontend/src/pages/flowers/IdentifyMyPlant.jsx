import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useI18n } from '../../contexts/I18nContext';
import FlowerIntelNav from '../../components/flower/FlowerIntelNav';
import MultiPhotoUploader from '../../components/flower/MultiPhotoUploader';
import {
  ScanLine, Mic, MicOff, RefreshCw, AlertTriangle, CheckCircle2,
  Volume2, VolumeX, Stethoscope, BookOpen, Calculator, Edit3, Info
} from 'lucide-react';

const SPEECH_LANGS = {
  en: 'en-IN', ta: 'ta-IN', te: 'te-IN', hi: 'hi-IN', kn: 'kn-IN', ml: 'ml-IN', tanglish: 'en-IN'
};

export default function IdentifyMyPlant() {
  const { token } = useAuth();
  const { t, locale } = useI18n();
  const [photos, setPhotos] = useState([]);
  const [notes, setNotes] = useState('');
  const [language, setLanguage] = useState(locale || 'en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [identId, setIdentId] = useState(null);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showCorrection, setShowCorrection] = useState(false);
  const [corrName, setCorrName] = useState('');
  const [corrVariety, setCorrVariety] = useState('');
  const [corrNotes, setCorrNotes] = useState('');
  const [corrMsg, setCorrMsg] = useState('');
  const [corrBusy, setCorrBusy] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    setLanguage(locale || 'en');
  }, [locale]);

  useEffect(() => {
    return () => {
      try { recognitionRef.current?.stop(); } catch {}
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const toggleMic = () => {
    const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognition) {
      setError(t('flowerIntel.micUnsupported', 'Browser voice input is not supported in this browser.'));
      return;
    }
    if (listening) {
      try { recognitionRef.current?.stop(); } catch {}
      setListening(false);
      return;
    }
    try {
      const rec = new SpeechRecognition();
      rec.lang = SPEECH_LANGS[language] || 'en-IN';
      rec.interimResults = false;
      rec.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript || '';
        if (text) setNotes(prev => (prev ? `${prev} ${text}` : text));
      };
      rec.onerror = () => setListening(false);
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (photos.length === 0) {
      setError(t('flowerIntel.needOnePhoto', 'Please take or upload at least one clear photo.'));
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    setIdentId(null);
    setCorrMsg('');
    setShowCorrection(false);

    const res = await api.identifyPlant({ photos, notes, language }, token);
    setLoading(false);
    if (res?.success && res.data) {
      setResult(res.data);
      setIdentId(res.id || null);
    } else {
      setError(res?.message || t('flowerIntel.identifyError', 'Unable to identify this plant right now.'));
    }
  };

  const handleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !result) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = `${result.flowerName || ''}. ${result.scientificName || ''}. ${result.explanation || ''}`;
    const utt = new SpeechSynthesisUtterance(text.slice(0, 1000));
    utt.lang = SPEECH_LANGS[language] || 'en-IN';
    utt.onend = () => setSpeaking(false);
    utt.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utt);
  };

  const handleSaveCorrection = async (e) => {
    e.preventDefault();
    if (!identId || !corrName.trim()) return;
    setCorrBusy(true);
    setCorrMsg('');
    const res = await api.correctPlantIdentification(identId, {
      correctedFlowerName: corrName.trim(),
      correctedVariety: corrVariety.trim() || null,
      notes: corrNotes.trim() || null
    }, token);
    setCorrBusy(false);
    if (res?.success) {
      setCorrMsg(t('flowerIntel.correctionSaved', 'Thank you! Your correction has been saved to this record.'));
      setShowCorrection(false);
      setCorrName('');
      setCorrVariety('');
      setCorrNotes('');
    } else {
      setCorrMsg(res?.message || t('flowerIntel.correctionFailed', 'Could not save correction.'));
    }
  };

  const confBadge = (val) => {
    if (val === null || val === undefined) return 'bg-gray-100 text-gray-700';
    if (val >= 75) return 'bg-emerald-100 text-emerald-900';
    if (val >= 50) return 'bg-amber-100 text-amber-900';
    return 'bg-red-100 text-red-900';
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-5 w-full min-w-0">
      <FlowerIntelNav />

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-[#E5E7EB] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F5E9] border border-[#C8E6C9] flex items-center justify-center text-[#2E7D32] shrink-0">
            <ScanLine className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1B4332]">
              {t('flowerIntel.identifyTitle', 'AI Flower & Plant Identification')}
            </h1>
            <p className="text-xs sm:text-sm text-[#5F6F52] mt-0.5">
              {t('flowerIntel.identifySubtitle', 'Upload 1–4 photos of flower, leaf, stem, or whole plant for AI-assisted identification with honest confidence notes.')}
            </p>
          </div>
        </div>

        <MultiPhotoUploader photos={photos} onChange={setPhotos} maxPhotos={4} defaultPart="flower" />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 flex flex-col gap-1.5">
            <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#5F6F52]">
              {t('flowerIntel.optionalNotes', 'Optional Notes (smell, petal color, growth habit)')}
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('flowerIntel.notesPlaceholder', 'e.g., White fragrant buds, shrub height 1 m...')}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-xs font-medium min-h-[42px]"
              />
              <button
                type="button"
                onClick={toggleMic}
                aria-label={t('flowerIntel.browserMic', 'Browser Mic')}
                className={`px-3.5 rounded-xl border min-h-[42px] flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                  listening ? 'bg-red-600 text-white border-red-600 animate-pulse' : 'bg-[#F8FFF5] text-[#2E7D32] border-[#C8E6C9]'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span className="hidden sm:inline">{listening ? t('common.stop', 'Stop') : t('flowerIntel.browserMic', 'Browser Mic')}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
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

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading || photos.length === 0}
          className="px-6 py-3 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-extrabold min-h-[46px] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 w-full sm:w-fit"
        >
          {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ScanLine className="w-4 h-4" />}
          <span>{loading ? t('flowerIntel.analyzingPhotos', 'Analyzing photos with AI...') : t('flowerIntel.identifyBtn', 'Identify Plant / Flower')}</span>
        </button>
      </form>

      {/* Identification Result */}
      {result && (
        <div className="bg-white rounded-3xl border border-[#C8E6C9] p-5 sm:p-6 shadow-sm flex flex-col gap-4">
          {result.needsMorePhotos && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">{t('flowerIntel.morePhotosTitle', 'Additional Photos Recommended')}</p>
                <p className="mt-0.5">{result.followUpPrompt || t('flowerIntel.morePhotosFallback', 'Please upload a sharper close-up of the flower, underside of leaf, or full plant in daylight.')}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1B4332]">
                {result.flowerName || t('flowerIntel.uncertainId', 'Uncertain Identification')}
              </h2>
              {result.scientificName && (
                <p className="text-sm italic text-gray-600">{result.scientificName}</p>
              )}
              {result.plantFamily && (
                <p className="text-xs font-semibold text-[#5F6F52] mt-0.5">
                  {t('flowerIntel.familyLabel', 'Family')}: {result.plantFamily}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {result.speciesConfidence !== null && result.speciesConfidence !== undefined && (
                <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${confBadge(result.speciesConfidence)}`}>
                  {t('flowerIntel.speciesConf', 'Species Confidence')}: {result.speciesConfidence}%
                </span>
              )}
              <button
                type="button"
                onClick={handleSpeak}
                className="px-3 py-1.5 rounded-xl bg-[#E8F5E9] text-[#1B4332] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {speaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{speaking ? t('common.stop', 'Stop') : t('flowerIntel.listenGuide', 'Listen')}</span>
              </button>
            </div>
          </div>

          {result.varietyGuess ? (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0" />
              <span>
                <strong>{t('flowerIntel.possibleVariety', 'Possible Variety')}:</strong> {result.varietyGuess}
                {result.varietyConfidence !== null ? ` (${result.varietyConfidence}%)` : ''}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-700 flex items-center gap-2">
              <Info className="w-4 h-4 text-gray-500 shrink-0" />
              <span>{t('flowerIntel.varietyUncertainNote', 'Exact cultivar/variety cannot be reliably confirmed from these photo(s) alone.')}</span>
            </div>
          )}

          {result.regionalNames && Object.values(result.regionalNames).some(Boolean) && (
            <div className="flex flex-wrap gap-2 text-[11px] text-gray-700">
              {Object.entries(result.regionalNames).filter(([, v]) => Boolean(v)).map(([k, v]) => (
                <span key={k} className="px-2.5 py-1 rounded-lg bg-gray-50 border border-gray-100">
                  <strong className="uppercase">{k}:</strong> {v}
                </span>
              ))}
            </div>
          )}

          {result.explanation && (
            <div className="p-4 rounded-2xl bg-[#F8FFF5] border border-[#E5E7EB] text-sm text-[#1B4332] leading-relaxed">
              {result.explanation}
            </div>
          )}

          {Array.isArray(result.alternatives) && result.alternatives.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#5F6F52]">
                {t('flowerIntel.alternatives', 'Alternative Possibilities')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {result.alternatives.map((alt, i) => (
                  <div key={i} className="p-3 rounded-xl border border-gray-200 bg-gray-50 text-xs">
                    <p className="font-bold text-[#1B4332]">{alt.name}</p>
                    {alt.scientificName && <p className="italic text-[11px] text-gray-500">{alt.scientificName}</p>}
                    {alt.confidence !== undefined && alt.confidence !== null && (
                      <span className="text-[11px] font-bold text-[#2E7D32]">{alt.confidence}%</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[11px] text-gray-500 border-t border-gray-100 pt-3">
            {t('flowerIntel.aiAccuracyDisclaimer', 'AI identification is an advisory estimate, not a laboratory/botanical certification. Model:')} {result.modelUsed || 'Gemini'}
          </p>

          {/* Action Links */}
          <div className="flex flex-wrap gap-2.5">
            <Link
              to={`/flower-intelligence/diagnose?plant=${encodeURIComponent(result.flowerName || '')}&cropId=${encodeURIComponent(result.matchedCrop?.id || '')}&identId=${encodeURIComponent(identId || '')}`}
              className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Stethoscope className="w-4 h-4" />
              <span>{t('flowerIntel.checkPlantHealth', 'Check Health / Disease')}</span>
            </Link>
            {result.matchedCrop?.slug && (
              <Link
                to={`/flower-intelligence/guides/${result.matchedCrop.slug}`}
                className="px-4 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-extrabold inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t('flowerIntel.viewGuide', 'View Cultivation Guide')}</span>
              </Link>
            )}
            <Link
              to={`/flower-intelligence/calculator?cropId=${encodeURIComponent(result.matchedCrop?.id || '')}`}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#C8E6C9] text-[#1B4332] hover:bg-[#E8F5E9] text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <Calculator className="w-4 h-4" />
              <span>{t('flowerIntel.openCalculator', 'Fertilizer Calculator')}</span>
            </Link>
            {identId && (
              <button
                type="button"
                onClick={() => setShowCorrection(prev => !prev)}
                className="px-4 py-2.5 rounded-xl bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>{t('flowerIntel.suggestCorrection', 'Wrong? Correct Name')}</span>
              </button>
            )}
          </div>

          {corrMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
              {corrMsg}
            </div>
          )}

          {showCorrection && (
            <form onSubmit={handleSaveCorrection} className="p-4 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col gap-3">
              <h4 className="text-xs font-extrabold text-[#1B4332]">
                {t('flowerIntel.correctionHeading', 'Submit Farmer Correction')}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  type="text"
                  value={corrName}
                  onChange={(e) => setCorrName(e.target.value)}
                  placeholder={t('flowerIntel.correctedNamePlaceholder', 'Correct flower / plant name *')}
                  className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
                />
                <input
                  type="text"
                  value={corrVariety}
                  onChange={(e) => setCorrVariety(e.target.value)}
                  placeholder={t('flowerIntel.correctedVarietyPlaceholder', 'Local variety (optional)')}
                  className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
                />
              </div>
              <input
                type="text"
                value={corrNotes}
                onChange={(e) => setCorrNotes(e.target.value)}
                placeholder={t('flowerIntel.correctionNotesPlaceholder', 'Local name / observation notes (optional)')}
                className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
              />
              <button
                type="submit"
                disabled={corrBusy}
                className="px-4 py-2 rounded-xl bg-[#2E7D32] text-white text-xs font-extrabold w-fit cursor-pointer disabled:opacity-50"
              >
                {corrBusy ? t('common.loading', 'Saving...') : t('flowerIntel.saveCorrection', 'Save Correction')}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
