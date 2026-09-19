/**
 * AIProvider.js
 * Base interface & contract for pluggable Multimodal AI Providers.
 */

export class AIProvider {
  constructor(name) {
    this.name = name;
  }

  async generateText(prompt, options = {}) {
    throw new Error('generateText must be implemented by provider');
  }

  async classifyDomain(text, options = {}) {
    throw new Error('classifyDomain must be implemented by provider');
  }

  async analyzeImage(image, options = {}) {
    throw new Error('analyzeImage must be implemented by provider');
  }

  async analyzeMultimodal({ text, voice, audio, image, options = {} }) {
    throw new Error('analyzeMultimodal must be implemented by provider');
  }
}
