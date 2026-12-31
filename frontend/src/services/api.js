import { weatherService } from './weather';
import { API_BASE_URL } from '../config/apiConfig';

let offlineSyncInFlight = null;

const getHeaders = (token) => {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// Initialize localStorage fallback for Reminders and Forum Posts
const initDB = () => {
  if (!localStorage.getItem('agri_reminders')) {
    localStorage.setItem('agri_reminders', JSON.stringify([]));
  }
  if (!localStorage.getItem('agri_forum_posts')) {
    const defaultPosts = [
      {
        id: 'post_1',
        authorName: 'Hari Prasad',
        title: 'Yellowing in local tissue-culture Banana leaves?',
        content: 'My banana leaves are drying out from margins. I applied NPK fertilizer but the problem is spreading to 15 plants.',
        createdAt: '2026-06-25T10:00:00Z',
        upvotes: 4,
        replies: [
          {
            id: 'reply_1',
            authorName: 'Dr. Mathew Thomas',
            isExpert: true,
            content: 'This could be early Sigatoka infection. Prune the affected leaves, destroy them outside the field, and apply a mild propiconazole spray.',
            upvotes: 5,
            createdAt: '2026-06-25T12:30:00Z'
          }
        ]
      }
    ];
    localStorage.setItem('agri_forum_posts', JSON.stringify(defaultPosts));
  }
};

initDB();

export const api = {
  // Farmer actions
  submitQuery: async (data, token) => {
    const isOnline = navigator.onLine;

    if (!isOnline) {
      // Queue offline query in PWA style
      const activeUser = JSON.parse(localStorage.getItem('agri_active_user'));
      const offlineQuery = {
        id: 'query_offline_' + Math.random().toString(36).substring(2, 9),
        user_id: activeUser ? activeUser.id : 'offline',
        farmer_name: activeUser ? activeUser.fullName : 'Offline Farmer',
        query: data.query,
        voice: data.voice || '',
        image: data.image || '',
        domain: 'Offline Query',
        intent: 'Pending Sync',
        complexity: 'Medium',
        confidence: 0,
        status: 'pending_ai',
        response: 'Offline. Query is queued. It will automatically synchronize when internet connection returns.',
        district: activeUser ? activeUser.district : 'Kottayam',
        createdAt: new Date().toISOString(),
        synced: false
      };

      const queries = JSON.parse(localStorage.getItem('agri_queries') || '[]');
      queries.push(offlineQuery);
      localStorage.setItem('agri_queries', JSON.stringify(queries));

      return {
        success: true,
        data: offlineQuery,
        offlineQueued: true
      };
    }

    try {
      const res = await fetch(`${API_BASE_URL}/queries`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('Submit query HTTP error:', e);
      return { success: false, message: 'Connection to AgriSaarthi server failed' };
    }
  },

  syncOfflineQueries: async (token) => {
    if (offlineSyncInFlight) return offlineSyncInFlight;
    if (!navigator.onLine) return { success: false, count: 0, offline: true };

    offlineSyncInFlight = (async () => {
      const queries = JSON.parse(localStorage.getItem('agri_queries') || '[]');
      const offlineList = queries.filter(q => q.synced === false);
      if (offlineList.length === 0) return { success: true, count: 0 };

      let syncedCount = 0;
      for (const offlineQ of offlineList) {
        const res = await api.submitQuery({
          query: offlineQ.query,
          voice: offlineQ.voice,
          image: offlineQ.image,
          clientOfflineId: offlineQ.id
        }, token);

        if (res.success && !res.offlineQueued) {
          const allQueries = JSON.parse(localStorage.getItem('agri_queries') || '[]');
          const filteredQueries = allQueries.filter(q => q.id !== offlineQ.id);
          localStorage.setItem('agri_queries', JSON.stringify(filteredQueries));
          syncedCount++;
        }
      }
      return { success: true, count: syncedCount };
    })();

    try {
      return await offlineSyncInFlight;
    } finally {
      offlineSyncInFlight = null;
    }
  },

  translateText: async (text, targetLang, srcLang = '', token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/translate`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ text, targetLang, srcLang })
      });
      return await res.json();
    } catch (e) {
      console.error('Translation HTTP error:', e);
      return { success: false, translated: text };
    }
  },

  getHistory: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/my`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getHistory error:', e);
      return { success: false, message: e.message };
    }
  },

  getQueryStats: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/stats`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getQueryStats error:', e);
      return { success: false, message: e.message };
    }
  },

  submitFeedback: async (id, feedbackData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/feedback/${id}`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify(feedbackData)
      });
      return await res.json();
    } catch (e) {
      console.error('submitFeedback error:', e);
      return { success: false, message: e.message };
    }
  },

  // Expert Actions & Dashboard
  getExpertQueries: async (token, filters = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.status) params.append('status', filters.status);
      if (filters.queryType) params.append('queryType', filters.queryType);
      if (filters.crop) params.append('crop', filters.crop);
      if (filters.district) params.append('district', filters.district);

      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(`${API_BASE_URL}/queries/expert${qs}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getExpertQueries error:', e);
      return { success: false, message: e.message, data: [] };
    }
  },

  getQueryBrief: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/brief/${id}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getQueryBrief error:', e);
      return { success: false, message: e.message };
    }
  },

  resolveQuery: async (id, responseText, token, extraData = {}) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/resolve/${id}`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify({ 
          response: responseText,
          expertResponse: responseText,
          ...extraData
        })
      });
      return await res.json();
    } catch (e) {
      console.error('resolveQuery error:', e);
      return { success: false, message: e.message };
    }
  },

  generateExpertDraft: async (id, payload = {}, token) => {
    try {
      const bodyData = typeof payload === 'string' ? { prompt: payload } : payload;
      const res = await fetch(`${API_BASE_URL}/queries/${id}/ai-draft`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(bodyData)
      });
      return await res.json();
    } catch (e) {
      console.error('generateExpertDraft error:', e);
      return { success: false, message: e.message };
    }
  },

  saveExpertNotes: async (id, notes, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/${id}/notes`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify({ notes })
      });
      return await res.json();
    } catch (e) {
      console.error('saveExpertNotes error:', e);
      return { success: false, message: e.message };
    }
  },

  updateFarmer: async (id, data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/farmers/${id}`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('updateFarmer error:', e);
      return { success: false, message: e.message };
    }
  },

  // Emergency District Alerts API
  broadcastEmergencyAlert: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/emergency-alerts`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      const json = await res.json();
      if (json.success && json.data) {
        const stored = JSON.parse(localStorage.getItem('agri_emergency_alerts') || '[]');
        stored.unshift(json.data);
        localStorage.setItem('agri_emergency_alerts', JSON.stringify(stored));
      }
      return json;
    } catch (e) {
      console.error('broadcastEmergencyAlert error:', e);
      const fallback = {
        id: 'EMG-' + Date.now(),
        alertCode: 'EMG-' + Math.floor(100000 + Math.random() * 900000),
        ...data,
        createdAt: new Date().toISOString(),
        active: true
      };
      const stored = JSON.parse(localStorage.getItem('agri_emergency_alerts') || '[]');
      stored.unshift(fallback);
      localStorage.setItem('agri_emergency_alerts', JSON.stringify(stored));
      return { success: true, message: 'Emergency broadcast recorded', data: fallback };
    }
  },

  getEmergencyAlerts: async (district) => {
    try {
      const query = district ? `?district=${encodeURIComponent(district)}` : '';
      const res = await fetch(`${API_BASE_URL}/emergency-alerts${query}`);
      const json = await res.json();
      if (json.success && json.data && json.data.length > 0) {
        localStorage.setItem('agri_emergency_alerts', JSON.stringify(json.data));
        return json;
      }
    } catch (e) {
      console.error('getEmergencyAlerts API error, fallback to local:', e);
    }
    const stored = JSON.parse(localStorage.getItem('agri_emergency_alerts') || '[]');
    let filtered = stored;
    if (district && district !== 'All' && district !== 'All Districts') {
      filtered = stored.filter(a => a.district === 'All Districts' || (a.district && a.district.toLowerCase() === district.toLowerCase()));
    }
    return { success: true, data: filtered };
  },

  deleteEmergencyAlert: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/emergency-alerts/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      const json = await res.json();
      const stored = JSON.parse(localStorage.getItem('agri_emergency_alerts') || '[]');
      localStorage.setItem('agri_emergency_alerts', JSON.stringify(stored.filter(a => a.id !== id)));
      return json;
    } catch (e) {
      console.error('deleteEmergencyAlert error:', e);
      const stored = JSON.parse(localStorage.getItem('agri_emergency_alerts') || '[]');
      localStorage.setItem('agri_emergency_alerts', JSON.stringify(stored.filter(a => a.id !== id)));
      return { success: true, message: 'Alert removed' };
    }
  },

  // Seed Availability API
  getSeeds: async (paramsOrQuery = {}, maybeDistrict, maybeSourceType, maybeCrop, token) => {
    try {
      let filterObj = {};
      if (typeof paramsOrQuery === 'string' || maybeDistrict !== undefined || maybeSourceType !== undefined || maybeCrop !== undefined) {
        filterObj = {
          q: typeof paramsOrQuery === 'string' ? paramsOrQuery : '',
          district: maybeDistrict || '',
          sourceType: maybeSourceType || '',
          crop: maybeCrop || ''
        };
      } else if (typeof paramsOrQuery === 'object' && paramsOrQuery !== null) {
        filterObj = { ...paramsOrQuery };
      }

      const searchParams = new URLSearchParams();
      Object.keys(filterObj).forEach(key => {
        const val = filterObj[key];
        if (val !== undefined && val !== null && val !== '' && val !== 'All' && val !== 'all') {
          searchParams.append(key, val);
        }
      });
      const qs = searchParams.toString() ? `?${searchParams.toString()}` : '';
      const res = await fetch(`${API_BASE_URL}/seeds${qs}`);
      return await res.json();
    } catch (e) {
      console.error('getSeeds error:', e);
      return { success: false, message: e.message, data: [] };
    }
  },

  getSeedById: async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/seeds/${id}`);
      return await res.json();
    } catch (e) {
      console.error('getSeedById error:', e);
      return { success: false, message: e.message };
    }
  },

  createSeed: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/seeds`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('createSeed error:', e);
      return { success: false, message: e.message };
    }
  },

  updateSeed: async (id, data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/seeds/${id}`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('updateSeed error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteSeed: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/seeds/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteSeed error:', e);
      return { success: false, message: e.message };
    }
  },

  escalateQuery: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/escalate/${id}`, {
        method: 'PUT',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('escalateQuery error:', e);
      return { success: false, message: e.message };
    }
  },

  getExpertLeaderboard: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/leaderboard`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getExpertLeaderboard error:', e);
      return { success: false, leaderboard: [] };
    }
  },

  // Admin Actions & Analytics
  getAdminStats: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/analytics/stats`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getAdminStats error:', e);
      return { success: false, message: e.message };
    }
  },

  submitFeedbackForm: async (data) => {
    try {
      const res = await fetch(`${API_BASE_URL}/feedbacks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('submitFeedbackForm error:', e);
      return { success: false, message: 'Connection to AgriSaarthi server failed' };
    }
  },

  getAdminFeedbacks: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/feedbacks`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getAdminFeedbacks error:', e);
      return { success: false, message: e.message };
    }
  },

  resolveAdminFeedback: async (id, resolution, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/feedbacks/${id}/resolve`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify({ resolution })
      });
      return await res.json();
    } catch (e) {
      console.error('resolveAdminFeedback error:', e);
      return { success: false, message: e.message };
    }
  },

  // Knowledge Base CRUD
  getKBArticles: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/knowledge`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getKBArticles error:', e);
      return { success: false, message: e.message };
    }
  },

  addKBArticle: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/knowledge`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('addKBArticle error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteKBArticle: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/knowledge/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteKBArticle error:', e);
      return { success: false, message: e.message };
    }
  },

  // Multimodal AI & Multi-Domain Expert Routing
  multimodalChat: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('multimodalChat error:', e);
      return { success: false, message: 'Multimodal AI service unavailable' };
    }
  },

  routeToExpert: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/request`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('routeToExpert error:', e);
      return { success: false, message: 'Expert routing service unavailable' };
    }
  },

  getExpertRequests: async (filters = {}, token) => {
    try {
      const queryParams = new URLSearchParams(filters).toString();
      const res = await fetch(`${API_BASE_URL}/expert/requests?${queryParams}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getExpertRequests error:', e);
      return { success: false, data: [] };
    }
  },

  acceptExpertRequest: async (id, expertId, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/requests/${id}/accept`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ expertId })
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  resolveExpertRequest: async (id, expertId, message, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/requests/${id}/message`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ expertId, message })
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  aiAdvice: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/advice`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('aiAdvice error:', e);
      return { success: false, message: 'AI advisory service unavailable' };
    }
  },

  aiTranslate: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/translate`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('aiTranslate error:', e);
      return { success: false, message: 'AI translation service unavailable' };
    }
  },

  aiClassify: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/classify`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('aiClassify error:', e);
      return { success: false, message: 'AI classification service unavailable' };
    }
  },

  aiExpertBrief: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/expert-brief`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('aiExpertBrief error:', e);
      return { success: false, message: 'AI expert brief service unavailable' };
    }
  },

  aiRAG: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/rag`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('aiRAG error:', e);
      return { success: false, message: 'AI RAG knowledge service unavailable' };
    }
  },

  // Real-Time Multilingual AI Plant Assistant Endpoints
  plantAssistantQuery: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-assistant/query`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('plantAssistantQuery error:', e);
      return { success: false, message: 'Plant assistant query service unavailable' };
    }
  },

  plantAssistantVoice: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-assistant/voice`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('plantAssistantVoice error:', e);
      return { success: false, message: 'Plant assistant voice service unavailable' };
    }
  },

  plantAssistantImage: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-assistant/image`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('plantAssistantImage error:', e);
      return { success: false, message: 'Plant assistant image service unavailable' };
    }
  },

  detectLanguageAndAutocorrect: async (text, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-assistant/detect-language`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ text })
      });
      return await res.json();
    } catch (e) {
      console.error('detectLanguage error:', e);
      return { success: false, message: 'Language detection service unavailable' };
    }
  },

  analyzePlant: async (imageData, token, language = 'en') => {
    try {
      // First try unified plant assistant image pipeline
      const res = await fetch(`${API_BASE_URL}/plant-assistant/image`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ image: imageData, language })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          return {
            success: true,
            data: data
          };
        }
      }
      
      // Fallback to /ml/analyze-plant
      const fallbackRes = await fetch(`${API_BASE_URL}/ml/analyze-plant`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ image: imageData })
      });
      return await fallbackRes.json();
    } catch (e) {
      console.error('Analyze plant HTTP error:', e);
      return { success: false, message: 'Connection to AgriSaarthi server failed' };
    }
  },

  // ML Predictor Simulator (with server callback and local fallback)
  predictML: async (data) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ml/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('ML Predict endpoint failed. Falling back to local calculations.', e);
    }

    // Local Mock Logic
    const { crop, district, temperature = 28, humidity = 80, rainfall = 150, soil_ph = 6.5 } = data;
    
    let diseaseRisk = "Low Risk (15-30%)";
    let pestRisk = "Low Outbreak Chance (<10%)";

    if (humidity > 80 && rainfall > 180) {
      diseaseRisk = "High Risk (80-95%)";
    } else if (humidity > 70 || rainfall > 100) {
      diseaseRisk = "Medium Risk (45-60%)";
    }

    if (temperature > 28 && humidity > 75) {
      pestRisk = "High Outbreak Warning (75%+)";
    }

    let base_yield = 12.0;
    base_yield -= Math.abs(temperature - 25) * 0.2;
    base_yield -= Math.abs(humidity - 70) * 0.1;
    base_yield -= Math.abs(rainfall - 160) * 0.02;
    base_yield -= Math.abs(soil_ph - 6.5) * 1.5;
    const yieldValue = Math.max(2.0, base_yield).toFixed(2);

    const prices = {
      coconut: "₹38 - 42 / kg",
      banana: "₹45 - 50 / kg",
      paddy: "₹26 - 28 / kg",
      rubber: "₹160 - 180 / kg"
    };

    const sprays = {
      coconut: "Bordeaux mixture (1%) for Bud Rot. Add Neem cake mix in leaf axils.",
      banana: "Spray Propiconazole (0.1%) or copper oxychloride for Sigatoka Spot.",
      paddy: "Tricyclazole (75 WP) @ 2g/L for Rice Blast control.",
      rubber: "Apply Copper sulphate/lime Bordeaux mixture for Abnormal Leaf Fall."
    };

    let soilStatus = "Neutral / Optimal";
    let soilAction = "Soil pH is in the optimal range. Continue regular composting.";

    if (soil_ph < 5.5) {
      soilStatus = "Highly Acidic";
      soilAction = "Apply agricultural Lime or Dolomite (approx 150kg/acre) to correct soil acidity.";
    } else if (soil_ph < 6.5) {
      soilStatus = "Slightly Acidic";
      soilAction = "Apply wood ash or small amounts of dolomite. Good for acid-tolerant crops.";
    } else if (soil_ph > 7.8) {
      soilStatus = "Alkaline";
      soilAction = "Apply Gypsum (200kg/acre) or elemental sulfur to reduce alkalinity.";
    }

    let fertilizerSchedule = "General NPK (15:15:15) application twice a year.";
    const crop_name = crop.toLowerCase();
    if (crop_name.includes('coconut')) {
      fertilizerSchedule = "Apply 500g Nitrogen, 320g Phosphorus, and 1200g Potash per tree annually in split doses.";
    } else if (crop_name.includes('banana')) {
      fertilizerSchedule = "Apply 200g N, 200g P, and 400g K per plant starting 30 days post planting.";
    } else if (crop_name.includes('paddy') || crop_name.includes('rice')) {
      fertilizerSchedule = "Apply N:P:K at 36:18:18 kg/acre. Top-dress nitrogen at tillering phase.";
    }

    return {
      success: true,
      crop,
      district,
      diseaseRisk,
      pestRisk,
      yieldPrediction: `${yieldValue} tons/hectare`,
      marketPrice: prices[crop_name] || "₹40 - 60 / kg",
      suggestedSpray: sprays[crop_name] || "Apply general neem oil emulsion (2%).",
      soilStatus,
      soilAction,
      fertilizerSchedule
    };
  },

  // AI Crop Recommendations
  getCropRecommendations: async (payload = {}, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/ai/crop-recommendation`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('getCropRecommendations error:', e);
      return { success: false, message: 'Unable to connect to AI crop recommendation service.' };
    }
  },

  // Profile Updates & Password Changes
  getProfile: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/profile`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getProfile error:', e);
      return { success: false, message: e.message };
    }
  },

  updateProfile: async (profileData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/profile`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify(profileData)
      });
      return await res.json();
    } catch (e) {
      console.error('updateProfile error:', e);
      return { success: false, message: e.message };
    }
  },

  changePassword: async (passwordData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/profile/change-password`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });
      return await res.json();
    } catch (e) {
      console.error('changePassword error:', e);
      return { success: false, message: e.message };
    }
  },

  uploadProfileImage: async (formData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/profile/upload-image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      return await res.json();
    } catch (e) {
      console.error('uploadProfileImage error:', e);
      return { success: false, message: e.message };
    }
  },

  // Reminders Management (Database-backed)
  getReminders: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reminders`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getReminders error:', e);
      return { success: false, message: e.message };
    }
  },

  addReminder: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reminders`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('addReminder error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteReminder: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reminders/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteReminder error:', e);
      return { success: false, message: e.message };
    }
  },

  triggerReminder: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/reminders/trigger/${id}`, {
        method: 'PUT',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('triggerReminder error:', e);
      return { success: false, message: e.message };
    }
  },

  // Forums Threads Management (Database-backed)
  getForumPosts: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/forum`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getForumPosts error:', e);
      return { success: false, message: e.message };
    }
  },

  addForumPost: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/forum`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('addForumPost error:', e);
      return { success: false, message: e.message };
    }
  },

  addForumReply: async (postId, replyText, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/forum/${postId}/reply`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ content: replyText })
      });
      return await res.json();
    } catch (e) {
      console.error('addForumReply error:', e);
      return { success: false, message: e.message };
    }
  },

  upvoteForumReply: async (postId, replyId, token) => {
    const activeToken = token || localStorage.getItem('agri_jwt_token');
    try {
      const res = await fetch(`${API_BASE_URL}/forum/${postId}/reply/${replyId}/upvote`, {
        method: 'PUT',
        headers: getHeaders(activeToken)
      });
      return await res.json();
    } catch (e) {
      console.error('upvoteForumReply error:', e);
      return { success: false, message: e.message };
    }
  },

  saveOnboardingWizard: async (wizardData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/profile/onboard`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify(wizardData)
      });
      const data = await res.json();
      if (data.success) {
        const activeUser = JSON.parse(localStorage.getItem('agri_active_user'));
        if (activeUser) {
          activeUser.onboardingCompleted = true;
          activeUser.profile_completed = true;
          activeUser.isProfileCompleted = true;
          activeUser.district = wizardData.district;
          localStorage.setItem('agri_active_user', JSON.stringify(activeUser));
        }
      }
      return data;
    } catch (e) {
      console.error('saveOnboardingWizard error:', e);
      return { success: false, message: e.message };
    }
  },

  // Market Prices Simulator
  getMarketPrices: async (crop, district, filters = {}) => {
    initDB();
    const basePrices = {
      coconut: 38, paddy: 28, rubber: 178, banana: 48, pepper: 610, cardamom: 1450, coffee: 260, tea: 140, ginger: 120, turmeric: 110, arecanut: 380, cashew: 720, cocoa: 220, tapioca: 35, jackfruit: 25, mango: 85, pineapple: 45, nutmeg: 480, vanilla: 2400, onion: 32, tomato: 28, brinjal: 26, okra: 30, chilli: 120, cabbage: 35, cauliflower: 45, cucumber: 22, 'bitter gourd': 38, 'ash gourd': 18, pumpkin: 20, 'green gram': 95, 'black gram': 105, cowpea: 55, groundnut: 85, sesame: 115, sugarcane: 42
    };

    const targetCrop = crop ? crop.trim() : '';
    const targetDistrict = district ? district.trim() : '';

    const dates = ['2026-02-15', '2026-03-15', '2026-04-15', '2026-05-15', '2026-06-15'];
    const generated = [];

    const cropsToGenerate = targetCrop ? [targetCrop] : Object.keys(basePrices);
    const districtsToGenerate = targetDistrict ? [targetDistrict] : ['Kottayam', 'Palakkad', 'Wayanad', 'Idukki', 'Ernakulam', 'Thrissur'];

    cropsToGenerate.forEach(c => {
      districtsToGenerate.forEach(d => {
        const base = basePrices[c.toLowerCase()] || 50;
        const hash = (c + d).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        dates.forEach((date, i) => {
          const fluctuation = Math.sin(hash + i) * (base * 0.08) + (i * (base * 0.02));
          generated.push({
            crop: c,
            district: d,
            price: Math.round(base + fluctuation),
            date: date
          });
        });
      });
    });

    let filtered = [...generated];
    if (filters.searchCrop) {
      filtered = filtered.filter(p => p.crop.toLowerCase().includes(filters.searchCrop.toLowerCase()));
    }
    if (filters.searchDistrict) {
      filtered = filtered.filter(p => p.district.toLowerCase().includes(filters.searchDistrict.toLowerCase()));
    }
    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    return { success: true, data: filtered };
  },

  // Expert Management Actions
  getExperts: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/experts`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('api.getExperts error:', e);
      return { success: false, message: e.message };
    }
  },

  addExpert: async (expertData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/experts`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(expertData)
      });
      return await res.json();
    } catch (e) {
      console.error('api.addExpert error:', e);
      return { success: false, message: e.message };
    }
  },

  updateExpert: async (id, expertData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/experts/${id}`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify(expertData)
      });
      return await res.json();
    } catch (e) {
      console.error('api.updateExpert error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteExpert: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/experts/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('api.deleteExpert error:', e);
      return { success: false, message: e.message };
    }
  },

  resetExpertPassword: async (id, password, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/experts/${id}/reset-password`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify({ password })
      });
      return await res.json();
    } catch (e) {
      console.error('api.resetExpertPassword error:', e);
      return { success: false, message: e.message };
    }
  },

  toggleExpertStatus: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/experts/${id}/status`, {
        method: 'PUT',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('api.toggleExpertStatus error:', e);
      return { success: false, message: e.message };
    }
  },

  // Farmer Management Actions
  getFarmers: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/farmers`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('api.getFarmers error:', e);
      return { success: false, message: e.message };
    }
  },

  toggleFarmerStatus: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/farmers/${id}/status`, {
        method: 'PUT',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('api.toggleFarmerStatus error:', e);
      return { success: false, message: e.message };
    }
  },

  addFarmer: async (farmerData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/farmers`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(farmerData)
      });
      return await res.json();
    } catch (e) {
      console.error('api.addFarmer error:', e);
      return { success: false, message: e.message };
    }
  },

  getFarmersForExpert: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/farmers`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getFarmersForExpert error:', e);
      return { success: false, message: e.message };
    }
  },

  getAvailableExperts: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/available`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getAvailableExperts error:', e);
      return { success: false, message: e.message };
    }
  },

  sendChatMessage: async (receiverId, message, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/chat/send`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ receiverId, message })
      });
      return await res.json();
    } catch (e) {
      console.error('sendChatMessage error:', e);
      return { success: false, message: e.message };
    }
  },

  getChatHistory: async (userId, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/chat/history?userId=${userId}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getChatHistory error:', e);
      return { success: false, message: e.message };
    }
  },

  getChatConversations: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/chat/conversations`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getChatConversations error:', e);
      return { success: false, message: e.message };
    }
  },

  getChatNotifications: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/chat/notifications`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getChatNotifications error:', e);
      return { success: false, message: e.message };
    }
  },

  getChatNotificationDetails: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/expert/chat/notification-details`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getChatNotificationDetails error:', e);
      return { success: false, message: e.message };
    }
  },

  // Query Assignment Actions
  getAllQueries: async (filters, token) => {
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.expert_id) params.append('expert_id', filters.expert_id);
      if (filters.district) params.append('district', filters.district);

      const res = await fetch(`${API_BASE_URL}/admin/queries?${params.toString()}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('api.getAllQueries error:', e);
      return { success: false, message: e.message };
    }
  },

  reassignQuery: async (id, expert_id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/queries/${id}/reassign`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify({ expert_id })
      });
      return await res.json();
    } catch (e) {
      console.error('api.reassignQuery error:', e);
      return { success: false, message: e.message };
    }
  },

  // Document & Image Uploads
  uploadFile: async (formData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      return await res.json();
    } catch (e) {
      console.error('api.uploadFile error:', e);
      return { success: false, message: e.message };
    }
  },

  // Crop Marketplace Actions
  getCrops: async (filters = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.cropName) params.append('cropName', filters.cropName);
      if (filters.location) params.append('location', filters.location);
      if (filters.minPrice) params.append('minPrice', filters.minPrice);
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
      if (filters.sellerId) params.append('sellerId', filters.sellerId);
      if (filters.excludeSellerId) params.append('excludeSellerId', filters.excludeSellerId);

      const res = await fetch(`${API_BASE_URL}/crops?${params.toString()}`);
      return await res.json();
    } catch (e) {
      console.error('getCrops error:', e);
      return { success: false, message: e.message };
    }
  },

  getCropById: async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops/${id}`);
      return await res.json();
    } catch (e) {
      console.error('getCropById error:', e);
      return { success: false, message: e.message };
    }
  },

  createCropOrder: async (orderData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops/orders`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(orderData)
      });
      return await res.json();
    } catch (e) {
      console.error('createCropOrder error:', e);
      return { success: false, message: e.message };
    }
  },

  getSellerSales: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops/seller/sales`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getSellerSales error:', e);
      return { success: false, message: e.message };
    }
  },

  recordSellerSale: async (saleData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops/seller/record-sale`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(saleData)
      });
      return await res.json();
    } catch (e) {
      console.error('recordSellerSale error:', e);
      return { success: false, message: e.message };
    }
  },

  createCrop: async (formData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      return await res.json();
    } catch (e) {
      console.error('createCrop error:', e);
      return { success: false, message: e.message };
    }
  },

  updateCrop: async (id, formData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops/${id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });
      return await res.json();
    } catch (e) {
      console.error('updateCrop error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteCrop: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteCrop error:', e);
      return { success: false, message: e.message };
    }
  },

  expressInterest: async (id, interestData, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/crops/${id}/interest`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(interestData)
      });
      return await res.json();
    } catch (e) {
      console.error('expressInterest error:', e);
      return { success: false, message: e.message };
    }
  },

  forgotPasswordVerify: async (identifier) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier })
      });
      return await res.json();
    } catch (e) {
      console.error('forgotPasswordVerify error:', e);
      return { success: false, message: e.message || 'Connection failed' };
    }
  },

  forgotPasswordVerifyOtp: async (identifier, otp, verificationId = null) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, otp, verificationId })
      });
      return await res.json();
    } catch (e) {
      console.error('forgotPasswordVerifyOtp error:', e);
      return { success: false, message: e.message || 'Connection failed' };
    }
  },

  forgotPasswordReset: async (resetToken, newPassword, verificationId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/forgot-password/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resetToken, newPassword, verificationId })
      });
      return await res.json();
    } catch (e) {
      console.error('forgotPasswordReset error:', e);
      return { success: false, message: e.message || 'Connection failed' };
    }
  },

  // ----------------------------------------------------
  // REAL OTP SMS + EMAIL VERIFICATION API METHODS
  // ----------------------------------------------------
  sendOtp: async ({ email, phone, purpose = 'REGISTRATION', userId = null }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phone, purpose, userId })
      });
      return await res.json();
    } catch (e) {
      console.error('sendOtp error:', e);
      return { success: false, message: e.message || 'Network error: Failed to reach OTP service.' };
    }
  },

  sendVerificationOtp: async ({ email, phone, type = 'email', purpose = 'REGISTRATION', userId = null }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, phone, purpose, userId })
      });
      return await res.json();
    } catch (e) {
      console.error('sendVerificationOtp error:', e);
      return { success: false, message: e.message || 'Network error: Failed to reach OTP service.' };
    }
  },

  sendEmailOtp: async (email, purpose = 'REGISTRATION') => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/send-email-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, purpose })
      });
      return await res.json();
    } catch (e) {
      console.error('sendEmailOtp error:', e);
      return { success: false, message: e.message || 'Network error: Failed to send Email OTP.' };
    }
  },

  sendPhoneOtp: async (phone, purpose = 'REGISTRATION') => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/send-phone-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, purpose })
      });
      return await res.json();
    } catch (e) {
      console.error('sendPhoneOtp error:', e);
      return { success: false, message: e.message || 'Network error: Failed to send SMS OTP.' };
    }
  },

  verifyOtp: async ({ verificationId, otp, purpose = 'REGISTRATION', target = null }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationId, otp, purpose, target })
      });
      return await res.json();
    } catch (e) {
      console.error('verifyOtp error:', e);
      return { success: false, message: e.message || 'Network error: Failed to verify OTP.' };
    }
  },

  resendOtp: async (verificationId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/resend-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verificationId })
      });
      return await res.json();
    } catch (e) {
      console.error('resendOtp error:', e);
      return { success: false, message: e.message || 'Network error: Failed to resend OTP.' };
    }
  },

  getVerificationStatus: async (verificationId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/verification-status/${verificationId}`);
      return await res.json();
    } catch (e) {
      console.error('getVerificationStatus error:', e);
      return { success: false, message: e.message || 'Network error' };
    }
  },

  // ----------------------------------------------------
  // UNIFIED MULTIMODAL AI ASSISTANT METHODS
  // ----------------------------------------------------
  multimodalChat: async (payload, token = null) => {
    try {
      const res = await fetch(`${API_BASE_URL}/chat`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('multimodalChat error:', e);
      return { success: false, message: e.message || 'Failed to connect to Multimodal AI service.' };
    }
  },

  speechToText: async (audioBase64, language = 'auto', audioMimeType = 'audio/webm', token = null) => {
    try {
      const res = await fetch(`${API_BASE_URL}/speech-to-text`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ audio: audioBase64, audioMimeType, language })
      });
      const data = await res.json();
      return { ...data, status: res.status };
    } catch (e) {
      console.error('speechToText error:', e);
      return { success: false, reason: 'network_error', error: 'Unable to reach speech recognition service. Please try again.' };
    }
  },

  detectLanguage: async (text) => {
    try {
      const res = await fetch(`${API_BASE_URL}/detect-language`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      return await res.json();
    } catch (e) {
      console.error('detectLanguage error:', e);
      return { success: false, message: e.message || 'Language detection failed.' };
    }
  },

  textToSpeech: async (text, language = 'en', voice = 'alloy', token = null) => {
    try {
      const res = await fetch(`${API_BASE_URL}/text-to-speech`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify({ text, language, voice })
      });
      let data = {};
      try {
        data = await res.json();
      } catch {
        data = { success: false, error: 'Text-to-speech service returned an unreadable response.' };
      }
      return { ...data, status: res.status };
    } catch (e) {
      console.error('textToSpeech error:', e);
      return { success: false, reason: 'network_error', error: 'Unable to reach text-to-speech service.' };
    }
  },

  // GOVERNMENT SCHEMES ENDPOINTS
  getSchemes: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getSchemes error:', e);
      return { success: false, message: e.message };
    }
  },

  getSchemeById: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/${id}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getSchemeById error:', e);
      return { success: false, message: e.message };
    }
  },

  applyScheme: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/apply`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('applyScheme error:', e);
      return { success: false, message: e.message };
    }
  },

  getMyApplications: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/applications/my`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getMyApplications error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteSchemeApplication: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/applications/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteSchemeApplication error:', e);
      return { success: false, message: e.message };
    }
  },

  getSchemeRecommendations: async (params = {}, token) => {
    try {
      const query = new URLSearchParams(params).toString();
      const url = `${API_BASE_URL}/schemes/recommendations${query ? `?${query}` : ''}`;
      const res = await fetch(url, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getSchemeRecommendations error:', e);
      return { success: false, message: e.message, allRecommendations: [], topRecommendations: [] };
    }
  },

  recommendSchemes: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/recommendations`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('recommendSchemes error:', e);
      return { success: false, message: e.message, allRecommendations: [], topRecommendations: [] };
    }
  },

  // FARM RECORDS ENDPOINTS
  getFarmRecords: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/farm-records`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getFarmRecords error:', e);
      return { success: false, message: e.message };
    }
  },

  createFarmRecord: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/farm-records`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('createFarmRecord error:', e);
      return { success: false, message: e.message };
    }
  },

  updateFarmRecord: async (id, payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/farm-records/${id}`, {
        method: 'PUT',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('updateFarmRecord error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteFarmRecord: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/farm-records/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteFarmRecord error:', e);
      return { success: false, message: e.message };
    }
  },

  // SUPPORT INTERACTION & FORUM DELETIONS
  deleteQuery: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/queries/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteQuery error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteForumPost: async (postId, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/forum/${postId}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteForumPost error:', e);
      return { success: false, message: e.message };
    }
  },

  deleteForumReply: async (postId, replyId, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/forum/${postId}/reply/${replyId}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteForumReply error:', e);
      return { success: false, message: e.message };
    }
  },

  // GOVERNMENT SCHEMES & APPLICATIONS
  getSchemes: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getSchemes error:', e);
      return { success: false, message: e.message, data: [] };
    }
  },

  getSchemeById: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/${id}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getSchemeById error:', e);
      return { success: false, message: e.message };
    }
  },

  applyScheme: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/apply`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('applyScheme error:', e);
      return { success: false, message: e.message };
    }
  },

  getMyApplications: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/applications/my`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getMyApplications error:', e);
      return { success: false, message: e.message, data: [] };
    }
  },

  deleteSchemeApplication: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/applications/${id}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('deleteSchemeApplication error:', e);
      return { success: false, message: e.message };
    }
  },

  getSchemeRecommendations: async (params = {}, token) => {
    try {
      const query = new URLSearchParams(params).toString();
      const url = `${API_BASE_URL}/schemes/recommendations${query ? `?${query}` : ''}`;
      const res = await fetch(url, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      console.error('getSchemeRecommendations error:', e);
      return { success: false, message: e.message, allRecommendations: [], topRecommendations: [] };
    }
  },

  recommendSchemes: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/schemes/recommendations`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      console.error('recommendSchemes error:', e);
      return { success: false, message: e.message, allRecommendations: [], topRecommendations: [] };
    }
  },

  submitFeedbackForm: async (data, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/feedbacks`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(data)
      });
      return await res.json();
    } catch (e) {
      console.error('submitFeedbackForm error:', e);
      return { success: false, message: e.message };
    }
  },

  // Flower & Plant Intelligence (Locations, Catalog, Recommendations, Compare)
  getLocationStates: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/locations/states`);
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  getLocationDistricts: async (stateId = '') => {
    try {
      const qs = stateId ? `?stateId=${encodeURIComponent(stateId)}` : '';
      const res = await fetch(`${API_BASE_URL}/locations/districts${qs}`);
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  getLocationTaluks: async (districtId) => {
    try {
      const res = await fetch(`${API_BASE_URL}/locations/taluks?districtId=${encodeURIComponent(districtId)}`);
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  getLocationVillages: async (talukId, q = '') => {
    try {
      const qs = new URLSearchParams({ talukId });
      if (q) qs.append('q', q);
      const res = await fetch(`${API_BASE_URL}/locations/villages?${qs.toString()}`);
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  searchLocations: async ({ q = '', pin = '' } = {}) => {
    try {
      const qs = new URLSearchParams();
      if (q) qs.append('q', q);
      if (pin) qs.append('pin', pin);
      const res = await fetch(`${API_BASE_URL}/locations/search?${qs.toString()}`);
      return await res.json();
    } catch (e) {
      return { success: false, data: { districts: [], taluks: [], villages: [] }, message: e.message };
    }
  },

  getFlowers: async ({ category = '', q = '', stateId = '', districtId = '' } = {}) => {
    try {
      const qs = new URLSearchParams();
      if (category) qs.append('category', category);
      if (q) qs.append('q', q);
      if (stateId) qs.append('stateId', stateId);
      if (districtId) qs.append('districtId', districtId);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      const res = await fetch(`${API_BASE_URL}/flowers${suffix}`);
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  getFlowerDetail: async (slug) => {
    try {
      const res = await fetch(`${API_BASE_URL}/flowers/${encodeURIComponent(slug)}`);
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  getFlowerRecommendations: async (filters = {}) => {
    try {
      const res = await fetch(`${API_BASE_URL}/flowers/recommendations`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(filters)
      });
      return await res.json();
    } catch (e) {
      return { success: false, recommendations: [], message: e.message };
    }
  },

  compareFlowerVarieties: async (varietyIds = []) => {
    try {
      const res = await fetch(`${API_BASE_URL}/flowers/compare`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ varietyIds })
      });
      return await res.json();
    } catch (e) {
      return { success: false, items: [], message: e.message };
    }
  },

  // Phase 4–7: AI Plant Identification, Disease Diagnosis, Fertilizer Calculator, Farms & Recovery
  identifyPlant: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/identify`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  listPlantIdentifications: async (token, limit = 50) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/identifications?limit=${encodeURIComponent(limit)}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  getPlantIdentificationById: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/identifications/${encodeURIComponent(id)}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  correctPlantIdentification: async (id, payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/identifications/${encodeURIComponent(id)}/correct`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  deletePlantIdentification: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/identifications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  diagnosePlantHealth: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/diagnose`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  listPlantHealthReports: async (token, limit = 50) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/health-reports?limit=${encodeURIComponent(limit)}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  deletePlantHealthReport: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/health-reports/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  calculateFertilizer: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/calculate-fertilizer`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  listFertilizerHistory: async (token, limit = 50) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/fertilizer-history?limit=${encodeURIComponent(limit)}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  deleteFertilizerHistory: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/fertilizer-history/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  listFlowerFarms: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/farms`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  createFlowerFarm: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/farms`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  deleteFlowerFarm: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/farms/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  listRecoveryPlans: async (token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/recovery-plans`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, data: [], message: e.message };
    }
  },

  createRecoveryPlan: async (payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/recovery-plans`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  getRecoveryPlanById: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/recovery-plans/${encodeURIComponent(id)}`, {
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  updateRecoveryPlan: async (id, payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/recovery-plans/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  toggleRecoveryTask: async (planId, taskId, isCompleted, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/recovery-plans/${encodeURIComponent(planId)}/tasks/${encodeURIComponent(taskId)}`, {
        method: 'PATCH',
        headers: getHeaders(token),
        body: JSON.stringify({ isCompleted })
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  addRecoveryProgress: async (planId, payload, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/recovery-plans/${encodeURIComponent(planId)}/progress`, {
        method: 'POST',
        headers: getHeaders(token),
        body: JSON.stringify(payload)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  deleteRecoveryPlan: async (id, token) => {
    try {
      const res = await fetch(`${API_BASE_URL}/plant-intel/recovery-plans/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: getHeaders(token)
      });
      return await res.json();
    } catch (e) {
      return { success: false, message: e.message };
    }
  }
};
