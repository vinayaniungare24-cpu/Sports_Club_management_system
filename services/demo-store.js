import { SEED_DATA_ENABLED } from '../config/api.js';
import seedData from '../data/seed-data.js';

const STORE_KEY = 'rally-demo-dashboard-v1';
const clone = (value) => JSON.parse(JSON.stringify(value));

export function isDemoDataEnabled() { return SEED_DATA_ENABLED; }

export function loadDemoData() {
  if (!SEED_DATA_ENABLED) throw new Error('Demo data mode is disabled.');
  try {
    const saved = localStorage.getItem(STORE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && Array.isArray(parsed.members)) {
        const merged = clone(seedData);
        for (const [key, value] of Object.entries(parsed)) {
          if (Array.isArray(seedData[key]) && Array.isArray(value)) merged[key] = value;
        }
        return merged;
      }
    }
  } catch { /* Use a fresh in-memory copy if storage is blocked or malformed. */ }
  return clone(seedData);
}

export function saveDemoData(data) {
  if (!SEED_DATA_ENABLED) throw new Error('Demo data mode is disabled.');
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function resetDemoData() {
  try { localStorage.removeItem(STORE_KEY); } catch { /* The in-memory seed still works. */ }
  return clone(seedData);
}
