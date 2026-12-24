import axios from 'axios';

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);
const RETRYABLE_CODES = new Set(['ECONNABORTED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'EAI_AGAIN']);

/**
 * Executes axios.post with exponential backoff retries on transient failures.
 */
export async function postWithRetry(url, data, config = {}, maxRetries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await axios.post(url, data, config);
    } catch (error) {
      lastError = error;
      const status = error.response?.status;
      const code = error.code;
      const isRetryable = RETRYABLE_STATUS.has(status) || RETRYABLE_CODES.has(code);

      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }

      const backoffMs = 500 * Math.pow(2, attempt);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
    }
  }
  throw lastError;
}
