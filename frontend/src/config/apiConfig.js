// Centralized runtime API configuration for AgriSaarthi frontend.
// Supports VITE_API_BASE_URL, VITE_API_URL, local Vite dev, and same-origin reverse proxy (/api).

const rawBase =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5001/api' : '/api');

export const API_BASE_URL = rawBase.replace(/\/+$/, '');

export const API_ORIGIN = API_BASE_URL.endsWith('/api')
  ? API_BASE_URL.slice(0, -4)
  : API_BASE_URL;

/**
 * Resolves uploaded media URLs so legacy localhost or relative /uploads paths
 * automatically target the configured backend origin in production.
 */
export function resolveAssetUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('data:') || url.startsWith('blob:')) return url;
  if (url.startsWith('/uploads/')) {
    return API_ORIGIN ? `${API_ORIGIN}${url}` : url;
  }
  const localhostUploadMatch = url.match(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?(\/uploads\/.+)$/i);
  if (localhostUploadMatch) {
    return API_ORIGIN ? `${API_ORIGIN}${localhostUploadMatch[1]}` : localhostUploadMatch[1];
  }
  return url;
}
