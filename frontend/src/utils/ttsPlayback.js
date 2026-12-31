/**
 * ttsPlayback.js
 * Pure, testable TTS playback controller with HTTP 503 circuit-breaker,
 * automatic browser SpeechSynthesis fallback, and duplicate-playback prevention.
 */

export function createTtsController({
  fetchTts,
  getSpeechSynthesis = () => (typeof window !== 'undefined' ? window.speechSynthesis : null),
  createUtterance = (text) => (typeof SpeechSynthesisUtterance !== 'undefined' ? new SpeechSynthesisUtterance(text) : null),
  createAudio = (src) => (typeof Audio !== 'undefined' ? new Audio(src) : null),
  onStateChange = () => {},
  onNotice = () => {}
} = {}) {
  let backendUnavailable = false;
  let playingKey = null;
  let loadingKey = null;
  let activeAudio = null;
  let requestSeq = 0;

  let disposed = false;

  const notifyState = () => {
    if (disposed) return;
    onStateChange({ playingKey, loadingKey, backendUnavailable });
  };
  const notifyNotice = (msg) => {
    if (disposed) return;
    onNotice(msg);
  };

  const stopAll = () => {
    requestSeq += 1; // invalidate any in-flight async fetch
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.src = '';
      } catch {
        // ignore cleanup error
      }
      activeAudio = null;
    }
    const synth = getSpeechSynthesis();
    if (synth && typeof synth.cancel === 'function') {
      try { synth.cancel(); } catch { /* ignore */ }
    }
    playingKey = null;
    loadingKey = null;
    notifyState();
  };

  const speakWithBrowser = (text, bcp47 = 'en-IN', key = 'result', { voice = null, missingVoiceNotice = '' } = {}) => {
    const synth = getSpeechSynthesis();
    if (!synth || typeof synth.speak !== 'function') {
      notifyNotice('Text-to-speech playback is not supported in this browser.');
      playingKey = null;
      loadingKey = null;
      notifyState();
      return { used: 'unsupported' };
    }

    try {
      if (typeof synth.cancel === 'function') synth.cancel();
      const snippet = String(text || '').slice(0, 1200).trim();
      if (!snippet) {
        playingKey = null;
        loadingKey = null;
        notifyState();
        return { used: 'empty' };
      }
      const utterance = createUtterance(snippet);
      if (!utterance) {
        notifyNotice('Text-to-speech playback is not supported in this browser.');
        playingKey = null;
        loadingKey = null;
        notifyState();
        return { used: 'unsupported' };
      }
      utterance.lang = bcp47;
      utterance.rate = 0.94;
      if (voice) {
        utterance.voice = voice;
      } else if (missingVoiceNotice) {
        notifyNotice(missingVoiceNotice);
      }
      utterance.onend = () => {
        if (playingKey === key) {
          playingKey = null;
          notifyState();
        }
      };
      utterance.onerror = () => {
        if (playingKey === key) {
          playingKey = null;
          notifyState();
        }
      };
      playingKey = key;
      loadingKey = null;
      notifyState();
      synth.speak(utterance);
      return { used: 'browser' };
    } catch {
      notifyNotice('Text-to-speech playback failed in this browser.');
      playingKey = null;
      loadingKey = null;
      notifyState();
      return { used: 'error' };
    }
  };

  const speak = async ({ text, targetLang = 'en', bcp47 = 'en-IN', key = 'result', voice = null, missingVoiceNotice = '' }) => {
    // Toggle stop if clicking the currently playing or loading item
    if (playingKey === key || loadingKey === key) {
      stopAll();
      return { used: 'stopped' };
    }

    stopAll();
    const clean = String(text || '').trim();
    if (!clean) return { used: 'empty' };

    const mySeq = requestSeq;

    // Skip backend immediately once HTTP 503 has been observed
    if (backendUnavailable || typeof fetchTts !== 'function') {
      return speakWithBrowser(clean, bcp47, key, { voice, missingVoiceNotice });
    }

    loadingKey = key;
    notifyState();

    try {
      const ttsRes = await fetchTts(clean, targetLang);
      // Guard against stale async completion after another click/stop
      if (mySeq !== requestSeq) return { used: 'cancelled' };

      if (ttsRes && ttsRes.success && ttsRes.audioBase64) {
        const audioUrl = `data:${ttsRes.mimeType || 'audio/mp3'};base64,${ttsRes.audioBase64}`;
        const player = createAudio(audioUrl);
        if (player) {
          activeAudio = player;
          loadingKey = null;
          playingKey = key;
          notifyState();

          player.onended = () => {
            if (activeAudio === player) {
              activeAudio = null;
              playingKey = null;
              notifyState();
            }
          };
          player.onerror = () => {
            if (activeAudio === player) {
              activeAudio = null;
              speakWithBrowser(clean, bcp47, key, { voice, missingVoiceNotice });
            }
          };
          const playPromise = player.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              if (activeAudio === player) {
                activeAudio = null;
                speakWithBrowser(clean, bcp47, key, { voice, missingVoiceNotice });
              }
            });
          }
          return { used: 'backend' };
        }
      }

      if (ttsRes && ttsRes.status === 503) {
        backendUnavailable = true;
        notifyNotice('Using browser speech playback (cloud TTS service is currently unavailable).');
      }
    } catch {
      if (mySeq !== requestSeq) return { used: 'cancelled' };
      // Transient failure — fall back to browser without permanently disabling backend TTS
    }

    if (mySeq !== requestSeq) return { used: 'cancelled' };
    loadingKey = null;
    return speakWithBrowser(clean, bcp47, key, { voice, missingVoiceNotice });
  };

  const dispose = () => {
    disposed = true;
    stopAll();
  };

  return {
    speak,
    stopAll,
    dispose,
    getState: () => ({ playingKey, loadingKey, backendUnavailable })
  };
}
