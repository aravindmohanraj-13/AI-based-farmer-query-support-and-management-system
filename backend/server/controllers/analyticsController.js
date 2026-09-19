import { getQueryDb } from '../models/Query.js';
import { getExpertDb } from '../models/Expert.js';

export const getDashboardStats = async (req, res) => {
  try {
    const QueryDb = getQueryDb();
    const ExpertDb = getExpertDb();

    const queries = await QueryDb.find({});
    const experts = await ExpertDb.find({});

    const totalQueries = queries.length;

    // AI vs Expert resolutions
    const aiResolved = queries.filter(q => q.status === 'resolved_ai').length;
    const expertResolved = queries.filter(q => q.status === 'resolved_expert').length;
    const pendingExpert = queries.filter(q => q.status === 'pending_expert').length;

    const aiResolutionRate = totalQueries > 0 ? Math.round((aiResolved / totalQueries) * 100) : 0;
    const expertResolutionRate = totalQueries > 0 ? Math.round((expertResolved / totalQueries) * 100) : 0;

    // Domain distributions (issues)
    const domainCounts = {};
    queries.forEach(q => {
      if (q.domain) {
        domainCounts[q.domain] = (domainCounts[q.domain] || 0) + 1;
      }
    });

    const commonIssues = Object.keys(domainCounts).map(domain => ({
      name: domain,
      value: domainCounts[domain]
    })).sort((a, b) => b.value - a.value);

    // District-wise distribution
    const districtCounts = {};
    queries.forEach(q => {
      if (q.district) {
        districtCounts[q.district] = (districtCounts[q.district] || 0) + 1;
      }
    });

    const districtDistribution = Object.keys(districtCounts).map(dist => ({
      district: dist,
      queries: districtCounts[dist]
    }));

    // Customer satisfaction
    const feedbackQueries = queries.filter(q => q.feedback && q.feedback.rating);
    const averageSatisfaction = feedbackQueries.length > 0
      ? (feedbackQueries.reduce((sum, q) => sum + q.feedback.rating, 0) / feedbackQueries.length).toFixed(1)
      : "4.5"; // default fallback

    // Expert workloads
    const expertWorkloads = experts.map(exp => ({
      name: exp.name,
      specialization: exp.specialization,
      workload: exp.activeQueries || 0
    }));

    // Knowledge Base Gaps detection
    // Flag gaps if there are multiple low confidence queries (< 75%) in a particular domain
    const lowConfidenceQueries = queries.filter(q => q.confidence < 75);
    const gapDomains = {};
    lowConfidenceQueries.forEach(q => {
      if (q.domain) {
        gapDomains[q.domain] = (gapDomains[q.domain] || 0) + 1;
      }
    });

    const kbGaps = Object.keys(gapDomains)
      .filter(domain => gapDomains[domain] >= 2) // trigger warning if 2+ unresolved queries (low confidence) in prototype
      .map(domain => ({
        domain,
        frequency: gapDomains[domain],
        severity: gapDomains[domain] > 4 ? 'High' : 'Medium',
        recommendation: `Add detailed verified articles about ${domain} diseases/treatments to the knowledge base.`
      }));

    res.status(200).json({
      success: true,
      data: {
        totalQueries,
        aiResolutionRate,
        expertResolutionRate,
        pendingExpert,
        averageSatisfaction,
        commonIssues,
        districtDistribution,
        expertWorkloads,
        kbGaps
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};
