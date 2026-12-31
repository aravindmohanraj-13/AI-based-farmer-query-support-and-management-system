import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { api } from '../services/api';
import { API_BASE_URL } from '../config/apiConfig';
import { 
  Mic, MicOff, Camera, Image as ImageIcon, Send, Sparkles, CheckCircle2, 
  AlertTriangle, ArrowRight, Volume2, VolumeX, RefreshCw, X, ShieldAlert, 
  HelpCircle, Eye, Activity, Cpu, Leaf, UserCheck, Clock
} from 'lucide-react';

const VOICE_LANGUAGES = [
  { code: 'auto', label: 'Auto-Detect', bcp47: 'en-IN' },
  { code: 'ta', label: 'தமிழ் (Tamil)', bcp47: 'ta-IN' },
  { code: 'en', label: 'English (India)', bcp47: 'en-IN' },
  { code: 'hi', label: 'हिन्दी (Hindi)', bcp47: 'hi-IN' },
  { code: 'te', label: 'తెలుగు (Telugu)', bcp47: 'te-IN' },
  { code: 'kn', label: 'ಕನ್ನಡ (Kannada)', bcp47: 'kn-IN' },
  { code: 'ml', label: 'മലയാളം (Malayalam)', bcp47: 'ml-IN' },
  { code: 'mr', label: 'मराठी (Marathi)', bcp47: 'mr-IN' },
  { code: 'bn', label: 'বাংলা (Bengali)', bcp47: 'bn-IN' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)', bcp47: 'gu-IN' },
  { code: 'pa', label: 'ਪੰਜਾਬੀ (Punjabi)', bcp47: 'pa-IN' },
  { code: 'ur', label: 'اردو (Urdu)', bcp47: 'ur-IN' }
];

const TTS_VOICES = [
  { id: 'alloy', label: 'Balanced' },
  { id: 'nova', label: 'Warm Female' },
  { id: 'shimmer', label: 'Clear Female' },
  { id: 'echo', label: 'Clear Male' },
  { id: 'fable', label: 'Expressive' },
  { id: 'onyx', label: 'Deep Male' }
];

const MAX_RECORDING_SECONDS = 60;

function getBcp47ForLang(code = 'en') {
  const clean = String(code || '').toLowerCase().split(/[-_]/)[0];
  const found = VOICE_LANGUAGES.find(l => l.code === clean && l.code !== 'auto');
  return found ? found.bcp47 : 'en-IN';
}

function getLangLabel(code = 'en') {
  const clean = String(code || '').toLowerCase().split(/[-_]/)[0];
  const found = VOICE_LANGUAGES.find(l => l.code === clean);
  return found ? found.label : String(code || 'English').toUpperCase();
}

function detectScriptLanguage(text = '', fallbackLang = 'en') {
  if (!text || typeof text !== 'string') return fallbackLang === 'auto' ? 'en' : (fallbackLang || 'en');
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  if (/[\u0600-\u06FF]/.test(text)) return 'ur';
  if (/[\u0900-\u097F]/.test(text)) return fallbackLang === 'mr' ? 'mr' : 'hi';
  return fallbackLang === 'auto' ? 'en' : (fallbackLang || 'en');
}

function cleanTextForSpeech(text = '') {
  return String(text || '')
    .replace(/[*#_`~[\]]/g, '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickBestBrowserVoice(bcp47 = 'en-IN') {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  if (!voices.length) return null;
  const target = bcp47.toLowerCase();
  const shortCode = target.split('-')[0];
  return (
    voices.find(v => v.lang?.toLowerCase() === target) ||
    voices.find(v => v.lang?.toLowerCase().startsWith(shortCode)) ||
    null
  );
}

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
  
  // Voice Language & TTS Settings
  const [voiceLang, setVoiceLang] = useState(() => {
    const cleanLocale = String(locale || 'auto').toLowerCase().split(/[-_]/)[0];
    return VOICE_LANGUAGES.some(l => l.code === cleanLocale) ? cleanLocale : 'auto';
  });
  const [ttsVoice, setTtsVoice] = useState('alloy');
  const [voiceTranscriptNotice, setVoiceTranscriptNotice] = useState('');
  const [voiceInfoNotice, setVoiceInfoNotice] = useState('');
  const [lastSpokenLang, setLastSpokenLang] = useState('');

  // Audio Recording State (OpenAI Whisper-1 + Browser SpeechRecognition fallback)
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState(''); // 'server' | 'browser'
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [pipelineStatus, setPipelineStatus] = useState('');
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const streamRef = useRef(null);
  const speechRecRef = useRef(null);
  const queryInputRef = useRef(null);

  // Audio Playback State (per-message speaker buttons)
  const [playingKey, setPlayingKey] = useState(null);
  const [loadingTtsKey, setLoadingTtsKey] = useState(null);
  const audioPlayerRef = useRef(null);
  const ttsBackendUnavailableRef = useRef(false);

  // Response State
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [aiAvailable, setAiAvailable] = useState(true);
  const [conversationHistory, setConversationHistory] = useState([]);
  const chatEndRef = useRef(null);

  const supportsBrowserSTT = typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const supportsBrowserTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;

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
            setErrorMessage('AI assistant is temporarily unavailable. Please try again later.');
          } else {
            setErrorMessage('');
          }
        }
      } catch (err) {
        console.warn('AI health check notice:', err);
      }
    };
    checkAiHealth();

    if (supportsBrowserTTS) {
      window.speechSynthesis.getVoices();
    }

    return () => {
      stopRecordingCleanup();
      stopAllAudioPlayback();
    };
  }, []);

  const stopRecordingCleanup = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.onresult = null;
        speechRecRef.current.onerror = null;
        speechRecRef.current.onend = null;
        speechRecRef.current.stop();
      } catch (e) {}
      speechRecRef.current = null;
    }
    setIsRecording(false);
    setRecordingMode('');
  };

  const stopAllAudioPlayback = () => {
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.src = '';
      } catch (e) {}
      audioPlayerRef.current = null;
    }
    if (supportsBrowserTTS) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    setPlayingKey(null);
    setLoadingTtsKey(null);
  };

  const handleMicPermissionError = (err) => {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
      setErrorMessage('Microphone permission was denied. Please allow microphone access in your browser settings and try again.');
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      setErrorMessage('No microphone was found on this device. Please connect a microphone or type your question.');
    } else if (name === 'NotReadableError' || name === 'TrackStartError') {
      setErrorMessage('Your microphone is currently being used by another app. Close it and try again.');
    } else {
      setErrorMessage('Unable to start voice recording. Please check microphone permissions or type your question.');
    }
  };

  const applyRecognizedTranscript = (text, detectedLang = '', sourceLabel = 'Speech') => {
    const clean = String(text || '').trim();
    if (!clean) {
      setErrorMessage('No speech was detected. Please speak clearly and try again.');
      return;
    }
    setQueryText(prev => (prev.trim() ? `${prev.trim()} ${clean}` : clean));
    const effectiveLang = detectedLang || detectScriptLanguage(clean, voiceLang === 'auto' ? (locale || 'en') : voiceLang);
    setLastSpokenLang(effectiveLang);
    setVoiceTranscriptNotice(`${sourceLabel} recognized (${getLangLabel(effectiveLang)}). Please review or edit your question below, then tap Submit.`);
    setErrorMessage('');
    setTimeout(() => {
      queryInputRef.current?.focus();
    }, 50);
  };

  const startBrowserSpeechRecognition = () => {
    if (!supportsBrowserSTT) {
      setErrorMessage('Browser live dictation is not supported in this browser. Please try Chrome or Edge, or type your question.');
      return;
    }
    setErrorMessage('');
    setVoiceInfoNotice('');
    setVoiceTranscriptNotice('');

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      const targetLang = voiceLang === 'auto' ? (locale && locale !== 'auto' ? locale : 'en') : voiceLang;
      recognition.lang = getBcp47ForLang(targetLang);
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      let collectedText = '';

      recognition.onstart = () => {
        speechRecRef.current = recognition;
        setIsRecording(true);
        setRecordingMode('browser');
        setPipelineStatus('listening');
        setRecordingSeconds(0);
        recordingTimerRef.current = setInterval(() => {
          setRecordingSeconds(prev => {
            if (prev + 1 >= MAX_RECORDING_SECONDS) {
              try { recognition.stop(); } catch (e) {}
            }
            return prev + 1;
          });
        }, 1000);
      };

      recognition.onresult = (event) => {
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            const segment = event.results[i][0]?.transcript || '';
            collectedText = `${collectedText} ${segment}`.trim();
          }
        }
      };

      recognition.onerror = (event) => {
        const code = event?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMessage('Microphone permission was denied. Please allow microphone access in your browser settings.');
        } else if (code === 'no-speech') {
          setErrorMessage('No speech was detected. Please speak clearly into your microphone and try again.');
        } else if (code === 'audio-capture') {
          setErrorMessage('No microphone was found on this device.');
        } else if (code !== 'aborted') {
          setErrorMessage('Browser speech recognition encountered an error. Please try again or type your question.');
        }
        stopRecordingCleanup();
        setPipelineStatus('');
      };

      recognition.onend = () => {
        stopRecordingCleanup();
        setPipelineStatus('');
        if (collectedText.trim()) {
          applyRecognizedTranscript(collectedText.trim(), targetLang, 'Browser voice dictation');
        }
      };

      recognition.start();
    } catch (err) {
      handleMicPermissionError(err);
      stopRecordingCleanup();
      setPipelineStatus('');
    }
  };

  const transcribeRecordedAudio = async (base64Audio, audioMimeType) => {
    setTranscribing(true);
    setPipelineStatus('transcribing');
    setErrorMessage('');
    setVoiceInfoNotice('');

    try {
      const response = await api.speechToText(base64Audio, voiceLang, audioMimeType, token);

      if (response && response.success && response.text) {
        applyRecognizedTranscript(response.text, response.language, 'Whisper AI');
      } else {
        const serverMsg = response?.error || response?.message || 'Speech recognition failed. Please try again.';
        setErrorMessage(
          supportsBrowserSTT
            ? `${serverMsg} You can also tap "Browser Mic" to dictate directly.`
            : serverMsg
        );
      }
    } catch (err) {
      console.error('Speech-to-text error:', err);
      setErrorMessage(
        supportsBrowserSTT
          ? 'Unable to reach speech recognition service. Please try "Browser Mic" or type your question.'
          : 'Unable to reach speech recognition service. Please try again.'
      );
    } finally {
      setTranscribing(false);
      setPipelineStatus('');
    }
  };

  const startRecording = async () => {
    if (submitting || transcribing) return;
    stopAllAudioPlayback();
    setErrorMessage('');
    setVoiceInfoNotice('');
    setVoiceTranscriptNotice('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      if (supportsBrowserSTT) {
        startBrowserSpeechRecognition();
      } else {
        setErrorMessage('Voice recording is not supported on this browser. Please use Chrome, Edge, or Safari, or type your question.');
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
        mimeType = 'audio/ogg;codecs=opus';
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
        setRecordingMode('server');
        setPipelineStatus('listening');
        setRecordingSeconds(0);
        recordingTimerRef.current = setInterval(() => {
          setRecordingSeconds(prev => {
            if (prev + 1 >= MAX_RECORDING_SECONDS) {
              if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
                mediaRecorderRef.current.stop();
              }
            }
            return prev + 1;
          });
        }, 1000);
      };

      mediaRecorder.onstop = () => {
        const chunks = audioChunksRef.current;
        stopRecordingCleanup();
        const audioBlob = new Blob(chunks, { type: mimeType });
        
        if (audioBlob.size < 500) {
          setErrorMessage('No speech was detected. Please speak clearly and try again.');
          setPipelineStatus('');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Audio = reader.result;
          await transcribeRecordedAudio(base64Audio, mimeType);
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start(250);
    } catch (err) {
      console.error('Microphone access failed:', err);
      handleMicPermissionError(err);
      stopRecordingCleanup();
      setPipelineStatus('');
    }
  };

  const stopRecording = () => {
    if (recordingMode === 'browser' && speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch (e) {
        stopRecordingCleanup();
        setPipelineStatus('');
      }
      return;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      setPipelineStatus('transcribing');
      mediaRecorderRef.current.stop();
    }
  };

  const handleTextSubmit = async (e) => {
    if (e) e.preventDefault();
    if ((!queryText.trim() && !imagePreview) || submitting || transcribing) return;

    stopAllAudioPlayback();
    setSubmitting(true);
    setErrorMessage('');
    setVoiceInfoNotice('');
    setVoiceTranscriptNotice('');
    setResult(null);
    setPipelineStatus('analyzing');

    const submittedText = queryText.trim();
    const detectedInputLang = detectScriptLanguage(
      submittedText,
      lastSpokenLang || (voiceLang !== 'auto' ? voiceLang : (locale || 'en'))
    );

    try {
      const payload = {
        query: submittedText,
        text: submittedText,
        image: imagePreview || null,
        crop: selectedCrop || user?.primaryCrop || '',
        language: detectedInputLang || locale || 'en',
        conversationHistory: conversationHistory.map(({ role, content }) => ({ role, content }))
      };

      const response = await api.submitQuery(payload, token);

      if (response && response.success) {
        const answerText = response.answer || response.solution || response.responseText || '';
        const answerLang = detectScriptLanguage(answerText, detectedInputLang);
        setResult({ ...response, _detectedLanguage: answerLang });
        setConversationHistory(prev => [
          ...prev.slice(-10),
          { role: 'user', content: submittedText || 'Crop Image Query', language: detectedInputLang },
          { role: 'assistant', content: answerText, language: answerLang }
        ]);
        setQueryText('');
        setLastSpokenLang('');
        clearImage();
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

  const compressImageToDataUrl = (file, maxDimension = 1280, quality = 0.82) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.onload = () => {
        const img = new window.Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          try {
            let { width, height } = img;
            if (width > maxDimension || height > maxDimension) {
              const ratio = Math.min(maxDimension / width, maxDimension / height);
              width = Math.round(width * ratio);
              height = Math.round(height * ratio);
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              resolve(reader.result);
              return;
            }
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          } catch {
            resolve(reader.result);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    // Reset input so re-selecting or retaking a photo triggers onChange reliably
    e.target.value = '';
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) {
      setErrorMessage('Please select or capture a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    setErrorMessage('');
    setSelectedImage(file);
    try {
      const compressedDataUrl = await compressImageToDataUrl(file);
      setImagePreview(compressedDataUrl);
    } catch {
      setErrorMessage('Unable to process the selected image. Please try another photo.');
    }
  };

  const clearImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
  };

  const handleClearChat = () => {
    stopAllAudioPlayback();
    setConversationHistory([]);
    setResult(null);
    setQueryText('');
    setErrorMessage('');
    setVoiceTranscriptNotice('');
    setVoiceInfoNotice('');
    setLastSpokenLang('');
    clearImage();
  };

  const speakWithBrowserTTS = (text, langCode = 'en', key = 'result') => {
    if (!supportsBrowserTTS) {
      setVoiceInfoNotice('Text-to-speech playback is not supported in this browser.');
      setPlayingKey(null);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const bcp47 = getBcp47ForLang(langCode);
      const clean = cleanTextForSpeech(text).slice(0, 1200);
      if (!clean) {
        setPlayingKey(null);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = bcp47;
      utterance.rate = 0.94;
      const matchedVoice = pickBestBrowserVoice(bcp47);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      } else if (langCode !== 'en') {
        setVoiceInfoNotice(`Playing via browser speech (${bcp47}). Install the ${getLangLabel(langCode)} voice pack in your device settings for clearer local pronunciation if needed.`);
      }
      utterance.onend = () => setPlayingKey(null);
      utterance.onerror = () => setPlayingKey(null);
      setPlayingKey(key);
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      setPlayingKey(null);
    }
  };

  const handleSpeakAnswer = async (text, langHint = '', key = 'result') => {
    if (playingKey === key || loadingTtsKey === key) {
      stopAllAudioPlayback();
      return;
    }

    stopAllAudioPlayback();
    setVoiceInfoNotice('');

    const clean = cleanTextForSpeech(text);
    if (!clean) return;

    const targetLang = detectScriptLanguage(
      clean,
      langHint || (voiceLang !== 'auto' ? voiceLang : (locale || 'en'))
    );

    // If backend TTS already returned 503 in this session, skip straight to browser SpeechSynthesis
    if (ttsBackendUnavailableRef.current) {
      speakWithBrowserTTS(clean, targetLang, key);
      return;
    }

    setLoadingTtsKey(key);
    try {
      const ttsRes = await api.textToSpeech(clean, targetLang, ttsVoice, token);
      if (ttsRes && ttsRes.success && ttsRes.audioBase64) {
        const audioUrl = `data:${ttsRes.mimeType || 'audio/mp3'};base64,${ttsRes.audioBase64}`;
        const player = new Audio(audioUrl);
        audioPlayerRef.current = player;
        setLoadingTtsKey(null);
        setPlayingKey(key);

        player.onended = () => {
          setPlayingKey(null);
          audioPlayerRef.current = null;
        };
        player.onerror = () => {
          audioPlayerRef.current = null;
          speakWithBrowserTTS(clean, targetLang, key);
        };
        player.play().catch(() => {
          audioPlayerRef.current = null;
          speakWithBrowserTTS(clean, targetLang, key);
        });
        return;
      }
      if (ttsRes && ttsRes.status === 503) {
        ttsBackendUnavailableRef.current = true;
        setVoiceInfoNotice('Using browser speech playback (cloud TTS service is currently unavailable).');
      }
    } catch (e) {
      // Fall through to browser TTS seamlessly
    }

    setLoadingTtsKey(null);
    speakWithBrowserTTS(clean, targetLang, key);
  };

  const buildResultSpeechText = (res) => {
    if (!res) return '';
    const parts = [];
    const main = res.solution || res.answer || res.responseText || '';
    if (main) parts.push(main);
    if (Array.isArray(res.steps) && res.steps.length > 0) {
      parts.push(res.steps.join('. '));
    }
    if (res.prevention) {
      parts.push(res.prevention);
    }
    return parts.join('. ');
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
    <div className="max-w-4xl mx-auto p-1 sm:p-4 md:p-8 flex flex-col gap-5 sm:gap-8 font-sans w-full min-w-0">
      
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-2xl bg-green-100 border border-green-200 flex items-center justify-center text-green-800 shadow-sm">
            <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 animate-pulse" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight leading-tight">
              {t('advisory.title')}
            </h1>
            <p className="text-xs md:text-sm text-gray-500 font-medium mt-0.5 leading-snug">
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
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 shadow-lg p-4 sm:p-6 md:p-8 flex flex-col gap-4 sm:gap-6 relative w-full min-w-0 overflow-hidden">
        
        {/* Crop Selection & Voice Language Toolbar */}
        <div className="flex flex-col gap-3 border-b border-gray-100 pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('advisory.targetCrop')}</label>
                <select
                  value={selectedCrop}
                  onChange={e => setSelectedCrop(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-800 bg-gray-50 focus:outline-none focus:ring-2 focus:ring-green-500/20 min-h-[40px]"
                >
                  <option value="">{t('advisory.autoDetectCrop')}</option>
                  {crops.map(c => <option key={c} value={c}>{getTranslatedCrop(c)}</option>)}
                </select>
              </div>

              {conversationHistory.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  className="px-3 py-2 rounded-xl border border-red-200 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 transition-colors cursor-pointer min-h-[40px]"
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

          {/* Multilingual Voice Input & Audio Playback Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-2xl bg-green-50/60 border border-green-100 w-full min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0 w-full">
              <label htmlFor="voice-lang-select" className="text-[11px] font-bold text-green-900 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-green-700 shrink-0" />
                <span>Voice Language</span>
              </label>
              <select
                id="voice-lang-select"
                value={voiceLang}
                onChange={e => setVoiceLang(e.target.value)}
                disabled={isRecording || transcribing}
                className="w-full min-w-0 flex-1 px-2.5 py-1.5 rounded-xl border border-green-200 text-xs font-bold text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 min-h-[38px]"
              >
                {VOICE_LANGUAGES.map(l => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 min-w-0 w-full">
              <label htmlFor="tts-voice-select" className="text-[11px] font-bold text-green-900 uppercase tracking-wider shrink-0 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-green-700 shrink-0" />
                <span>Speaker Voice</span>
              </label>
              <select
                id="tts-voice-select"
                value={ttsVoice}
                onChange={e => setTtsVoice(e.target.value)}
                className="w-full min-w-0 flex-1 px-2.5 py-1.5 rounded-xl border border-green-200 text-xs font-bold text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 min-h-[38px]"
              >
                {TTS_VOICES.map(v => (
                  <option key={v.id} value={v.id}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Voice Info Notice (e.g., browser voice pack tip) */}
        {voiceInfoNotice && (
          <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-blue-700 shrink-0" />
            <span className="flex-1">{voiceInfoNotice}</span>
            <button type="button" onClick={() => setVoiceInfoNotice('')} className="text-blue-500 hover:text-blue-700">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Chat History Messages Container */}
        {conversationHistory.length > 0 && (
          <div className="flex flex-col gap-4 max-h-[380px] overflow-y-auto p-4 bg-gray-50/50 rounded-2xl border border-gray-100 shadow-inner">
            {conversationHistory.map((msg, index) => {
              const msgKey = `history-${index}`;
              const isMsgPlaying = playingKey === msgKey;
              const isMsgLoading = loadingTtsKey === msgKey;
              return (
                <div
                  key={index}
                  className={`flex flex-col max-w-[90%] md:max-w-[85%] ${
                    msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">
                      {msg.role === 'user' ? t('advisory.you') : t('advisory.aiName')}
                    </span>
                    {msg.role === 'assistant' && msg.content && (
                      <button
                        type="button"
                        onClick={() => handleSpeakAnswer(msg.content, msg.language || '', msgKey)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer min-h-[28px] ${
                          isMsgPlaying
                            ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                            : 'bg-green-50 text-green-800 border-green-200 hover:bg-green-100'
                        }`}
                        title={isMsgPlaying ? 'Stop reading aloud' : 'Listen to this AI answer'}
                        aria-label={isMsgPlaying ? 'Stop reading aloud' : 'Listen to this AI answer'}
                      >
                        {isMsgLoading ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : isMsgPlaying ? (
                          <VolumeX className="w-3 h-3" />
                        ) : (
                          <Volume2 className="w-3 h-3" />
                        )}
                        <span>{isMsgLoading ? 'Loading...' : isMsgPlaying ? 'Stop' : 'Listen'}</span>
                      </button>
                    )}
                  </div>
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
              );
            })}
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
          <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-300 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full bg-red-600 animate-ping shrink-0" />
              <div>
                <span className="text-xs font-black text-red-900 uppercase tracking-wider block">
                  {recordingMode === 'browser' ? 'Live Voice Dictation...' : t('advisory.listening')}
                </span>
                <span className="text-[11px] text-red-700">
                  {recordingMode === 'browser'
                    ? `Speaking in ${getLangLabel(voiceLang === 'auto' ? (locale || 'en') : voiceLang)} — tap Stop when finished.`
                    : t('advisory.listeningDesc')}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 ml-auto">
              <span className="font-mono font-bold text-red-800 text-sm">{recordingSeconds}s / {MAX_RECORDING_SECONDS}s</span>
              <button
                type="button"
                onClick={stopRecording}
                className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer min-h-[44px]"
              >
                <MicOff className="w-4 h-4" /> {t('advisory.stopRecording')}
              </button>
            </div>
          </div>
        )}

        {/* Speech-to-Text / AI Processing Indicator */}
        {(transcribing || submitting) && (
          <div className="p-4 rounded-2xl bg-green-50 border border-green-200 flex items-center gap-3 text-green-900 text-xs font-bold animate-pulse">
            <RefreshCw className="w-5 h-5 animate-spin text-green-700 shrink-0" />
            <span>
              {transcribing && 'Converting your speech into text for review...'}
              {!transcribing && pipelineStatus === 'analyzing' && (t('advisory.analyzing') || 'Generating agricultural response from AI...')}
              {!transcribing && !pipelineStatus && (t('advisory.processing') || 'Processing query...')}
            </span>
          </div>
        )}

        {/* Voice Transcript Review Banner (forces user review & edit before submit) */}
        {voiceTranscriptNotice && !isRecording && !transcribing && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-semibold flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="flex-1">{voiceTranscriptNotice}</span>
            <button type="button" onClick={() => setVoiceTranscriptNotice('')} className="text-emerald-700 hover:text-emerald-900">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Query Input Box */}
        <form onSubmit={handleTextSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <textarea
              ref={queryInputRef}
              rows={3}
              value={queryText}
              onChange={e => setQueryText(e.target.value)}
              placeholder={t('advisory.placeholder')}
              disabled={isRecording || submitting || transcribing}
              className={`w-full p-4 rounded-2xl border bg-gray-50/50 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-green-600 focus:bg-white focus:ring-4 focus:ring-green-500/10 text-sm font-medium transition-all resize-none shadow-inner ${
                voiceTranscriptNotice ? 'border-emerald-400 ring-2 ring-emerald-200/60 bg-white' : 'border-gray-200'
              }`}
            />
          </div>

          {/* Mobile-Friendly Action Bar (never clips or squeezes buttons) */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 w-full min-w-0">
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex sm:flex-wrap items-stretch sm:items-center gap-2 w-full sm:w-auto min-w-0">
              {!isRecording ? (
                <button
                  type="button"
                  onClick={startBrowserSpeechRecognition}
                  disabled={submitting || transcribing}
                  className="px-3.5 py-2.5 min-h-[44px] rounded-xl font-bold text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 whitespace-nowrap min-[360px]:col-span-2 sm:col-span-1"
                  title="Browser Voice Dictation"
                >
                  <Mic className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="truncate">{t('advisory.browserMic', 'Browser Mic')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl font-bold text-xs bg-red-600 text-white shadow-md flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap col-span-full sm:col-span-1"
                >
                  <MicOff className="w-4 h-4 shrink-0" />
                  <span>{t('advisory.stopRecording')}</span>
                </button>
              )}

              <label className="px-3.5 py-2.5 min-h-[44px] rounded-xl font-bold text-xs bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap">
                <Camera className="w-4 h-4 text-blue-700 shrink-0" />
                <span className="truncate">{t('advisory.takePhoto', 'Take Photo')}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageChange}
                  disabled={submitting || transcribing}
                  className="hidden"
                />
              </label>

              <label className="px-3.5 py-2.5 min-h-[44px] rounded-xl font-bold text-xs bg-green-50 hover:bg-green-100 text-green-800 border border-green-200 shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap">
                <ImageIcon className="w-4 h-4 text-green-700 shrink-0" />
                <span className="truncate">{imagePreview ? t('common.edit', 'Change Photo') : t('advisory.uploadPhoto')}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={submitting || transcribing}
                  className="hidden"
                />
              </label>
            </div>

            {/* Submit Button — full width below on mobile, right-aligned on desktop */}
            <button
              type="submit"
              disabled={submitting || transcribing || (!queryText.trim() && !imagePreview) || isRecording}
              className="px-6 py-3 sm:py-2.5 min-h-[46px] sm:min-h-[44px] rounded-xl font-extrabold text-sm sm:text-xs text-white bg-green-700 hover:bg-green-800 shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer w-full sm:w-auto sm:ml-auto whitespace-nowrap shrink-0"
            >
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin shrink-0" /> : <Send className="w-4 h-4 shrink-0" />}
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
                    <span>Powered by {result.diagnostics?.provider || 'OpenAI'} ({result.diagnostics?.model || 'gpt-4.1-mini'})</span>
                  )}
                </p>
              </div>
            </div>

            {/* Speaker Button + Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSpeakAnswer(buildResultSpeechText(result), result._detectedLanguage || '', 'result')}
                className={`px-4 py-2 min-h-[40px] rounded-xl text-xs font-extrabold border shadow-sm flex items-center gap-1.5 transition-all cursor-pointer ${
                  playingKey === 'result'
                    ? 'bg-red-600 hover:bg-red-700 text-white border-red-600'
                    : 'bg-green-700 hover:bg-green-800 text-white border-green-700'
                }`}
                title={playingKey === 'result' ? 'Stop audio playback' : 'Listen to this answer'}
                aria-label={playingKey === 'result' ? 'Stop audio playback' : 'Listen to this answer'}
              >
                {loadingTtsKey === 'result' ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : playingKey === 'result' ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
                <span>
                  {loadingTtsKey === 'result'
                    ? 'Preparing Audio...'
                    : playingKey === 'result'
                      ? 'Stop Audio'
                      : 'Listen to Answer'}
                </span>
              </button>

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
