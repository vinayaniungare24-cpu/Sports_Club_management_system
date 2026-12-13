import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

class MemoryStorage {
  #values = new Map();
  getItem(key) { return this.#values.get(key) ?? null; }
  setItem(key, value) { this.#values.set(key, String(value)); }
  removeItem(key) { this.#values.delete(key); }
}

let vite;
let auth;
let store;

before(async () => {
  process.env.VITE_ENABLE_SEED_DATA = 'true';
  globalThis.sessionStorage = new MemoryStorage();
  globalThis.localStorage = new MemoryStorage();
  vite = await createServer({ configFile: './vite.config.js', appType: 'custom', logLevel: 'silent', server: { middlewareMode: true } });
  auth = await vite.ssrLoadModule('/services/demo-auth.js');
  store = await vite.ssrLoadModule('/services/demo-store.js');
});

after(async () => {
  await vite?.close();
  delete process.env.VITE_ENABLE_SEED_DATA;
  delete globalThis.sessionStorage;
  delete globalThis.localStorage;
});

test('demo login validates credentials and clears session on logout', () => {
  assert.equal(auth.signInDemoAdmin('admin', 'wrong').ok, false);
  assert.equal(auth.isDemoAdminSignedIn(), false);
  assert.equal(auth.signInDemoAdmin('admin', 'password').ok, true);
  assert.equal(auth.isDemoAdminSignedIn(), true);
  auth.signOutDemoAdmin();
  assert.equal(auth.isDemoAdminSignedIn(), false);
});

test('demo records persist locally and can be reset to the sample data', () => {
  const initial = store.loadDemoData();
  assert.ok(initial.members.length > 0);
  assert.ok(initial.coaches.length > 0);
  assert.ok(initial.sports.length > 0);
  assert.ok(initial.plans.length > 0);
  assert.ok(initial.events.length > 0);
  assert.ok(initial.payments.length > 0);
  assert.ok(initial.attendance.length > 0);
  assert.ok(initial.schedules.length > 0);

  initial.members.push({ id: 'M-TEST', name: 'Demo Test', email: 'demo@example.test' });
  assert.equal(store.saveDemoData(initial), true);
  assert.ok(store.loadDemoData().members.some((member) => member.id === 'M-TEST'));
  const reset = store.resetDemoData();
  assert.equal(reset.members.some((member) => member.id === 'M-TEST'), false);
});

test('demo authentication and local records are unavailable when seed mode is off', async () => {
  await vite.close();
  process.env.VITE_ENABLE_SEED_DATA = 'false';
  vite = await createServer({ configFile: './vite.config.js', appType: 'custom', logLevel: 'silent', server: { middlewareMode: true } });
  const disabledAuth = await vite.ssrLoadModule('/services/demo-auth.js');
  const disabledStore = await vite.ssrLoadModule('/services/demo-store.js');
  assert.equal(disabledAuth.signInDemoAdmin('admin', 'password').ok, false);
  assert.equal(disabledAuth.isDemoAdminSignedIn(), false);
  assert.throws(() => disabledStore.loadDemoData(), /disabled/);
});
