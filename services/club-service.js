import { API_ENDPOINTS, SEED_DATA_ENABLED } from '../config/api.js';
import { request } from './api-client.js';
import seedData from '../data/seed-data.js';

/** Collections return the same array shape in preview and backend modes.
 * With seed data off, a missing backend is reported as an error, never fake rows. */
export async function getCollection(name, options = {}) {
  if (!Object.hasOwn(API_ENDPOINTS, name)) throw new Error(`Unknown collection: ${name}`);
  if (SEED_DATA_ENABLED) return seedData[name] ?? [];
  const result = await request(API_ENDPOINTS[name], options);
  return Array.isArray(result) ? result : (result?.items ?? []);
}

export function submitEnquiry(kind, formData, options = {}) {
  const endpoint = API_ENDPOINTS[kind];
  if (!['contact', 'signup'].includes(kind) || !endpoint) throw new Error('Unsupported enquiry type.');
  if (SEED_DATA_ENABLED) {
    return Promise.resolve({ mode: 'preview', message: 'Preview mode: this request was not sent or saved.' });
  }
  return request(endpoint, { method: 'POST', body: formData, ...options });
}
