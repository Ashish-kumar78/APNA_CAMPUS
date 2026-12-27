import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const storage = new Map();
const localStorageMock = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear(),
};

globalThis.localStorage = localStorageMock;

const dispatchedEvents = [];
globalThis.window = {
  location: { hostname: 'localhost', pathname: '/', search: '', hash: '' },
  dispatchEvent: (evt) => dispatchedEvents.push(evt),
  addEventListener: () => {},
  removeEventListener: () => {},
};

const { api } = await import('../src/services/api.js');

describe('Phase 0.1 — Frontend Authentication Hardening', () => {
  beforeEach(() => {
    storage.clear();
    dispatchedEvents.length = 0;
    vi.restoreAllMocks();
  });

  it('sends ONLY Authorization Bearer token — never x-user-role or x-demo-role headers', async () => {
    storage.set('collegeflow_token', 'valid-jwt-abc');
    storage.set('collegeflow_user', JSON.stringify({ id: 'u1', role: 'super_admin' }));

    let capturedHeaders = null;
    globalThis.fetch = vi.fn(async (_url, init) => {
      capturedHeaders = init.headers;
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, user: { id: 'u1', role: 'student' } }),
      };
    });

    await api.getMe();
    expect(capturedHeaders.Authorization).toBe('Bearer valid-jwt-abc');
    expect(capturedHeaders['x-user-role']).toBeUndefined();
    expect(capturedHeaders['x-demo-role']).toBeUndefined();
    expect(capturedHeaders['x-user-id']).toBeUndefined();
  });

  it('clears session and dispatches unauthorized event on HTTP 401 from protected endpoint', async () => {
    storage.set('collegeflow_token', 'expired-jwt');
    storage.set('collegeflow_user', JSON.stringify({ id: 'u1', role: 'student' }));
    storage.set('collegeflow_role', 'student');

    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      headers: { get: () => 'application/json' },
      json: async () => ({ message: 'Session expired. Please sign in again.' }),
    }));

    await expect(api.getMe()).rejects.toThrow(/Session expired/i);
    expect(storage.get('collegeflow_token')).toBeUndefined();
    expect(storage.get('collegeflow_user')).toBeUndefined();
    expect(storage.get('collegeflow_role')).toBeUndefined();
    expect(dispatchedEvents.length).toBe(1);
    expect(dispatchedEvents[0].type).toBe('apna-campus:unauthorized');
  });

  it('does NOT fabricate a session when backend is unavailable during login', async () => {
    globalThis.fetch = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });

    await expect(api.login('2305201001', 'any-password')).rejects.toThrow(/Failed to fetch/i);
    expect(storage.get('collegeflow_token')).toBeUndefined();
    expect(storage.get('collegeflow_user')).toBeUndefined();
  });

  it('clears all auth keys on logout', async () => {
    storage.set('collegeflow_token', 'valid-jwt');
    storage.set('collegeflow_user', JSON.stringify({ id: 'u1' }));
    storage.set('collegeflow_role', 'student');

    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: true }),
    }));

    await api.logout();
    expect(storage.get('collegeflow_token')).toBeUndefined();
    expect(storage.get('collegeflow_user')).toBeUndefined();
    expect(storage.get('collegeflow_role')).toBeUndefined();
  });

  it('removes hardcoded demo accounts, passwords, and offline login bypasses from App.jsx and ForgotPasswordModal.jsx', () => {
    const appSrc = fs.readFileSync(path.resolve(__dirname, '../src/App.jsx'), 'utf8');
    expect(appSrc).not.toContain('demo-resilient-token');
    expect(appSrc).not.toContain('adminRoleCredentials');
    expect(appSrc).not.toContain('handleQuickLogin');
    expect(appSrc).not.toContain('gift123');
    expect(appSrc).not.toContain('const accounts = {');
    expect(appSrc).toContain('apna-campus:unauthorized');

    const forgotSrc = fs.readFileSync(path.resolve(__dirname, '../src/components/ForgotPasswordModal.jsx'), 'utf8');
    expect(forgotSrc).not.toContain('Student@2026');
  });
});
