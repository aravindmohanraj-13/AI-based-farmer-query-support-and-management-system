import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { API_BASE_URL } from '../config/apiConfig';
import { 
  Mic, MicOff, Image as ImageIcon, Send, Sparkles, CheckCircle2, 
  AlertTriangle, ArrowRight, Volume2, VolumeX, RefreshCw, X, ShieldAlert, 
  HelpCircle, Eye, Activity, Cpu, Leaf, UserCheck, Clock
} from 'lucide-react';

export default function AskQuery() {
  const { token, user } = useAuth();
  const { t, locale } = useI18n();
  const location = useLocation();
  
  const [queryText, setQueryText] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedCrop, setSelectedCrop] = useState('');

  useEffect(() => {
    if (location?.state?.initialQuery) {
      setQueryText(location.state.initialQuery);
    }
    if (location?.state?.crop) {
      setSelectedCrop(location.state.crop);
    }
  }, [location?.state]);
  
  // Real Audio MediaRecorder State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [pipelineStatus, setPipelineStatus] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const streamRef = useRef(null);

  // Audio Playback
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioPlayerRef = useRef(null);

  // Response State
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [aiAvailable, setAiAvailable] = useState(true);
  const [conversationHistory, setConversationHistory] = useState([]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversationHistory]);

  useEffect(() => {
    const checkAiHealth = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/ai/health`);
        if (res.ok) {
          const data = await res.json();
          setAiAvailable(Boolean(data.available));
          if (!data.available) {
            setErrorMessage('OpenAI API key is not configured. Add OPENAI_API_KEY to backend environment (.env file).');
          } else {
            setErrorMessage('');
          }
        }
      } catch (err) {
        console.warn('AI health check notice:', err);
      }
    };
    checkAiHealth();

    return () => {
      stopRecordingCleanup();
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, []);

  const stopRecordingCleanup = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setErrorMessage('');
    setResult(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/wav')) {
        mimeType = 'audio/wav';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstart = () => {
        setIsRecording(true);
        setPipelineStatus('listening');
        setRecordingSeconds(0);
        recordingTimerRef.current = setInterval(() => {
          setRecordingSeconds(prev => prev + 1);
        }, 1000);
      };

      mediaRecorder.onstop = async () => {
        stopRecordingCleanup();
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        
        if (audioBlob.size < 500) {
          setErrorMessage('No speech was detected. Please try speaking again.');
          setPipelineStatus('');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = reader.result;
          await processVoiceAndMultimodalQuery(base64Audio, mimeType);
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start(250);
    } catch (err) {
      console.error('Microphone access failed:', err);
      setErrorMessage('Microphone access denied. Please enable microphone permissions in your browser.');
      stopRecordingCleanup();
      setPipelineStatus('');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      setPipelineStatus('transcribing');
      mediaRecorderRef.current.stop();
    }
  };

  const processVoiceAndMultimodalQuery = async (base64Audio, audioMimeType) => {
    setSubmitting(true);
    setPipelineStatus('transcribing');
    setErrorMessage('');
    setResult(null);

    try {
      const payload = {
        audio: base64Audio,
        audioMimeType,
        query: queryText.trim(),
        text: queryText.trim(),
        image: imagePreview || null,
        crop: selectedCrop || user?.primaryCrop || '',
        language: locale || 'en',
        conversationHistory
      };

      const response = await api.submitQuery(payload, token);

      if (response && response.success) {
        setResult(response);
        setConversationHistory(prev => [
          ...prev.slice(-10),
          { role: 'user', content: queryText || 'Voice Query' },
          { role: 'assistant', content: response.answer || response.solution }
        ]);
        setQueryText('');
        clearImage();

        if (response.audioData) {
          playAudioResponse(response.audioData, response.audioMimeType);
        }
      } else {
        setResult(null);
        setErrorMessage(response.message || response.error || 'AI service unavailable. Please check your OpenAI configuration.');
      }
    } catch (err) {
      console.error('Submit voice query error:', err);
      setResult(null);
      setErrorMessage('Unable to contact the AI service. Please verify backend server status.');
    } finally {
      setSubmitting(false);
      setPipelineStatus('');
    }
  };

  const handleTextSubmit = async (e) => {
    if (e) e.preventDefault();
    if ((!queryText.trim() && !imagePreview) || submitting) return;

    setSubmitting(true);
    setErrorMessage('');
    setResult(null);
    setPipelineStatus('analyzing');

    try {
      const payload = {
        query: queryText.trim(),
        text: queryText.trim(),
        image: imagePreview || null,
        crop: selectedCrop || user?.primaryCrop || '',
        language: locale || 'en',
        conversationHistory
      };

      const response = await api.submitQuery(payload, token);

      if (response && response.success) {
        setResult(response);
        setConversationHistory(prev => [
          ...prev.slice(-10),
          { role: 'user', content: queryText },
          { role: 'assistant', content: response.answer || response.solution }
        ]);
        setQueryText('');
        clearImage();

        if (response.audioData) {
          playAudioResponse(response.audioData, response.audioMimeType);
        }
      } else {
        setResult(null);
        if (response.error === 'AI_QUOTA_EXCEEDED' || (response.message && (response.message.includes('usage limit') || response.message.includes('Unavailable')))) {
          setErrorMessage('AI Advisory Temporarily Unavailable. Our AI advisory service is temporarily unavailable. Please try again later.');
        } else {
          setErrorMessage(response.message || response.error || 'AI advisory is temporarily unavailable. Please try again later.');
        }
      }
    } catch (err) {
      console.error('Submit query error:', err);
      setResult(null);
      setErrorMessage('Unable to contact the AI service. Please verify backend server status.');
    } finally {
      setSubmitting(false);
      setPipelineStatus('');
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedImage(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  const handleClearChat = () => {
    setConversationHistory([]);
    setResult(null);
    setQueryText('');
    setErrorMessage('');
    clearImage();
  };

  const playAudioResponse = (audioBase64, mimeType = 'audio/mp3') => {
    try {
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
      const audioUrl = `data:${mimeType};base64,${audioBase64}`;
      const player = new Audio(audioUrl);
      audioPlayerRef.current = player;
      setIsPlayingAudio(true);

      player.onended = () => setIsPlayingAudio(false);
      player.onerror = () => setIsPlayingAudio(false);
      player.play().catch(e => {
        console.warn('Auto-play blocked by browser:', e);
        setIsPlayingAudio(false);
      });
    } catch (err) {
      setIsPlayingAudio(false);
    }
  };

  const speakBrowserTTS = (text, lang = 'en') => {
    if (!('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*#_`~[\]]/g, '').replace(/\n+/g, '. ').slice(0, 400);
      const utterance = new SpeechSynthesisUtterance(clean);
      const langMap = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN', te: 'te-IN', ml: 'ml-IN', kn: 'kn-IN' };
      utterance.lang = langMap[lang] || 'en-IN';
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    } catch (e) {}
  };

  const crops = ['Tomato', 'Banana', 'Paddy', 'Chilli', 'Coconut', 'Pepper', 'Cardamom', 'General Crop'];

  const getTranslatedCrop = (c) => {
    if (!c) return '';
    const k = c.toLowerCase();
    return t(`crops.${k}`) || c;
  };

  const isPendingExpert = Boolean(
    result && (
      result.status === 'PENDING_EXPERT' ||
      result.status === 'EXPERT_PENDING' ||
      result.status === 'EXPERT_ASSIGNED' ||
      result.expert_required ||
      result.expertAssignment?.assigned
    )
  );

  const expertAssignment = result?.expertAssignment || null;
  const assignedExpert = result?.assignedExpert || null;
  const dataExpertName = result?.data?.expert_name || null;
  const expertName = expertAssignment?.expertName || assignedExpert?.name || dataExpertName || null;
  const expertSpecialization = expertAssignment?.specialization || assignedExpert?.specialization || result?.data?.expertSpecialization || result?.data?.domain || result?.domain || 'Agricultural Specialist';
  const assignedAtDate = expertAssignment?.assignedAt || assignedExpert?.assignedAt || result?.data?.updatedAt || result?.data?.createdAt || null;
  const isExpertAssigned = Boolean(
    (expertAssignment && expertAssignment.assigned && expertAssignment.expertName) ||
    (expertName && (expertAssignment?.status === 'EXPERT_ASSIGNED' || result?.status === 'EXPERT_ASSIGNED' || assignedExpert?.status === 'EXPERT_ASSIGNED' || result?.data?.expert_id))
  );

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 flex flex-col gap-8 font-sans">
      
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-green-100 border border-green-200 flex items-center justify-center text-green-800 shadow-sm">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
              {t('advisory.title')}
            </h1>
            <p className="text-xs md:text-sm text-gray-500 font-medium">
              {t('advisory.subtitle')}
            </p>
          </div>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs md:text-sm font-semibold flex items-center gap-3 shadow-sm animate-shake">
          <AlertTriangle className="w-5 h-5 shrink-0 text-red-600" />
          <div className="flex flex-col gap-0.5">
            <span className="font-bold text-red-950">{t('advisory.aiAlert')}</span>
            <span>{errorMessage}</span>
          </div>
          <button onClick={() => setErrorMessage('')} className="ml-auto text-red-500 hover:text-red-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Input Panel */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-lg p-6 md:p-8 flex flex-col gap-6 relative">
        
        {/* Crop Selection & Input Modality Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('advisory.targetCrop')}</label>
              <select
                value={selectedCrop}
                onChange={e => setSelectedCrop(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500/20"
              >
                <option value="">{t('advisory.autoDetectCrop')}</option>
                {crops.map(c => <option key={c} value={c}>{getTranslatedCrop(c)}</option>)}
              </select>
            </div>
            
            {conversationHistory.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                className="px-3 py-1.5 rounded-xl border border-red-200 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
              >
                {t('advisory.clearChat')}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-gray-500">
            <span className="flex items-center gap-1"><Mic className="w-3.5 h-3.5 text-green-700" /> {t('advisory.voiceInput')}</span>
            <span>•</span>
            <span className="flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5 text-green-700" /> {t('advisory.photoUpload')}</span>
          </div>
        </div>

        {/* Chat History Messages Container */}
        {conversationHistory.length > 0 && (
          <div className="flex flex-col gap-4 max-h-[350px] overflow-y-auto p-4 bg-gray-50/50 rounded-2xl border border-gray-100 shadow-inner">
            {conversationHistory.map((msg, index) => (
              <div
                key={index}
                className={`flex flex-col max-w-[85%] ${
                  msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <span className="text-[10px] font-extrabold text-gray-400 uppercase mb-1 tracking-wider">
                  {msg.role === 'user' ? t('advisory.you') : t('advisory.aiName')}
                </span>
                <div
                  className={`p-3.5 rounded-2xl text-xs md:text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-green-700 text-white font-semibold rounded-tr-none shadow-sm'
                      : 'bg-white text-gray-900 border border-gray-200 rounded-tl-none shadow-sm'
                  }`}
                >
                  <p className="whitespace-pre-line">{msg.content}</p>
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
        )}

        {/* Image Preview Thumbnail (if uploaded) */}
        {imagePreview && (
          <div className="relative self-start rounded-2xl border-2 border-green-300 p-1.5 bg-green-50/50 shadow-sm flex items-center gap-3 animate-in fade-in duration-200">
            <img src={imagePreview} alt="Crop sample" className="w-20 h-20 object-cover rounded-xl" />
            <div className="pr-4">
              <span className="text-xs font-bold text-green-900 block">{t('advisory.photoAttached', 'Plant Photo Attached')}</span>
              <span className="text-[11px] text-green-700 block">{t('advisory.visionAnalysis', 'Live Vision Analysis')}</span>
            </div>
            <button
              type="button"
              onClick={clearImage}
              className="absolute -top-2 -right-2 p-1 bg-red-600 hover:bg-red-700 text-white rounded-full shadow-md"
              title={t('common.delete', 'Remove image')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Live Audio Recording Waveform Indicator */}
        {isRecording && (
          <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 flex items-center justify-between animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-red-600 animate-ping" />
              <div>
                <span className="text-xs font-black text-red-900 uppercase tracking-wider block">
                  {t('advisory.listening')}
                </span>
                <span className="text-[11px] text-red-700">
                  {t('advisory.listeningDesc')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-mono font-bold text-red-800 text-sm">{recordingSeconds}s</span>
              <button
                type="button"
                onClick={stopRecording}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5"
              >
                <MicOff className="w-4 h-4" /> {t('advisory.stopRecording')}
              </button>
            </div>
          </div>
        )}

        {/* Pipeline Processing Indicator */}
        {submitting && (
          <div className="p-4 rounded-2xl bg-green-50 border border-green-200 flex items-center gap-3 text-green-900 text-xs font-bold animate-pulse">
            <RefreshCw className="w-5 h-5 animate-spin text-green-700 shrink-0" />
            <span>
              {pipelineStatus === 'transcribing' && (t('advisory.transcribing') || 'Transcribing speech...')}
              {pipelineStatus === 'analyzing' && (t('advisory.analyzing') || 'Generating agricultural response from AI...')}
              {!pipelineStatus && (t('advisory.processing') || 'Processing query...')}
            </span>
          </div>
        )}

        {/* Query Input Box */}
        <form onSubmit={handleTextSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <textarea
              rows={3}
              value={queryText}
              onChange={e => setQueryText(e.target.value)}
              placeholder={t('advisory.placeholder')}
              disabled={isRecording || submitting}
              className="w-full p-4 rounded-2xl border border-gray-200 bg-gray-50/50 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-green-600 focus:bg-white focus:ring-4 focus:ring-green-500/10 text-xs md:text-sm font-medium transition-all resize-none shadow-inner"
            />
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startRecording}
                  disabled={submitting}
                  className="px-4 py-2.5 rounded-xl font-bold text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 shadow-sm flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  title="Record Voice Query"
                >
                  <Mic className="w-4 h-4 text-red-600" />
                  <span>{t('advisory.speakQuery')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-4 py-2.5 rounded-xl font-bold text-xs bg-red-600 text-white shadow-md flex items-center gap-2 animate-bounce cursor-pointer"
                >
                  <MicOff className="w-4 h-4" />
                  <span>{t('advisory.stopRecording')}</span>
                </button>
              )}

              <label className="px-4 py-2.5 rounded-xl font-bold text-xs bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 shadow-sm flex items-center gap-2 transition-all cursor-pointer">
                <ImageIcon className="w-4 h-4 text-green-700" />
                <span>{imagePreview ? t('common.edit', 'Change Photo') : t('advisory.uploadPhoto')}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={submitting}
                  className="hidden"
                />
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting || (!queryText.trim() && !imagePreview) || isRecording}
              className="px-6 py-2.5 rounded-xl font-extrabold text-xs text-white bg-green-700 hover:bg-green-800 shadow-md transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>{submitting ? t('advisory.submitting') : t('advisory.submitQuery')}</span>
            </button>
          </div>
        </form>
      </div>

      {/* AI Advisory Response Output Card (Sections 5 & 15) */}
      {result && (
        <div className="bg-white rounded-3xl border border-green-200 shadow-xl p-6 md:p-8 flex flex-col gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
          
          {/* Card Header & Status Badges */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-green-100 border border-green-200 flex items-center justify-center text-green-800 shadow-inner">
                {isPendingExpert ? <Clock className="w-6 h-6 text-amber-600" /> : <CheckCircle2 className="w-6 h-6 text-green-700" />}
              </div>
              <div>
                <h3 className="text-lg md:text-xl font-extrabold text-gray-900 tracking-tight">
                  {t('advisory.responseHeader')}
                </h3>
                <p className="text-xs text-gray-500 font-semibold flex items-center gap-2 flex-wrap">
                  <Cpu className="w-3.5 h-3.5 text-green-600 inline" />
                  {result.offlineQueued ? (
                    <span className="text-amber-700 font-bold">Offline Queue Mode — Saved locally and will sync when online</span>
                  ) : result.isFallback || result.diagnostics?.isFallback ? (
                    <span className="text-amber-700 font-bold">
                      Fallback Advisory ({result.diagnostics?.provider || 'Local Knowledge Engine'}) — External AI unavailable
                    </span>
                  ) : (
                    <span>Powered by {result.diagnostics?.provider || 'OpenAI'} ({result.diagnostics?.model || 'GPT-4o-mini'})</span>
                  )}
                </p>
              </div>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2">
              {result.domain && (
                <span className="px-3 py-1 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 text-xs font-extrabold">
                  {t('advisory.domain')}: {result.domain}
                </span>
              )}
              {result.complexity && (
                <span className="px-3 py-1 rounded-lg bg-purple-50 text-purple-900 border border-purple-200 text-xs font-extrabold">
                  {t('advisory.complexity')}: {result.complexity}
                </span>
              )}
              {result.confidence !== undefined && (
                <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-950 font-mono text-xs font-extrabold border border-emerald-300">
                  {t('advisory.confidence')}: {typeof result.confidence === 'number' ? (result.confidence > 1 ? result.confidence : Math.round(result.confidence * 100)) : 90}%
                </span>
              )}
            </div>
          </div>

          {/* Pending Expert Escalation Banner */}
          {isPendingExpert && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-6 h-6 text-amber-600 shrink-0" />
                <div>
                  <span className="text-xs font-black text-amber-950 uppercase tracking-wider block">
                    {t('advisory.status')}: {t('advisory.expertReview')}
                  </span>
                  <span className="text-xs text-amber-900 font-medium">
                    {t('advisory.expertPendingBanner')}
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 rounded-xl bg-amber-200 text-amber-950 text-xs font-extrabold shrink-0">
                {t('advisory.expertRequired')}: {t('common.yes', 'Yes')}
              </span>
            </div>
          )}

          {/* Assigned Expert / Expert Assignment Card (Sections 9, 10, 11) */}
          {isPendingExpert && (
            isExpertAssigned ? (
              <div className="p-5 rounded-2xl bg-emerald-50/80 border border-emerald-300 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
                <div className="flex items-start md:items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-800 shadow-inner shrink-0">
                    <UserCheck className="w-6 h-6 text-emerald-700" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] font-black text-emerald-950 uppercase tracking-widest block">
                      {t('advisory.assignedExpert')}
                    </span>
                    <h4 className="text-base font-extrabold text-gray-900 leading-tight">
                      {expertName}
                    </h4>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-600 font-medium">
                      <span>
                        {t('advisory.specialization')}: <strong className="font-bold text-emerald-950">{expertSpecialization}</strong>
                      </span>
                      {assignedAtDate && (
                        <span className="text-gray-500 font-mono text-[11px]">
                          {t('advisory.assignedAt')}: {formatDateTime(assignedAtDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 self-start md:self-auto">
                  <span className="px-3.5 py-1.5 rounded-xl bg-emerald-200/90 text-emerald-950 text-xs font-extrabold border border-emerald-300 flex items-center gap-1.5 shadow-xs">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-800" />
                    {t('advisory.status')}: {t('advisory.statusExpertAssigned')}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 flex flex-col gap-2 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                    <span className="text-xs font-black text-amber-950 uppercase tracking-wider">
                      {t('advisory.expertRequired')}
                    </span>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-amber-200/80 text-amber-950 text-xs font-extrabold border border-amber-300">
                    {t('advisory.status')}: {t('advisory.waitingAssignment')}
                  </span>
                </div>
                <p className="text-xs text-amber-900 font-medium leading-relaxed">
                  {t('advisory.expertQueueNotice')}
                </p>
              </div>
            )
          )}

          {/* Structured Output Grid */}
          <div className="flex flex-col gap-5 text-xs md:text-sm font-medium">
            
            {/* Problem */}
            {result.problem && (
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-100 flex flex-col gap-1">
                <span className="text-xs font-black text-gray-500 uppercase tracking-wider">{t('advisory.problem')}:</span>
                <p className="text-gray-900 font-semibold">{result.problem}</p>
              </div>
            )}

            {/* Reason */}
            {result.reason && (
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 flex flex-col gap-1">
                <span className="text-xs font-black text-blue-900 uppercase tracking-wider">{t('advisory.reason')}:</span>
                <p className="text-blue-950 leading-relaxed">{result.reason}</p>
              </div>
            )}

            {/* Solution / Main Answer */}
            {(result.solution || result.answer || result.responseText) && (
              <div className="p-5 rounded-2xl bg-gradient-to-br from-green-50/80 via-emerald-50/50 to-white border border-green-200 flex flex-col gap-2 shadow-sm">
                <span className="text-xs font-black text-green-950 uppercase tracking-wider">{t('advisory.solution')}:</span>
                <p className="text-gray-900 leading-relaxed text-sm md:text-base whitespace-pre-line font-medium">
                  {result.solution || result.answer || result.responseText}
                </p>
              </div>
            )}

            {/* Steps List */}
            {Array.isArray(result.steps) && result.steps.length > 0 && (
              <div className="p-5 rounded-2xl bg-white border border-gray-200 flex flex-col gap-2 shadow-sm">
                <span className="text-xs font-black text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-green-700" />
                  {t('advisory.steps')}:
                </span>
                <ol className="flex flex-col gap-2 pl-4 list-decimal text-gray-800">
                  {result.steps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">{step}</li>
                  ))}
                </ol>
              </div>
            )}

            {/* Prevention */}
            {result.prevention && (
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex flex-col gap-1">
                <span className="text-xs font-black text-emerald-950 uppercase tracking-wider">{t('advisory.prevention')}:</span>
                <p className="text-emerald-950 leading-relaxed">{result.prevention}</p>
              </div>
            )}

            {/* Expert Required Footer Status */}
            <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-bold text-gray-500">
              <span>{t('advisory.expertRequired')}: <strong className={isPendingExpert ? 'text-amber-700' : 'text-green-700'}>{isPendingExpert ? t('common.yes', 'Yes') : t('common.no', 'No')}</strong></span>
              {result.crop && <span>{t('prices.crop', 'Crop')}: {getTranslatedCrop(result.crop)}</span>}
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
