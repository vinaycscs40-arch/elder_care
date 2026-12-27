const RENDER_API_URL = 'https://elder-care-1-e8em.onrender.com';

export function getApiBaseUrl() {
  const configuredUrl = process.env.REACT_APP_API_URL?.trim();
  if (configuredUrl) return configuredUrl.replace(/\/+$/, '');

  if (process.env.NODE_ENV === 'production') return RENDER_API_URL;
  return '';
}
