import { getQueryDb } from '../models/Query.js';
import { getUserDb } from '../models/User.js';
import { getExpertDb } from '../models/Expert.js';
import { getFarmerDb } from '../models/Farmer.js';
import AIService from '../services/AIService.js';
import ExpertService from '../services/ExpertService.js';
import ProviderFactory from '../services/ai/ProviderFactory.js';
import { formatFarmerContext } from '../services/ai/OpenAIProvider.js';

export const submitQuery = async (req, res) => {
  try {
    const { query, text, language = 'en', voice = '', image = '', crop = '', conversationHistory = [] } = req.body;
    const queryText = (query || text || '').trim();

    if (!queryText && !image && !voice) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_QUERY',
        message: 'Please provide a typed question, voice recording, or crop image.'
      });
    }

    const userId = req.user ? (req.user.id || req.user._id) : 'guest_farmer';
    const district = req.user ? req.user.district : 'Kottayam';
    const farmerName = req.user ? (req.user.fullName || req.user.name) : 'Farmer';

    const QueryDb = getQueryDb();
    const FarmerDb = getFarmerDb();
    
    // Fetch latest farmer profile details
    const farmerProfile = await FarmerDb.findOne({ userId });
    
    const contextParams = {
      farmSize: farmerProfile ? farmerProfile.farmSize : '2.5',
      soilType: farmerProfile ? farmerProfile.soilType : 'Loamy',
      primaryCrop: crop || (farmerProfile ? farmerProfile.primaryCrop : 'Banana'),
      irrigationType: farmerProfile ? farmerProfile.irrigationType : 'Well',
      farmingExperience: farmerProfile ? farmerProfile.farmingExperience : '5',
      district: district || 'Kottayam',
      state: farmerProfile ? farmerProfile.state : 'Kerala'
    };

    const formattedCtx = formatFarmerContext({ ...farmerProfile, ...contextParams });

    // Deduplication check: check if the farmer submitted an identical query in the last 10 seconds
    if (queryText && userId !== 'guest_farmer') {
      const existingRecentQueries = await QueryDb.find({
        user_id: userId,
        query: queryText
      });
      if (existingRecentQueries && existingRecentQueries.length > 0) {
        const sorted = existingRecentQueries.sort((a, b) => new Date(b.createdAt || b.created_at) - new Date(a.createdAt || a.created_at));
        const latest = sorted[0];
        const createdTime = new Date(latest.createdAt || latest.created_at).getTime();
        if (Date.now() - createdTime < 10000) {
          console.log(`ℹ️ [submitQuery] Deduplicating rapid repeat submission for queryId=${latest.id}`);
          let existingAssignment = null;
          if (latest.expert_id) {
            const ExpertDb = getExpertDb();
            const expProfile = await ExpertDb.findOne({ userId: latest.expert_id });
            existingAssignment = {
              assigned: true,
              expertId: latest.expert_id,
              expertName: latest.expert_name,
              specialization: expProfile ? expProfile.specialization : (latest.domain || 'Agricultural Specialist'),
              status: 'EXPERT_ASSIGNED',
              assignedAt: latest.updatedAt || latest.createdAt
            };
          }
          return res.status(200).json({
            success: true,
            status: latest.status,
            expert_required: Boolean(latest.expert_required),
            domain: latest.domain,
            complexity: latest.complexity,
            confidence: Math.round((latest.confidence || 0.9) * 100),
            crop: latest.crop,
            problem: latest.intent || latest.query,
            solution: latest.response,
            answer: latest.response,
            responseText: latest.response,
            data: latest,
            assignedExpert: existingAssignment ? { name: existingAssignment.expertName, specialization: existingAssignment.specialization, status: existingAssignment.status, assignedAt: existingAssignment.assignedAt } : null,
            expertAssignment: existingAssignment || { assigned: false, expertId: null, expertName: null, specialization: null, status: 'EXPERT_PENDING', assignedAt: null },
            message: 'Query response retrieved.'
          });
        }
      }
    }

    // 1. Send query to AI Advisory Engine (Sections 4, 5, 21)
    const provider = ProviderFactory.getProvider();
    let structuredAdvisory = null;
    let imageAnalysis = null;

    if (image) {
      imageAnalysis = await AIService.analyzePlantImage({ image, language, context: contextParams });
      const symptomsStr = imageAnalysis.observedSymptoms && imageAnalysis.observedSymptoms.length > 0
        ? imageAnalysis.observedSymptoms.join(', ')
        : 'Foliar anomalies';
      const conditionsStr = imageAnalysis.possibleConditions && imageAnalysis.possibleConditions.length > 0
        ? imageAnalysis.possibleConditions.join(' or ')
        : 'pathological stress';

      structuredAdvisory = {
        domain: 'Disease Control',
        complexity: imageAnalysis.severity === 'Critical' ? 'Complex' : 'Medium',
        confidence: (imageAnalysis.confidence || 85) / 100,
        crop: imageAnalysis.crop || formattedCtx.crop,
        problem: imageAnalysis.diseaseName || 'Plant Foliar Condition',
        reason: `Observed symptoms: ${symptomsStr}. This is likely caused by: ${conditionsStr}.`,
        solution: imageAnalysis.recommendations ? imageAnalysis.recommendations.join('\n') : 'Apply organic bio-control spray',
        steps: imageAnalysis.recommendations || ['Inspect foliage', 'Spray bio-control agent'],
        prevention: imageAnalysis.preventiveMeasures ? imageAnalysis.preventiveMeasures.join('\n') : null,
        expertRequired: Boolean(imageAnalysis.expertRequired || (imageAnalysis.confidence && imageAnalysis.confidence < 75)),
        answer: imageAnalysis.recommendations ? imageAnalysis.recommendations.join(' ') : 'Plant image analyzed.'
      };
    } else {
      let retrievedDocs = [];
      try {
        const { getKnowledgeBaseDb } = await import('../models/KnowledgeBase.js');
        const KBDb = getKnowledgeBaseDb();
        const allDocs = await KBDb.find({});
        if (allDocs && allDocs.length > 0) {
          const qLower = queryText.toLowerCase();
          retrievedDocs = allDocs.filter(doc => {
            const docProblem = (doc.problem || '').toLowerCase();
            const docCrop = (doc.crop || '').toLowerCase();
            
            // Match if the query explicitly mentions the specific problem name
            const mentionsProblem = docProblem && qLower.includes(docProblem);
            
            // Match if the crop is mentioned AND some specific symptom keyword is matched
            const mentionsCrop = docCrop && qLower.includes(docCrop);
            const matchesSymptoms = doc.symptoms && doc.symptoms.some(s => {
              const words = s.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/);
              return words.some(w => w.length > 4 && qLower.includes(w));
            });

            return mentionsProblem || (mentionsCrop && matchesSymptoms);
          }).slice(0, 2);
        }
      } catch (e) {
        console.warn('[submitQuery] Knowledge Base notice:', e.message);
      }

      try {
        structuredAdvisory = await provider.generateStructuredAdvisory({
          query: queryText,
          language,
          farmerContext: contextParams,
          retrievedDocs,
          conversationHistory
        });
      } catch (err) {
        console.warn(`[submitQuery] Primary AI Provider (${provider.name}) error: ${err.message}. Using intelligent botanical advisory fallback.`);
        const localProvider = ProviderFactory.providers.get('local');
        structuredAdvisory = await localProvider.generateStructuredAdvisory({
          query: queryText,
          language,
          farmerContext: contextParams,
          retrievedDocs
        });
      }
    }

    const confidenceVal = typeof structuredAdvisory.confidence === 'number'
      ? (structuredAdvisory.confidence <= 1.0 ? structuredAdvisory.confidence : structuredAdvisory.confidence / 100)
      : 0.90;

    // Evidence-based Crop Validation: Check if a crop was explicitly selected or mentioned in query text
    const selectedCropParam = contextParams.primaryCrop || req.body.crop || '';
    const isExplicitCropSelected = selectedCropParam && !['auto-detect crop', 'auto-detect', 'general crop', 'crop', 'all crops', 'not specified'].includes(selectedCropParam.toLowerCase());
    
    const knownCrops = ['banana', 'tomato', 'paddy', 'rice', 'chilli', 'coconut', 'pepper', 'cardamom', 'sugarcane', 'cotton', 'maize', 'wheat', 'potato', 'onion'];
    const queryTextLower = queryText.toLowerCase();
    const mentionedCrop = knownCrops.find(c => queryTextLower.includes(c));

    let verifiedCrop = 'Not specified';
    if (mentionedCrop) {
      verifiedCrop = mentionedCrop.charAt(0).toUpperCase() + mentionedCrop.slice(1);
    } else if (isExplicitCropSelected) {
      verifiedCrop = selectedCropParam;
    } else if (structuredAdvisory.crop && !['crop', 'general farm', 'auto-detect crop', 'general crop', 'not specified', 'null'].includes(structuredAdvisory.crop.toLowerCase())) {
      if (mentionedCrop) {
        verifiedCrop = structuredAdvisory.crop;
      }
    }

    structuredAdvisory.crop = verifiedCrop;

    const isComplex = structuredAdvisory.complexity === 'Complex';
    const isLowConfidence = confidenceVal < 0.75;
    const forceExpert = req.body.expert_required === true || req.body.expert_required === 1 || req.body.expert_required === '1' || req.body.expert_required === 'true';
    const routeToExpert = Boolean(structuredAdvisory.expertRequired || isComplex || isLowConfidence || forceExpert);

    const queryStatus = routeToExpert ? 'PENDING_EXPERT' : 'AI_RESOLVED';

    // 3. Save query to MySQL `queries` table (Section 13)
    const queryId = 'q_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    const queryData = {
      id: queryId,
      user_id: userId,
      farmer_id: farmerProfile ? farmerProfile.farmerId : 'FMR-10001',
      farmer_name: farmerName,
      query: queryText,
      query_text: queryText,
      crop: verifiedCrop,
      language,
      voice: voice || '',
      image: image || '',
      domain: structuredAdvisory.domain || 'General Agriculture',
      intent: structuredAdvisory.problem || 'Agronomic Advice',
      complexity: structuredAdvisory.complexity || 'Simple',
      confidence: confidenceVal,
      expert_required: routeToExpert ? 1 : 0,
      district: formattedCtx.district,
      response: structuredAdvisory.answer || structuredAdvisory.solution,
      ai_response: JSON.stringify(structuredAdvisory),
      expert_response: null,
      status: queryStatus
    };

    const savedQuery = await QueryDb.create(queryData);

    // 4. Expert Routing Escalation (Sections 10, 11)
    let assignedExpertInfo = null;
    let expertAssignment = {
      assigned: false,
      expertId: null,
      expertName: null,
      specialization: null,
      status: routeToExpert ? 'EXPERT_PENDING' : 'AI_RESOLVED',
      assignedAt: null
    };

    if (routeToExpert) {
      console.log(`⚠️ Escalating query ${queryId} (Complexity: ${structuredAdvisory.complexity}, Confidence: ${(confidenceVal * 100).toFixed(0)}%) to Expert Portal.`);
      try {
        const routeResult = await ExpertService.routeQueryToExpert(queryId);
        if (routeResult) {
          if (routeResult.expertAssignment) {
            expertAssignment = routeResult.expertAssignment;
          }
          if (routeResult.expert) {
            assignedExpertInfo = {
              name: routeResult.expert.name || routeResult.expert.fullName,
              specialization: routeResult.expert.specialization,
              status: expertAssignment.status,
              assignedAt: expertAssignment.assignedAt
            };
          }
        }
      } catch (err) {
        console.warn('[submitQuery] Expert routing notice:', err.message);
      }
    }

    const updatedQuery = await QueryDb.findById(queryId);

    return res.status(200).json({
      success: true,
      status: routeToExpert ? expertAssignment.status : queryStatus,
      expert_required: routeToExpert,
      domain: structuredAdvisory.domain,
      complexity: structuredAdvisory.complexity,
      confidence: Math.round(confidenceVal * 100),
      crop: structuredAdvisory.crop,
      problem: structuredAdvisory.problem,
      reason: structuredAdvisory.reason,
      solution: structuredAdvisory.solution,
      steps: structuredAdvisory.steps || [],
      prevention: structuredAdvisory.prevention,
      answer: structuredAdvisory.answer || structuredAdvisory.solution,
      responseText: structuredAdvisory.answer || structuredAdvisory.solution,
      diagnostics: {
        provider: provider.name,
        model: provider.getModel ? provider.getModel() : 'Gemini'
      },
      data: updatedQuery || savedQuery,
      assignedExpert: assignedExpertInfo,
      expertAssignment,
      message: routeToExpert
        ? (expertAssignment.assigned
            ? `Your query is complex and has been escalated to ${assignedExpertInfo?.name} (${assignedExpertInfo?.specialization}) for specialist review.`
            : 'Your query is complex and has been added to the expert queue. A specialist will be assigned.')
        : 'AI Advisory Response generated successfully.'
    });
  } catch (error) {
    console.error('Submit query error:', error);
    const errCode = error.code || 'AI_SERVICE_UNAVAILABLE';
    let message = error.message || 'The AI service is temporarily unavailable.';

    if (errCode === 'AI_QUOTA_EXCEEDED' || message.includes('Quota') || message.includes('credits') || message.includes('limit')) {
      message = 'AI Advisory Temporarily Unavailable. Our AI advisory service is temporarily unavailable. Please try again later.';
    } else if (errCode === 'AI_NOT_CONFIGURED') {
      message = 'OpenAI API key is not configured. Add OPENAI_API_KEY to backend environment (.env file).';
    } else if (errCode === 'AI_AUTHENTICATION_ERROR') {
      message = 'OpenAI API authentication failed.';
    }

    return res.status(500).json({
      success: false,
      error: errCode,
      message
    });
  }
};

export const getMyQueries = async (req, res) => {
  try {
    const QueryDb = getQueryDb();
    const ExpertDb = getExpertDb();
    const queries = await QueryDb.find({ user_id: req.user.id });

    const enriched = await Promise.all(queries.map(async (q) => {
      const qObj = { ...q };
      if (q.expert_id) {
        const exp = await ExpertDb.findOne({ userId: q.expert_id });
        if (exp) {
          qObj.expertSpecialization = exp.specialization;
        }
      }
      return qObj;
    }));

    enriched.sort((a, b) => new Date(b.createdAt || b.created_at) - new Date(a.createdAt || a.created_at));
    res.status(200).json({ success: true, count: enriched.length, data: enriched });
  } catch (error) {
    console.error('Get my queries error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpertQueries = async (req, res) => {
  try {
    const QueryDb = getQueryDb();
    const FarmerDb = getFarmerDb();
    const UserDb = getUserDb();

    const queries = await QueryDb.find({ expert_id: req.user.id });

    const enrichedQueries = [];
    for (const q of queries) {
      const farmer = await FarmerDb.findOne({ userId: q.user_id });
      const user = await UserDb.findById(q.user_id);
      
      const qObj = JSON.parse(JSON.stringify(q));
      const formattedCtx = formatFarmerContext(farmer || {});

      enrichedQueries.push({
        ...qObj,
        farmerProfile: {
          primaryCrop: farmer ? farmer.primaryCrop : 'Banana',
          soilType: farmer ? farmer.soilType : 'Loamy',
          irrigationType: farmer ? farmer.irrigationType : 'Well',
          farmingExperience: farmer ? farmer.farmingExperience : '5',
          district: formattedCtx.district,
          state: formattedCtx.state,
          location: formattedCtx.location
        }
      });
    }

    enrichedQueries.sort((a, b) => new Date(b.createdAt || b.created_at) - new Date(a.createdAt || a.created_at));
    res.status(200).json({ success: true, count: enrichedQueries.length, data: enrichedQueries });
  } catch (error) {
    console.error('Get expert queries error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getQueryBrief = async (req, res) => {
  try {
    const QueryDb = getQueryDb();
    const query = await QueryDb.findById(req.params.id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    const provider = ProviderFactory.getProvider();
    const brief = await provider.generateExpertBrief(
      { name: query.farmer_name, district: query.district, primaryCrop: query.crop },
      { query: query.query || query.query_text },
      query.response
    );

    res.status(200).json({ success: true, brief });
  } catch (error) {
    console.error('Get brief error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const resolveQuery = async (req, res) => {
  try {
    const { response, solution, steps } = req.body;
    const expertAnswer = response || solution || (Array.isArray(steps) ? steps.join('. ') : 'Expert recommendation provided.');
    
    const QueryDb = getQueryDb();
    const query = await QueryDb.findById(req.params.id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    if (query.expert_id && String(query.expert_id) !== String(req.user.id)) {
      return res.status(403).json({ success: false, message: 'Forbidden: You are not authorized to manage this case' });
    }

    const now = new Date();
    const mysqlTimestamp = now.toISOString().slice(0, 19).replace('T', ' ');

    const updatedQuery = await QueryDb.findByIdAndUpdate(req.params.id, {
      response: expertAnswer,
      expert_response: expertAnswer,
      status: 'EXPERT_ANSWERED',
      resolved_at: mysqlTimestamp
    });

    try {
      const { MySQLCollection } = await import('../config/db.js');
      const ExpertResponseDb = new MySQLCollection('expert_responses');
      const ExpertCaseDb = new MySQLCollection('expert_cases');

      const existingResp = await ExpertResponseDb.findOne({ query_id: query.id });
      if (!existingResp) {
        await ExpertResponseDb.create({
          id: 'resp_' + Math.random().toString(36).substring(2, 9),
          query_id: query.id,
          farmer_id: query.farmer_id || 'FMR-10001',
          expert_id: req.user.id,
          response: expertAnswer
        });
      }

      const expertCase = await ExpertCaseDb.findOne({ query_id: query.id });
      if (expertCase) {
        await ExpertCaseDb.findByIdAndUpdate(expertCase.id, {
          status: 'resolved'
        });
      }
    } catch (dbErr) {
      console.warn('⚠️ Failed to sync expert response details:', dbErr.message);
    }

    await ExpertService.releaseExpertWorkload(req.user.id);

    res.status(200).json({ success: true, data: updatedQuery, status: 'EXPERT_ANSWERED', message: 'Expert response submitted successfully.' });
  } catch (error) {
    console.error('Resolve query error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const escalateQuery = async (req, res) => {
  try {
    const QueryDb = getQueryDb();
    const query = await QueryDb.findById(req.params.id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    const updatedQuery = await QueryDb.findByIdAndUpdate(req.params.id, {
      status: 'PENDING_EXPERT'
    });

    res.status(200).json({ success: true, data: updatedQuery, message: 'Query escalated successfully.' });
  } catch (error) {
    console.error('Escalate query error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const submitFeedback = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const QueryDb = getQueryDb();

    const updatedQuery = await QueryDb.findByIdAndUpdate(req.params.id, {
      feedback: { rating: Number(rating), comment }
    });

    res.status(200).json({ success: true, data: updatedQuery, message: 'Feedback recorded successfully.' });
  } catch (error) {
    console.error('Feedback submit error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpertLeaderboard = async (req, res) => {
  try {
    const ExpertDb = getExpertDb();
    const UserDb = getUserDb();

    const experts = await ExpertDb.find({});
    const users = await UserDb.find({ role: 'expert', status: 'active' });

    const leaderboard = experts.map(exp => {
      const u = users.find(user => (user.id === exp.userId || user._id.toString() === exp.userId));
      if (!u) return null;
      return {
        name: u.fullName,
        specialization: exp.specialization,
        resolvedCount: exp.resolvedQueries || 0,
        rating: 4.8,
        badges: (exp.resolvedQueries || 0) > 5 ? ['Fast Responder', 'Disease Guru'] : ['Monsoon Expert']
      };
    }).filter(Boolean);

    leaderboard.sort((a, b) => b.resolvedCount - a.resolvedCount);

    res.status(200).json({ success: true, leaderboard });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getQueryStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const FarmerDb = getFarmerDb();
    const farmerProfile = await FarmerDb.findOne({ userId });
    
    const farmerId = farmerProfile ? farmerProfile.farmerId : 'FMR-10001';
    
    const { getDb } = await import('../config/db.js');
    const db = getDb();
    
    const sql = `
      SELECT
        COUNT(*) AS total,
        SUM(
          CASE
            WHEN status IN ('AI_RESOLVED', 'EXPERT_ANSWERED', 'resolved_ai', 'resolved_expert', 'resolved', 'RESOLVED')
            THEN 1
            ELSE 0
          END
        ) AS resolved
      FROM queries
      WHERE farmer_id = ? OR user_id = ?
    `;
    
    const [rows] = await db.query(sql, [farmerId, userId]);
    const stats = rows[0] || { total: 0, resolved: 0 };
    const total = Number(stats.total || 0);
    const resolved = Number(stats.resolved || 0);
    const pending = total - resolved;
    
    res.status(200).json({
      success: true,
      data: {
        total,
        resolved,
        pending
      }
    });
  } catch (error) {
    console.error('Get query stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const translateText = async (req, res) => {
  try {
    const { text, targetLang, srcLang } = req.body;
    if (!text) {
      return res.status(400).json({ success: false, message: 'Text is required.' });
    }
    const result = await AIService.translateText(text, targetLang || 'en', srcLang);
    res.status(200).json(result);
  } catch (error) {
    console.error('Translation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteQuery = async (req, res) => {
  try {
    const { id } = req.params;
    const QueryDb = getQueryDb();
    const query = await QueryDb.findOne({ id });

    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    // Authorization check: User can only delete their own queries
    if (query.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this query' });
    }

    await QueryDb.deleteOne({ id });
    res.status(200).json({ success: true, message: 'AI support interaction deleted successfully.' });
  } catch (error) {
    console.error('Delete query error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
