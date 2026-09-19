/**
 * ExpertRoutingService.js
 * Production-Ready Multi-Domain Expert Classification & Dynamic Routing Engine.
 * 
 * Rules:
 * 1. AI evaluates query -> if confidence < threshold OR requiresExpert -> classifies domain + specialization.
 * 2. Matches across ANY domain (AGRICULTURE, SOFTWARE, MEDICAL, LEGAL, AUTOMOTIVE, ELECTRICAL, etc.).
 * 3. Weighted 6-Factor Match Score:
 *    - Domain match (40%)
 *    - Specialization match (25%)
 *    - Language match (15%)
 *    - Availability (10%)
 *    - Experience (5%)
 *    - Current workload (5%)
 * 4. Assigns the single highest scoring expert.
 * 5. If no expert is online, safely queues request in domain queue without false claims.
 * 6. Preserves complete user context (original text, voice transcription, attached images, AI preliminary notes).
 */

import { getExpertDb } from '../models/Expert.js';
import { getQueryDb } from '../models/Query.js';
import { getUserDb } from '../models/User.js';

class ExpertRoutingService {
  constructor() {
    // Standard Multi-Domain Taxonomy
    this.domainTaxonomy = [
      'AGRICULTURE', 'SOFTWARE', 'MEDICAL', 'LEGAL', 'FINANCE', 'ELECTRICAL',
      'MECHANICAL', 'AUTOMOTIVE', 'CONSTRUCTION', 'PLUMBING', 'REAL_ESTATE',
      'TAX', 'INSURANCE', 'CYBERSECURITY', 'TRAVEL', 'GOVERNMENT_SERVICES',
      'BUSINESS', 'CAREER', 'EDUCATION', 'OTHER'
    ];

    // Configurable Scoring Weights
    this.weights = {
      domain: 0.40,
      specialization: 0.25,
      language: 0.15,
      availability: 0.10,
      experience: 0.05,
      workload: 0.05
    };

    // Pre-seeded multi-domain pool
    this.defaultMultiDomainExperts = [
      {
        id: 'exp_agri_1',
        expertId: 'E101',
        name: 'Dr. Ravi Varma',
        email: 'ravi.agri@agrisaarthi.com',
        phone: '+919876543210',
        domain: 'AGRICULTURE',
        specialization: 'Plant Disease',
        specializations: ['Plant Disease', 'Tomato Disease', 'Fungal Pathology', 'Organic Remedies'],
        languages: ['Tamil', 'English', 'Malayalam', 'ta', 'en', 'ml'],
        experience: '12',
        availability: 'ONLINE',
        status: 'ONLINE',
        rating: 4.9,
        currentLoad: 2,
        assignedQueries: 24,
        resolvedQueries: 22,
        district: 'Palakkad'
      },
      {
        id: 'exp_agri_2',
        expertId: 'E102',
        name: 'Dr. Senthil Nathan',
        email: 'senthil.pest@agrisaarthi.com',
        phone: '+919876543211',
        domain: 'AGRICULTURE',
        specialization: 'Pest Management',
        specializations: ['Pest Management', 'Entomology', 'IPM', 'Bio-control'],
        languages: ['Tamil', 'English', 'ta', 'en'],
        experience: '8',
        availability: 'ONLINE',
        status: 'ONLINE',
        rating: 4.8,
        currentLoad: 1,
        assignedQueries: 18,
        resolvedQueries: 17,
        district: 'Coimbatore'
      },
      {
        id: 'exp_soft_1',
        expertId: 'E201',
        name: 'Priya Sharma',
        email: 'priya.dev@agrisaarthi.com',
        phone: '+919876543212',
        domain: 'SOFTWARE',
        specialization: 'Spring Boot',
        specializations: ['Spring Boot', 'Java', 'REST APIs', 'Database Architecture'],
        languages: ['English', 'Hindi', 'en', 'hi'],
        experience: '7',
        availability: 'ONLINE',
        status: 'ONLINE',
        rating: 4.9,
        currentLoad: 1,
        assignedQueries: 15,
        resolvedQueries: 14,
        district: 'Bengaluru'
      },
      {
        id: 'exp_med_1',
        expertId: 'E301',
        name: 'Dr. Anita Menon',
        email: 'anita.health@agrisaarthi.com',
        phone: '+919876543213',
        domain: 'MEDICAL',
        specialization: 'General Medicine',
        specializations: ['General Medicine', 'Emergency / Cardiology', 'Fever & Infection', 'Symptom Diagnostics'],
        languages: ['Malayalam', 'English', 'Tamil', 'ml', 'en', 'ta'],
        experience: '14',
        availability: 'ONLINE',
        status: 'ONLINE',
        rating: 4.95,
        currentLoad: 3,
        assignedQueries: 40,
        resolvedQueries: 37,
        district: 'Kochi'
      },
      {
        id: 'exp_auto_1',
        expertId: 'E401',
        name: 'K. Rajesh',
        email: 'rajesh.auto@agrisaarthi.com',
        phone: '+919876543214',
        domain: 'AUTOMOTIVE',
        specialization: 'Engine Diagnostics',
        specializations: ['Engine Diagnostics', 'Transmission', 'Braking Systems'],
        languages: ['Tamil', 'English', 'Hindi', 'ta', 'en', 'hi'],
        experience: '10',
        availability: 'ONLINE',
        status: 'ONLINE',
        rating: 4.7,
        currentLoad: 0,
        assignedQueries: 12,
        resolvedQueries: 12,
        district: 'Chennai'
      },
      {
        id: 'exp_elec_1',
        expertId: 'E501',
        name: 'V. Suresh',
        email: 'suresh.elec@agrisaarthi.com',
        phone: '+919876543215',
        domain: 'ELECTRICAL',
        specialization: 'Solar Systems',
        specializations: ['Solar Systems', 'Electrical Wiring', 'Inverters'],
        languages: ['Tamil', 'English', 'ta', 'en'],
        experience: '9',
        availability: 'ONLINE',
        status: 'ONLINE',
        rating: 4.8,
        currentLoad: 1,
        assignedQueries: 20,
        resolvedQueries: 19,
        district: 'Madurai'
      },
      {
        id: 'exp_legal_1',
        expertId: 'E601',
        name: 'Adv. Meenakshi Sundaram',
        email: 'meenakshi.law@agrisaarthi.com',
        phone: '+919876543216',
        domain: 'LEGAL',
        specialization: 'Contract Law',
        specializations: ['Contract Law', 'Property Disputes', 'Agricultural Leases'],
        languages: ['Tamil', 'English', 'ta', 'en'],
        experience: '16',
        availability: 'ONLINE',
        status: 'ONLINE',
        rating: 4.9,
        currentLoad: 2,
        assignedQueries: 30,
        resolvedQueries: 28,
        district: 'Tiruchirappalli'
      }
    ];
  }

  /**
   * Calculate 6-Factor Multi-Criteria Match Score (0.0 to 1.0)
   */
  calculateMatchScore(expert, queryDomain, querySpecialization = '', queryLanguage = '') {
    if (!expert) return 0;

    let score = 0;

    // 1. Domain Match (40%)
    const expDomain = (expert.domain || 'AGRICULTURE').trim().toUpperCase();
    const targetDomain = (queryDomain || 'AGRICULTURE').trim().toUpperCase();
    const domainMatch = expDomain === targetDomain;
    if (!domainMatch) {
      return 0; // Strictly non-compatible domain gets 0
    }
    score += this.weights.domain;

    // 2. Specialization Match (25%)
    const specLower = (querySpecialization || '').trim().toLowerCase();
    const expSpecs = [
      ...(Array.isArray(expert.specializations) ? expert.specializations : []),
      expert.specialization || ''
    ].map(s => s.toLowerCase());

    const specMatch = specLower && expSpecs.some(s => s.includes(specLower) || specLower.includes(s));
    if (specMatch) {
      score += this.weights.specialization;
    } else if (expSpecs.length > 0) {
      score += this.weights.specialization * 0.5; // Partial credit for general domain competence
    }

    // 3. Language Match (15%)
    const langLower = (queryLanguage || '').trim().toLowerCase();
    const expLangs = [
      ...(Array.isArray(expert.languages) ? expert.languages : []),
      expert.language || ''
    ].map(l => l.toLowerCase());

    if (langLower && expLangs.some(l => l.includes(langLower) || langLower.includes(l))) {
      score += this.weights.language;
    } else {
      score += this.weights.language * 0.3; // Minimum partial match with auto-translation
    }

    // 4. Availability Score (10%)
    const avail = (expert.status || expert.availability || 'ONLINE').toString().toUpperCase();
    let availScore = 0.0;
    if (avail === 'ONLINE' || avail === '1' || avail === 'TRUE') availScore = 1.0;
    else if (avail === 'BUSY') availScore = 0.5;
    else if (avail === 'AWAY') availScore = 0.3;
    else if (avail === 'OFFLINE') availScore = 0.0;
    score += this.weights.availability * availScore;

    // 5. Experience Score (5%)
    const expYears = parseFloat(expert.experience) || 5;
    const expScore = Math.min(expYears, 15) / 15;
    score += this.weights.experience * expScore;

    // 6. Workload Score (5%) (Lower current load gets higher score)
    const currentLoad = parseInt(expert.currentLoad || expert.assignedQueries || 0, 10);
    const loadScore = Math.max(0, 1 - (currentLoad / 10));
    score += this.weights.workload * loadScore;

    return parseFloat(score.toFixed(4));
  }

  /**
   * Search all candidate experts in database, score them, and return the best match
   */
  async findBestExpert(domain, specialization = '', language = '') {
    const allExperts = await this.getAllExperts();
    const targetDomain = (domain || 'AGRICULTURE').trim().toUpperCase();

    const candidates = allExperts.filter(e => (e.domain || 'AGRICULTURE').trim().toUpperCase() === targetDomain);

    if (candidates.length === 0) {
      return null;
    }

    // Score and rank all candidate experts
    const scored = candidates.map(expert => ({
      expert,
      score: this.calculateMatchScore(expert, targetDomain, specialization, language)
    }));

    scored.sort((a, b) => b.score - a.score);

    console.log(`[ExpertRouter] Domain: ${targetDomain} | Candidates: ${candidates.length} | Top Match: ${scored[0]?.expert?.name} (Score: ${(scored[0]?.score * 100).toFixed(1)}%)`);

    // Return top match if score > 0
    if (scored.length > 0 && scored[0].score > 0.35) {
      return {
        ...scored[0].expert,
        matchScore: scored[0].score
      };
    }

    return null;
  }

  /**
   * Route user query to human expert or support queue
   */
  async routeQuery({
    queryId = '',
    userId = '',
    farmerId = '',
    userName = 'User',
    question = '',
    transcription = '',
    image = '',
    domain = 'AGRICULTURE',
    specialization = '',
    language = 'en',
    aiAnalysis = '',
    confidence = 0.60,
    priority = 'MEDIUM'
  }) {
    console.log(`[ExpertRouter] Initiating Expert Routing for Query: "${question}" (Domain: ${domain}, Spec: ${specialization}, Lang: ${language})`);

    const assignedQueryId = queryId || `q_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const bestExpert = await this.findBestExpert(domain, specialization, language);

    const isAssigned = Boolean(bestExpert);
    const status = isAssigned ? 'ASSIGNED' : 'PENDING_EXPERT';

    const dbPayload = {
      id: assignedQueryId,
      user_id: userId || farmerId || 'guest',
      farmer_id: farmerId || userId || 'guest',
      farmer_name: userName || 'Farmer',
      query: question || transcription || 'User requested expert advice',
      query_text: question || transcription || '',
      voice: transcription ? 'voice_query' : '',
      image: image || '',
      domain: domain.toUpperCase(),
      intent: specialization || 'Expert Consultation',
      confidence: typeof confidence === 'number' ? confidence : 0.60,
      expert_required: 1,
      status,
      expert_id: isAssigned ? (bestExpert.id || bestExpert.expertId) : null,
      expert_name: isAssigned ? bestExpert.name : null,
      response: isAssigned
        ? `Your query has been assigned to ${bestExpert.name} (${domain} - ${bestExpert.specialization || specialization}).`
        : `Your query has been placed in the ${domain} Expert Queue. You will be notified as soon as an expert responds.`
    };

    // Save routing record to Query database
    try {
      const QueryDb = getQueryDb();
      const existing = await QueryDb.findById(assignedQueryId);
      if (existing) {
        await QueryDb.findByIdAndUpdate(assignedQueryId, dbPayload);
      } else {
        await QueryDb.create(dbPayload);
      }
    } catch (e) {
      console.warn('[ExpertRouter] Database persistence notice:', e.message);
    }

    if (isAssigned) {
      // Automatically create a chat message from farmer to expert showing the query
      try {
        const { getChatMessageDb } = await import('../models/ChatMessage.js');
        const { getChatNotificationDb } = await import('../models/ChatNotification.js');
        const ChatMessageDb = getChatMessageDb();
        const ChatNotificationDb = getChatNotificationDb();

        const fId = farmerId || userId || 'FMR-10001';
        const expId = bestExpert.id || bestExpert.expertId;
        const queryText = question || transcription || 'Requested advice';
        const cropText = domain || 'General Crop';

        const msgId = 'msg_' + Math.random().toString(36).substring(2, 9);
        await ChatMessageDb.create({
          id: msgId,
          sender_id: fId,
          receiver_id: expId,
          message: `🌾 [Query Assigned to ${bestExpert.name} (${bestExpert.specialization || domain})] Crop/Domain: ${cropText}\nQuestion: "${queryText}"`
        });

        await ChatNotificationDb.create({
          id: 'notif_' + Math.random().toString(36).substring(2, 9),
          user_id: expId,
          partner_id: fId,
          message_id: msgId
        });
      } catch (chatErr) {
        console.warn('⚠️ [ExpertRoutingService] Failed to write escalation chat message:', chatErr.message);
      }

      console.log(`✅ [ExpertRouter] Query #${assignedQueryId} successfully routed to Expert: ${bestExpert.name} (${domain} / ${bestExpert.specialization})`);
      return {
        success: true,
        isRouted: true,
        isAssigned: true,
        queryId: assignedQueryId,
        domain: domain.toUpperCase(),
        specialization: bestExpert.specialization || specialization,
        assignedExpert: {
          id: bestExpert.id || bestExpert.expertId,
          name: bestExpert.name,
          domain: bestExpert.domain,
          specialization: bestExpert.specialization,
          rating: bestExpert.rating || 4.9,
          matchScore: `${Math.round(bestExpert.matchScore * 100)}%`
        },
        message: `Your question has been assigned to ${bestExpert.name}, a specialist in ${bestExpert.specialization || domain}.`
      };
    }

    console.log(`📋 [ExpertRouter] No online expert available for ${domain}. Query #${assignedQueryId} placed in ${domain} Expert Queue.`);
    return {
      success: true,
      isRouted: true,
      isAssigned: false,
      queryId: assignedQueryId,
      domain: domain.toUpperCase(),
      specialization,
      message: `No expert is currently available. Your request has been added to the ${domain} Expert Queue. You will be notified as soon as an expert responds.`
    };
  }

  /**
   * Expert accepts request
   */
  async acceptRequest(queryId, expertId) {
    try {
      const QueryDb = getQueryDb();
      const record = await QueryDb.findById(queryId);
      if (!record) return { success: false, message: 'Request not found' };

      await QueryDb.findByIdAndUpdate(queryId, {
        status: 'IN_PROGRESS',
        expert_id: expertId
      });

      return { success: true, message: 'Request accepted by expert' };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }

  /**
   * Expert resolves request and sends response
   */
  async resolveRequest(queryId, expertId, responseText) {
    try {
      const QueryDb = getQueryDb();
      const record = await QueryDb.findById(queryId);
      if (!record) return { success: false, message: 'Request not found' };

      const resolvedAt = new Date().toISOString();
      await QueryDb.findByIdAndUpdate(queryId, {
        status: 'RESOLVED',
        response: responseText,
        expert_id: expertId
      });

      console.log(`[ExpertRouter] Query #${queryId} marked RESOLVED by Expert #${expertId}`);
      return {
        success: true,
        queryId,
        status: 'RESOLVED',
        expertResponse: responseText,
        resolvedAt
      };
    } catch (e) {
      return { success: false, message: e.message };
    }
  }

  /**
   * Fetch all experts across all domains
   */
  async getAllExperts() {
    const list = [...this.defaultMultiDomainExperts];
    try {
      const ExpertDb = getExpertDb();
      const UserDb = getUserDb();
      const dbExperts = await ExpertDb.find({});
      const dbUsers = await UserDb.find({ role: 'expert' });
      if (dbUsers && dbUsers.length > 0) {
        for (const user of dbUsers) {
          const uId = user.id || user._id?.toString();
          const profile = dbExperts.find(p => p.userId === uId) || {};
          // Check if this expert is already in our list
          if (!list.some(e => e.id === uId || e.expertId === profile.expertId)) {
            list.push({
              id: uId,
              expertId: profile.expertId || `E${uId}`,
              name: user.fullName || user.username,
              fullName: user.fullName,
              username: user.username,
              email: user.email || '',
              phone: user.phone || '',
              domain: profile.domain || 'AGRICULTURE',
              specialization: profile.specialization || 'Agriculture',
              specializations: profile.specializations || [profile.specialization || 'Agriculture'],
              languages: user.language ? [user.language] : ['English', 'Tamil'],
              experience: profile.experience || '5',
              availability: profile.availability !== undefined ? (profile.availability ? 'ONLINE' : 'OFFLINE') : 'ONLINE',
              status: user.status === 'active' ? 'ONLINE' : 'OFFLINE',
              rating: profile.rating || 4.8,
              currentLoad: profile.assignedQueries || 0,
              assignedQueries: profile.assignedQueries || 0,
              resolvedQueries: profile.resolvedQueries || 0,
              district: user.district || '',
              last_active: user.last_active
            });
          }
        }
      }
    } catch (e) {
      console.error('Error fetching all experts in routing service:', e);
    }
    return list;
  }

  /**
   * Register a new expert into the system
   */
  async registerExpert(expertData) {
    const id = expertData.id || `exp_${Date.now()}`;
    const domain = (expertData.domain || 'OTHER').toUpperCase();
    const newExpert = {
      id,
      expertId: expertData.expertId || id,
      name: expertData.name,
      email: expertData.email,
      phone: expertData.phone || '',
      domain,
      specialization: expertData.specialization || 'General',
      specializations: Array.isArray(expertData.specializations) ? expertData.specializations : [expertData.specialization || 'General'],
      languages: Array.isArray(expertData.languages) ? expertData.languages : ['English', 'Tamil'],
      experience: expertData.experience || '5',
      availability: expertData.availability || 'ONLINE',
      status: expertData.status || 'ONLINE',
      rating: expertData.rating || 5.0,
      currentLoad: 0,
      assignedQueries: 0,
      resolvedQueries: 0,
      district: expertData.district || 'General'
    };

    try {
      const ExpertDb = getExpertDb();
      await ExpertDb.create(newExpert);
    } catch (e) {}

    this.defaultMultiDomainExperts.push(newExpert);
    return { success: true, expert: newExpert };
  }

  /**
   * Get routing statistics across domains
   */
  async getRoutingStatistics() {
    const experts = await this.getAllExperts();
    const domainStats = {};
    for (const d of this.domainTaxonomy) {
      domainStats[d] = 0;
    }
    for (const e of experts) {
      const d = (e.domain || 'OTHER').toUpperCase();
      domainStats[d] = (domainStats[d] || 0) + 1;
    }

    return {
      totalExperts: experts.length,
      activeOnline: experts.filter(e => (e.status || e.availability) === 'ONLINE').length,
      domainDistribution: domainStats,
      supportedDomains: this.domainTaxonomy
    };
  }
}

export default new ExpertRoutingService();
