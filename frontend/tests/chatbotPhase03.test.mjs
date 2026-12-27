import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear(),
  key: (i) => Array.from(storage.keys())[i] ?? null,
  get length() {
    return storage.size;
  },
};

const dispatched = [];
globalThis.window = {
  location: { hostname: 'localhost', pathname: '/', search: '', hash: '' },
  dispatchEvent: (e) => dispatched.push(e),
  addEventListener: () => {},
  removeEventListener: () => {},
};

const { api } = await import('../src/services/api.js');

describe('Phase 0.3 — Frontend Chatbot Privacy & Isolation', () => {
  beforeEach(() => {
    storage.clear();
    dispatched.length = 0;
    vi.restoreAllMocks();
  });

  it('never sends user/role/student records in askChatbot request body', async () => {
    storage.set('collegeflow_token', 'jwt-student');
    let sentBody = null;
    globalThis.fetch = vi.fn(async (_url, init) => {
      sentBody = JSON.parse(init.body);
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, reply: 'OK', source: 'campus-live-data' }),
      };
    });

    await api.askChatbot('Show latest campus notices', [], { page: 'notices' });
    expect(sentBody.user).toBeUndefined();
    expect(sentBody.role).toBeUndefined();
    expect(sentBody.message).toBe('Show latest campus notices');
  });

  it('clears all apna_ai_chat_* history keys on logout and dispatches logout event', async () => {
    storage.set('collegeflow_token', 'jwt-1');
    storage.set('apna_ai_chat_v2_u1', '[{"role":"user","content":"private"}]');
    storage.set('apna_ai_chat_student', '[{"role":"user","content":"old"}]');

    globalThis.fetch = vi.fn(async () => ({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ success: true }),
    }));

    await api.logout();
    expect(storage.get('apna_ai_chat_v2_u1')).toBeUndefined();
    expect(storage.get('apna_ai_chat_student')).toBeUndefined();
    expect(dispatched.some((e) => e.type === 'apna-campus:logout')).toBe(true);
  });

  it('ApnaAIChatbot removes fabricated fallbacks, uses safe JSX rendering, and isolates history by account.id', () => {
    const src = fs.readFileSync(
      path.resolve(__dirname, '../src/components/Chatbot/ApnaAIChatbot.jsx'),
      'utf8',
    );
    expect(src).not.toContain('dangerouslySetInnerHTML');
    expect(src).not.toContain('innerHTML');
    expect(src).not.toContain('generateClientSideFallback');
    expect(src).not.toContain('Ashish Mohapatra');
    expect(src).not.toContain('akmohapatra996');
    expect(src).toContain('apna_ai_chat_v2_${userId}');
    expect(src).toContain('apna-campus:logout');
    expect(src).toContain('apna-campus:unauthorized');
    expect(src).toContain('Retry last question');
  });
});

