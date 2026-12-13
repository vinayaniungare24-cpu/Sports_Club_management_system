import { SEED_DATA_ENABLED } from '../config/api.js';

const SESSION_KEY = 'rally-demo-admin-session';

/** This public account is only for local UI demos; it is not production auth. */
export function signInDemoAdmin(username, password) {
  if (!SEED_DATA_ENABLED) return { ok: false, message: 'Demo mode is disabled. Set VITE_ENABLE_SEED_DATA=true and restart Vite.' };
  if (username !== 'admin' || password !== 'password') {
    return { ok: false, message: 'The username or password is incorrect.' };
  }
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ role: 'demo-admin', signedInAt: Date.now() }));
    return { ok: true };
  } catch {
    return { ok: false, message: 'This browser could not start a demo session. Check its storage settings.' };
  }
}

export function isDemoAdminSignedIn() {
  if (!SEED_DATA_ENABLED) return false;
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null')?.role === 'demo-admin';
  } catch {
    return false;
  }
}

export function signOutDemoAdmin() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch { /* Storage may be disabled. */ }
}
