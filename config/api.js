const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() ?? '';

export const API_BASE_URL = configuredBaseUrl.replace(/\/+$/, '');
export const API_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 10000;
export const SEED_DATA_ENABLED = import.meta.env.VITE_ENABLE_SEED_DATA === 'true';

export const API_ENDPOINTS = Object.freeze({
  sports: '/sports',
  sessions: '/sessions',
  members: '/members',
  facilities: '/facilities',
  coaches: '/coaches',
  plans: '/membership-plans',
  events: '/events',
  payments: '/payments',
  attendance: '/attendance',
  schedules: '/training-schedules',
  contact: '/contact',
  signup: '/members/enquiries',
  login: '/auth/login',
});
