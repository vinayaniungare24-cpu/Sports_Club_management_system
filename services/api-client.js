import { API_BASE_URL, API_TIMEOUT_MS } from '../config/api.js';

export class ApiError extends Error {
  constructor(message, { status = 0, cause } = {}) {
    super(message, { cause });
    this.name = 'ApiError';
    this.status = status;
  }
}

/** Make a request to the configured backend. Pass a short lived token from the
 * authentication provider; this client deliberately does not persist tokens. */
export async function request(path, { method = 'GET', body, token, headers = {}, timeoutMs = API_TIMEOUT_MS } = {}) {
  if (!API_BASE_URL) throw new ApiError('The backend URL is not configured.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  try {
    const response = await fetch(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body !== undefined && !isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: isFormData || typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    });
    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json') ? await response.json() : await response.text();
    if (!response.ok) {
      const message = payload && typeof payload === 'object' && payload.message
        ? payload.message
        : `The server returned an error (${response.status}).`;
      throw new ApiError(message, { status: response.status });
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'AbortError') throw new ApiError('The request timed out. Please try again.', { cause: error });
    throw new ApiError('Unable to reach the club service. Check your connection and try again.', { cause: error });
  } finally {
    clearTimeout(timeout);
  }
}
