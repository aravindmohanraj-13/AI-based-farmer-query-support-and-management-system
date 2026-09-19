/**
 * openaiService.js
 * Clean, production-ready OpenAI Service wrapper for AgriSaarthi.
 * Reads OPENAI_API_KEY from backend process.env.
 */

import ProviderFactory from './ai/ProviderFactory.js';

class OpenAIService {
  constructor() {
    this.provider = ProviderFactory.getProvider();
  }

  isConfigured() {
    return Boolean(this.provider && this.provider.isAvailable());
  }

  getModel() {
    return this.provider ? this.provider.getModel() : 'gpt-4o-mini';
  }

  async analyzeFarmerQuery(queryData) {
    const { query, question, language = 'en', farmerContext = {}, context = {}, retrievedDocs = [], image = null } = queryData || {};
    return await this.generateStructuredAdvisory({
      query: query || question,
      language,
      farmerContext: { ...farmerContext, ...context },
      retrievedDocs,
      image
    });
  }

  async generateStructuredAdvisory({ query, language = 'en', farmerContext = {}, retrievedDocs = [] }) {
    if (!this.isConfigured()) {
      const err = new Error('OpenAI API key is not configured. Add OPENAI_API_KEY to backend environment (.env file).');
      err.code = 'AI_NOT_CONFIGURED';
      throw err;
    }

    return await this.provider.generateStructuredAdvisory({
      query,
      language,
      farmerContext,
      retrievedDocs
    });
  }
}

export default new OpenAIService();
