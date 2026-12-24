/**
 * Builds an absolute public URL for uploaded files, respecting PUBLIC_BACKEND_URL
 * and reverse-proxy HTTPS headers (when Express trust proxy is enabled).
 */
export function buildUploadUrl(req, filename) {
  const configuredBase = (process.env.PUBLIC_BACKEND_URL || '').trim().replace(/\/+$/, '');
  if (configuredBase) {
    return `${configuredBase}/uploads/${filename}`;
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const protocol = forwardedProto || req.protocol || 'https';
  return `${protocol}://${req.get('host')}/uploads/${filename}`;
}
