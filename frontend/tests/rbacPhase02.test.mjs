import { describe, it, expect, beforeEach, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  hasRole,
  hasPermission,
  hasAnyPermission,
  filterMenuByPermissions,
  ROLE_PERMISSIONS,
} from '../src/utils/rbac.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear(),
};

const dispatched = [];
globalThis.window = {
  location: { hostname: 'localhost', pathname: '/', search: '', hash: '' },
  dispatchEvent: (e) => dispatched.push(e),
  addEventListener: () => {},
  removeEventListener: () => {},
};

const { api } = await import('../src/services/api.js');

describe('Phase 0.2 — Frontend RBAC Utilities & 403 Handling', () => {
  beforeEach(() => {
    storage.clear();
    dispatched.length = 0;
    vi.restoreAllMocks();
  });

  it('defines explicit permissions for all 22 institutional roles with zero wildcards', () => {
    const roles = Object.keys(ROLE_PERMISSIONS);
    expect(roles.length).toBeGreaterThanOrEqual(22);
    for (const r of roles) {
      expect(ROLE_PERMISSIONS[r]).not.toContain('*');
    }
  });

  it('enforces least-privilege permissions and rejects wildcard "*"', () => {
    const student = { role: 'student', permissions: ['*'] };
    expect(hasPermission(student, 'roles.manage')).toBe(false);
    expect(hasPermission(student, 'marks.update')).toBe(false);
    expect(hasPermission(student, 'student.read_own')).toBe(true);

    const accounts = { role: 'accounts' };
    expect(hasPermission(accounts, 'fees.verify')).toBe(true);
    expect(hasPermission(accounts, 'marks.approve')).toBe(false);

    const admin = { role: 'admin' };
    expect(hasPermission(admin, 'users.manage')).toBe(true);
    expect(hasPermission(admin, 'roles.manage')).toBe(false);

    expect(hasRole({ role: 'hod' }, ['HOD', 'PRINCIPAL'])).toBe(true);
    expect(hasRole({ role: 'student' }, ['HOD', 'PRINCIPAL'])).toBe(false);
    expect(hasAnyPermission({ role: 'faculty' }, ['marks.approve', 'marks.create'])).toBe(true);
  });

  it('filters sidebar navigation sections by role and permission', () => {
    const sections = [
      {
        title: 'ACADEMICS',
        items: [
          { id: 'marks-entry', label: 'Enter Marks', requiredPermissions: ['marks.create'] },
          { id: 'marks-approve', label: 'Approve Marks', requiredPermissions: ['marks.approve'] },
        ],
      },
      {
        title: 'SYSTEM',
        items: [
          { id: 'rbac', label: 'Roles & Permissions', requiredRoles: ['SUPER_ADMIN'] },
        ],
      },
    ];

    const facultyMenu = filterMenuByPermissions(sections, { role: 'faculty' });
    expect(facultyMenu).toHaveLength(1);
    expect(facultyMenu[0].items.map((i) => i.id)).toEqual(['marks-entry']);

    const hodMenu = filterMenuByPermissions(sections, { role: 'hod' });
    expect(hodMenu).toHaveLength(1);
    expect(hodMenu[0].items.map((i) => i.id)).toEqual(['marks-approve']);
  });

  it('dispatches apna-campus:forbidden event on HTTP 403 without clearing valid session', async () => {
    storage.set('collegeflow_token', 'valid-student-jwt');
    globalThis.fetch = vi.fn(async () => ({
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      headers: { get: () => 'application/json' },
      json: async () => ({ message: 'Access denied.' }),
    }));

    await expect(api.getMe()).rejects.toThrow(/Access denied/i);
    expect(storage.get('collegeflow_token')).toBe('valid-student-jwt');
    expect(dispatched.some((e) => e.type === 'apna-campus:forbidden')).toBe(true);
  });

  it('AccessDeniedPage component and App.jsx 403 listener exist', () => {
    const appSrc = fs.readFileSync(path.resolve(__dirname, '../src/App.jsx'), 'utf8');
    expect(appSrc).toContain('AccessDeniedPage');
    expect(appSrc).toContain('apna-campus:forbidden');
  });
});

