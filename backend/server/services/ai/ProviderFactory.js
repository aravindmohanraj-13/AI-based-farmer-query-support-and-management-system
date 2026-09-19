/**
 * ProviderFactory.js
 * Dynamically resolves and returns the configured AI Provider.
 * Strictly enforces configuration requirements without silent fake fallbacks.
 */

import { OpenAIProvider } from './OpenAIProvider.js';
import { GeminiProvider } from './GeminiProvider.js';
import { LocalModelProvider } from './LocalModelProvider.js';
import { GrokProvider } from './GrokProvider.js';

class ProviderFactory {
  constructor() {
    this.providers = new Map();
    this.providers.set('openai', new OpenAIProvider());
    this.providers.set('gemini', new GeminiProvider());
    this.providers.set('local', new LocalModelProvider());
    this.providers.set('grok', new GrokProvider());
  }

  getProvider() {
    const configured = (process.env.AI_PROVIDER || 'openai').trim().toLowerCase();

    if (configured === 'gemini') {
      const g = this.providers.get('gemini');
      if (g.isAvailable()) return g;
      return g; // Return gemini provider so it reports error if key missing
    }

    if (configured === 'grok') {
      const grok = this.providers.get('grok');
      if (grok.isAvailable()) return grok;
      return grok;
    }

    if (configured === 'local') {
      return this.providers.get('local');
    }

    // Default: OpenAI Provider
    return this.providers.get('openai');
  }
}

export default new ProviderFactory();
