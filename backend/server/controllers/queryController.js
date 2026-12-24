import axios from 'axios';
import { getQueryDb } from '../models/Query.js';
import { getUserDb } from '../models/User.js';
import { getExpertDb } from '../models/Expert.js';
import { getFarmerDb } from '../models/Farmer.js';
import AIService from '../services/AIService.js';
import ExpertService from '../services/ExpertService.js';
import ProviderFactory from '../services/ai/ProviderFactory.js';
import { formatFarmerContext } from '../services/ai/OpenAIProvider.js';

export const resolveQueryType = (q) => {
  if (!q) return 'AI_ADVISORY';
  const raw = (q.query_type || q.queryType || '').toUpperCase().trim();
  if (raw === 'DIRECT_FARMER' || raw === 'DIRECT' || raw === 'DIRECT FARMER') return 'DIRECT_FARMER';
  if (raw === 'AI_ADVISORY' || raw === 'AI' || raw === 'AI ADVISORY') return 'AI_ADVISORY';

  // Smart fallback based on query complexity or AI confidence
  const conf = q.ai_confidence !== undefined ? q.ai_confidence : q.confidence;
  const isLowConf = conf !== undefined && (conf <= 0.75 || (conf > 1 && conf <= 75));
  const isComplex = q.complexity === 'Complex' || q.status === 'escalated' || q.status === 'ESCALATED';

  return (isComplex || isLowConf) ? 'DIRECT_FARMER' : 'AI_ADVISORY';
};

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
    let isFallback = provider.name === 'LocalModel';
    let usedProviderName = provider.name;
    let usedModelName = provider.getModel ? provider.getModel() : 'unknown';
    let fallbackReason = isFallback ? 'Local fallback provider configured' : null;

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
        console.warn(`[submitQuery] Primary AI Provider (${provider.name}) error: ${err.message}.`);
        fallbackReason = err.message;
        const aiServiceUrl = (process.env.AI_SERVICE_URL || '').trim().replace(/\/+$/, '');
        let pythonHandled = false;

        if (aiServiceUrl) {
          try {
            const isLoopback = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(aiServiceUrl);
            const pyRes = await axios.post(
              `${aiServiceUrl}/api/process`,
              { query: queryText, language, context: contextParams },
              { timeout: 10000, ...(isLoopback ? { proxy: false } : {}) }
            );
            if (pyRes.data && pyRes.data.success && pyRes.data.response) {
              structuredAdvisory = {
                domain: pyRes.data.domain || 'General Agriculture',
                complexity: pyRes.data.complexity || 'Simple',
                confidence: pyRes.data.confidence || 80,
                crop: contextParams.primaryCrop || 'General Crop',
                problem: pyRes.data.intent || 'Agronomic Advisory',
                reason: 'Processed via AgriSaarthi Python AI & RAG Engine',
                solution: pyRes.data.response,
                steps: [pyRes.data.response],
                prevention: null,
                answer: pyRes.data.response
              };
              usedProviderName = 'Python-AI-Engine';
              usedModelName = 'Flask-RAG-NLP';
              isFallback = false;
              pythonHandled = true;
            }
          } catch (pyErr) {
            console.warn(`[submitQuery] Python AI fallback (${aiServiceUrl}) failed: ${pyErr.message}`);
          }
        }

        if (!pythonHandled) {
          const localProvider = ProviderFactory.providers.get('local');
          structuredAdvisory = await localProvider.generateStructuredAdvisory({
            query: queryText,
            language,
            farmerContext: contextParams,
            retrievedDocs
          });
          usedProviderName = localProvider.name;
          usedModelName = localProvider.getModel ? localProvider.getModel() : 'local-rag-v1';
          isFallback = true;
        }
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

    // MANDATORY BUSINESS RULE 1 & 6:
    // EVERY query submitted through Farmer AI Advisory MUST be sent to the Expert side.
    // There is NO AI confidence threshold for expert routing (whether 0% or 100%).
    const routeToExpert = true;
    const queryStatus = 'EXPERT_PENDING';

    // 3. Save query with unified Query ID (Section 10, 11)
    const queryYear = new Date().getFullYear();
    const querySeq = String(Date.now()).slice(-6);
    const queryId = `QRY-${queryYear}-${querySeq}`;

    const aiAnswer = structuredAdvisory.answer || structuredAdvisory.solution || 'Immediate AI Advisory response generated.';

    const queryData = {
      id: queryId,
      query_id: queryId,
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
      category: structuredAdvisory.domain || 'Crop Health',
      intent: structuredAdvisory.problem || 'Agronomic Advice',
      complexity: structuredAdvisory.complexity || 'Simple',
      confidence: confidenceVal,
      ai_confidence: confidenceVal,
      expert_required: 1, // MANDATORY: 100% of queries require expert routing
      query_type: (req.body.query_type === 'DIRECT_FARMER' || req.body.queryType === 'DIRECT_FARMER' || req.body.isDirectFarmer || structuredAdvisory.complexity === 'Complex' || confidenceVal < 0.75) ? 'DIRECT_FARMER' : 'AI_ADVISORY',
      district: formattedCtx.district,
      response: aiAnswer,
      ai_response: aiAnswer,
      expert_response: null,
      expert_private_notes: null,
      expert_ai_analysis: null,
      status: 'EXPERT_PENDING'
    };

    const savedQuery = await QueryDb.create(queryData);

    // 4. Expert Routing (Sections 6, 7, 10, 11) - ALWAYS execute
    let assignedExpertInfo = null;
    let expertAssignment = {
      assigned: false,
      expertId: null,
      expertName: null,
      specialization: null,
      status: 'EXPERT_PENDING',
      assignedAt: null
    };

    console.log(`📡 [AgriSaarthi] Routing query ${queryId} (AI Confidence: ${(confidenceVal * 100).toFixed(0)}%) to Expert Portal.`);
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
      isFallback: Boolean(isFallback || imageAnalysis?.diagnostics?.provider === 'local'),
      aiStatus: (isFallback || imageAnalysis?.diagnostics?.provider === 'local') ? 'fallback' : 'live',
      diagnostics: {
        provider: imageAnalysis?.diagnostics?.provider || usedProviderName,
        model: imageAnalysis?.diagnostics?.model || usedModelName,
        isFallback: Boolean(isFallback || imageAnalysis?.diagnostics?.provider === 'local'),
        fallbackReason: fallbackReason || undefined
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

      // CRITICAL PRIVACY RULE 6 & 49: Private notes must NEVER be returned to the farmer
      delete qObj.expert_private_notes;
      delete qObj.expertPrivateNotes;

      qObj.queryId = q.query_id || q.id;
      qObj.aiResponse = q.ai_response || q.response;
      qObj.expertResponse = q.expert_response || null;
      qObj.aiConfidence = q.ai_confidence !== undefined ? q.ai_confidence : q.confidence;
      qObj.queryType = resolveQueryType(q);
      qObj.query_type = qObj.queryType;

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

    const { search = '', status = '', queryType = '', crop = '', district = '' } = req.query;

    const allQueries = await QueryDb.find({});

    // Filter queries assigned to this expert OR unassigned in the expert pool
    let matchingQueries = allQueries.filter(q => {
      const isAssignedToMe = q.expert_id === req.user.id;
      const isPendingUnassigned = !q.expert_id && (q.status === 'EXPERT_PENDING' || q.status === 'pending_expert');
      const isAdmin = req.user.role === 'admin';
      return isAssignedToMe || isPendingUnassigned || isAdmin;
    });

    // Filter by Query Type (Section 16: AI Advisory and Direct Farmer Query)
    if (queryType && queryType.toLowerCase() !== 'all') {
      const normalizedTarget = queryType.toUpperCase().replace(/\s+/g, '_');
      matchingQueries = matchingQueries.filter(q => {
        const resolved = resolveQueryType(q);
        return resolved === normalizedTarget ||
               (normalizedTarget.includes('DIRECT') && resolved === 'DIRECT_FARMER') ||
               (normalizedTarget.includes('AI') && resolved === 'AI_ADVISORY');
      });
    }

    // Filter by Status (Pending, In Progress, Solved, Escalated)
    if (status && status.toLowerCase() !== 'all') {
      const s = status.toUpperCase();
      matchingQueries = matchingQueries.filter(q => {
        const qStatus = (q.status || '').toUpperCase();
        if (s === 'PENDING') return ['EXPERT_PENDING', 'PENDING_EXPERT', 'EXPERT_ASSIGNED'].includes(qStatus);
        if (s === 'SOLVED') return ['EXPERT_SOLVED', 'EXPERT_ANSWERED', 'RESOLVED'].includes(qStatus);
        if (s === 'IN_PROGRESS') return qStatus === 'IN_PROGRESS' || qStatus === 'EXPERT_ASSIGNED';
        if (s === 'ESCALATED') return qStatus === 'ESCALATED';
        return qStatus === s;
      });
    }

    // Filter by Crop
    if (crop && crop.toLowerCase() !== 'all') {
      matchingQueries = matchingQueries.filter(q => (q.crop || '').toLowerCase().includes(crop.toLowerCase()));
    }

    // Filter by District
    if (district && district.toLowerCase() !== 'all') {
      matchingQueries = matchingQueries.filter(q => (q.district || '').toLowerCase() === district.toLowerCase());
    }

    // Search Filter across Query ID, Farmer Name, Question, Crop, Category, District, AI Response
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      matchingQueries = matchingQueries.filter(q => 
        (q.id || '').toLowerCase().includes(term) ||
        (q.query_id || '').toLowerCase().includes(term) ||
        (q.farmer_name || '').toLowerCase().includes(term) ||
        (q.query || '').toLowerCase().includes(term) ||
        (q.query_text || '').toLowerCase().includes(term) ||
        (q.crop || '').toLowerCase().includes(term) ||
        (q.domain || '').toLowerCase().includes(term) ||
        (q.district || '').toLowerCase().includes(term) ||
        (q.response || '').toLowerCase().includes(term) ||
        (q.ai_response || '').toLowerCase().includes(term) ||
        (q.expert_response || '').toLowerCase().includes(term)
      );
    }

    const enrichedQueries = [];
    for (const q of matchingQueries) {
      const farmer = await FarmerDb.findOne({ userId: q.user_id });
      const user = await UserDb.findById(q.user_id);
      
      const qObj = JSON.parse(JSON.stringify(q));
      const formattedCtx = formatFarmerContext(farmer || {});

      const resolvedType = resolveQueryType(q);
      const rawConf = q.ai_confidence !== undefined ? q.ai_confidence : q.confidence;
      let confPercent = 0;
      if (rawConf !== undefined && rawConf !== null) {
        confPercent = rawConf <= 1 && rawConf > 0 ? Math.round(rawConf * 100) : Math.round(rawConf);
      }

      enrichedQueries.push({
        ...qObj,
        queryId: q.query_id || q.id,
        queryType: resolvedType,
        query_type: resolvedType,
        aiResponse: q.ai_response || q.response,
        aiConfidence: confPercent,
        confidence: confPercent,
        expertResponse: q.expert_response,
        expertPrivateNotes: q.expert_private_notes,
        expertAiAnalysis: q.expert_ai_analysis,
        farmerProfile: {
          farmerName: farmer?.fullName || user?.fullName || q.farmer_name,
          phone: user?.phone,
          email: user?.email,
          primaryCrop: farmer ? farmer.primaryCrop : (q.crop || 'General Crop'),
          soilType: farmer ? farmer.soilType : 'Loamy',
          irrigationType: farmer ? farmer.irrigationType : 'Well',
          farmingExperience: farmer ? farmer.farmingExperience : '5',
          farmSize: farmer?.farmSize || '2.5',
          preferredLanguage: user?.language || q.language || 'en',
          district: formattedCtx.district || q.district,
          state: formattedCtx.state || 'Kerala',
          location: formattedCtx.location || q.district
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
    const { 
      response, 
      expertResponse, 
      solution, 
      steps, 
      privateNotes, 
      expertPrivateNotes,
      aiAnalysis 
    } = req.body;

    const expertAnswer = (expertResponse || response || solution || (Array.isArray(steps) ? steps.join('. ') : '')).trim();
    if (!expertAnswer) {
      return res.status(400).json({ success: false, message: 'Expert response message cannot be empty' });
    }
    
    const QueryDb = getQueryDb();
    const query = await QueryDb.findById(req.params.id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    if (query.expert_id && String(query.expert_id) !== String(req.user.id) && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Forbidden: You are not authorized to manage this case' });
    }

    const now = new Date();
    const mysqlTimestamp = now.toISOString().slice(0, 19).replace('T', ' ');

    // MANDATORY RULE 3: AI RESPONSE MUST NEVER BE REPLACED OR OVERWRITTEN!
    // The original AI response remains permanently preserved in ai_response & response.
    // The expert response is permanently stored in expert_response.
    const noteContent = privateNotes !== undefined ? privateNotes : (expertPrivateNotes !== undefined ? expertPrivateNotes : query.expert_private_notes);

    const updatePayload = {
      expert_id: req.user.id,
      expert_name: req.user.fullName || req.user.name || 'Agricultural Expert',
      expert_response: expertAnswer,
      expert_private_notes: noteContent,
      status: 'EXPERT_SOLVED',
      expert_responded_at: mysqlTimestamp,
      resolved_at: mysqlTimestamp
    };

    if (aiAnalysis) {
      updatePayload.expert_ai_analysis = aiAnalysis;
    }

    const updatedQuery = await QueryDb.findByIdAndUpdate(req.params.id, updatePayload);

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
      } else {
        await ExpertResponseDb.findByIdAndUpdate(existingResp.id, { response: expertAnswer });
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

    res.status(200).json({ 
      success: true, 
      data: updatedQuery, 
      status: 'EXPERT_SOLVED', 
      message: 'Expert response submitted successfully. Farmer advisory history updated.' 
    });
  } catch (error) {
    console.error('Resolve query error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const generateExpertDraft = async (req, res) => {
  try {
    const { id } = req.params;
    const { prompt, customInstructions } = req.body;

    const QueryDb = getQueryDb();
    const query = await QueryDb.findById(id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    const FarmerDb = getFarmerDb();
    const farmer = await FarmerDb.findOne({ userId: query.user_id });

    const farmerContext = {
      name: query.farmer_name,
      district: query.district || 'Kerala',
      crop: query.crop || 'Crop',
      soilType: farmer?.soilType || 'Loamy',
      farmSize: farmer?.farmSize || '2.5',
      irrigation: farmer?.irrigationType || 'Well'
    };

    const draftPrompt = `You are an expert agricultural scientist advising a human agricultural specialist in Kerala.
A farmer has submitted the following query:
Farmer: ${farmerContext.name} (${farmerContext.district}, Kerala)
Crop: ${farmerContext.crop}
Soil Type: ${farmerContext.soilType}
Farmer Question: "${query.query || query.query_text}"
Initial AI Advisory given to farmer: "${query.ai_response || query.response}"

Specific Expert Instruction/Query: "${prompt || customInstructions || 'Generate a comprehensive, scientifically sound response draft for this farmer with actionable advice, precautions, and diagnostic questions.'}"

Please generate:
1. DRAFT EXPERT RESPONSE: A professional, clear response draft that the specialist can review, edit, and send to the farmer.
2. SUGGESTED QUESTIONS: 2-3 specific questions the expert should ask the farmer to verify diagnosis.
3. KEY AGRICULTURAL FACTORS: Underlying disease, pest, or nutrient factors to consider.

Keep advice safe and Kerala agricultural best-practice compliant.`;

    const provider = ProviderFactory.getProvider();
    let generatedDraft = '';

    try {
      if (provider.client && provider.client.chat) {
        const completion = await provider.client.chat.completions.create({
          model: provider.getModel ? provider.getModel() : 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are an agricultural research specialist assistant for AgriSaarthi in Kerala.' },
            { role: 'user', content: draftPrompt }
          ],
          temperature: 0.7
        });
        generatedDraft = completion.choices[0].message.content;
      } else {
        throw new Error('LLM client unavailable');
      }
    } catch (e) {
      console.warn('[generateExpertDraft] Using intelligent agricultural draft template:', e.message);
      generatedDraft = `Draft Expert Response:
Based on the symptoms you reported for your ${query.crop || 'crop'} in ${query.district || 'Kerala'}, this condition is likely related to foliar stress or nutrient deficiency under local humid conditions.

Recommended Expert Steps:
1. Closely inspect the underside of leaves for fungal lesions, rust spots, or pest vectors.
2. Ensure clean drainage in the root zone to prevent fungal root rot.
3. Spray organic Pseudomonas fluorescens (@ 20g per litre of water) as a safe biological control.
4. If symptoms persist, please provide a clear close-up photograph of the affected leaf area for closer diagnosis.

Suggested Questions for Farmer:
- What is the current age of your crop?
- When did you last apply organic or chemical fertilizers?`;
    }

    res.status(200).json({
      success: true,
      draft: generatedDraft,
      data: {
        draft: generatedDraft,
        analysis: generatedDraft,
        recommendedQuestions: [
          'What is the current growth stage/age of your crop?',
          'When was the last fertilizer or pesticide application?',
          'Is the issue localized to few plants or spread across the entire plot?'
        ],
        queryId: query.id
      },
      queryId: query.id
    });
  } catch (error) {
    console.error('generateExpertDraft error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

export const saveExpertNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes, expertPrivateNotes } = req.body;

    const QueryDb = getQueryDb();
    const query = await QueryDb.findById(id);
    if (!query) {
      return res.status(404).json({ success: false, message: 'Query not found' });
    }

    const noteContent = notes !== undefined ? notes : expertPrivateNotes;

    await QueryDb.findByIdAndUpdate(id, {
      expert_private_notes: noteContent
    });

    res.status(200).json({
      success: true,
      message: 'Private notes saved. These notes remain strictly confidential to experts and are never visible to the farmer.',
      notes: noteContent
    });
  } catch (error) {
    console.error('saveExpertNotes error:', error);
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
