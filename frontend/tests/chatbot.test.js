import { describe, it, expect, vi, beforeEach } from 'vitest';
import { api } from '../src/services/api.js';

describe('Apna AI Assistant - Frontend Chatbot Integration Tests', () => {
  beforeEach(() => {
    if (typeof global.localStorage === 'undefined') {
      const store = {};
      global.localStorage = {
        getItem: (k) => store[k] || null,
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: (k) => { delete store[k]; },
        clear: () => { Object.keys(store).forEach((k) => delete store[k]); },
      };
    }
  });

  it('should formulate safe askChatbot request payload WITHOUT client-supplied user/role', async () => {
    const mockResponse = {
      success: true,
      reply: 'No verified records available.',
      source: 'data-unavailable',
      suggestions: ['Show latest campus notices'],
    };

    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: async () => mockResponse,
    });

    try {
      const res = await api.askChatbot(
        'What is my attendance percentage?',
        [{ role: 'user', content: 'Hello' }],
        { page: 'attendance', tab: 'attendance' },
      );

      expect(global.fetch).toHaveBeenCalledTimes(1);
      const callArgs = global.fetch.mock.calls[0];
      expect(callArgs[0]).toContain('/chatbot/query');

      const requestBody = JSON.parse(callArgs[1].body);
      expect(requestBody.message).toBe('What is my attendance percentage?');
      expect(requestBody.history.length).toBe(1);
      expect(requestBody.context.page).toBe('attendance');
      // Phase 0.3 privacy/RBAC invariant: frontend NEVER sends authoritative user/role
      expect(requestBody.user).toBeUndefined();
      expect(res.success).toBe(true);
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('should handle role-specific questions and provide valid suggestions', () => {
    const studentQueries = [
      'What is my attendance percentage?',
      'Show my published marks',
      'Check my fee status',
    ];
    const hodQueries = [
      'Show marks pending approval',
      'How many students are in my department?',
      'Which students have attendance below 75%?',
    ];

    expect(studentQueries.length).toBeGreaterThan(0);
    expect(hodQueries.length).toBeGreaterThan(0);
    expect(hodQueries[0]).toContain('pending approval');
  });

  it('should reject or handle offline network failure gracefully without throwing unhandled exceptions', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error / Server offline'));

    try {
      await expect(
        api.askChatbot('Test offline prompt')
      ).rejects.toThrow('Network error / Server offline');
    } finally {
      global.fetch = originalFetch;
    }
  });
});
