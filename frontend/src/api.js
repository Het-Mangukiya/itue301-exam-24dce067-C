const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/+$/, '');
const API_URL = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    const networkError = new Error(
      `Cannot connect to SwiftParcel API (${API_URL}). Ensure the backend server is running.`,
    );
    networkError.status = 0;
    throw networkError;
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload.message || 'The request could not be completed.');
    error.status = response.status;
    error.errors = payload.errors;
    throw error;
  }
  return { ...payload, cacheStatus: response.headers.get('X-Cache') };
}

export { API_URL };
