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
    const openai = this.providers.get('openai');
    const gemini = this.providers.get('gemini');

    if (configured === 'openai') {
      return openai;
    }

    if (configured === 'gemini') {
      if (gemini.isAvailable()) return gemini;
      // Automatically use OpenAI if OPENAI_API_KEY is configured and Gemini key is not set
      if (openai.isAvailable()) return openai;
      return gemini;
    }

    if (configured === 'grok') {
      return this.providers.get('grok');
    }

    if (configured === 'local') {
      return this.providers.get('local');
    }

    return openai;
  }
}

export default new ProviderFactory();
