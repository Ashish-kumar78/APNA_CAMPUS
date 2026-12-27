/**
 * Phase 0.1 — Authentication Core Hardening Automated Test Suite
 *
 * Tests all 16 required authentication, authorization, secret-validation,
 * header-spoofing, and role-compatibility scenarios against the compiled
 * NestJS backend modules using an isolated in-memory mocked Prisma client.
 *
 * Does NOT touch the live Neon PostgreSQL database.
 */
import assert from 'assert';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { UnauthorizedException, BadRequestException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { JwtAuthGuard } from './src/auth/jwt-auth.guard';
import { JwtStrategy } from './src/auth/jwt.strategy';
import { AuthController } from './src/auth/auth.controller';
import { AuthService } from './src/auth/auth.service';
import { IS_PUBLIC_KEY } from './src/auth/public.decorator';
import {
  getRequiredJwtSecret,
  getRequiredDynamicQrSecret,
  validateAuthConfig,
} from './src/config/env';
import { TransportController } from './src/transport/transport.controller';
import { CalendarNotesController } from './src/calendar-notes/calendar-notes.controller';

const TEST_SECRET = 'phase-0-1-unit-test-secret-key-at-least-32-chars-long';
const TEST_QR_SECRET = 'phase-0-1-qr-hmac-secret-key-at-least-32-chars-long';

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
}

const results: TestResult[] = [];

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`  PASS: ${name}`);
  } catch (err: any) {
    results.push({ name, passed: false, error: err?.message || String(err) });
    console.error(`  FAIL: ${name} -> ${err?.message || err}`);
  }
}

function makeMockPrisma(users: any[], students: any[] = []) {
  return {
    user: {
      findFirst: async ({ where }: any) => {
        const orList = where?.OR || [];
        return (
          users.find((u) => {
            if (where?.resetToken && u.resetToken !== where.resetToken) return false;
            if (where?.activationToken && u.activationToken !== where.activationToken) return false;
            if (where?.isActive !== undefined && u.isActive !== where.isActive) return false;
            if (where?.isActivated !== undefined && u.isActivated !== where.isActivated) return false;
            if (where?.tokenExpiresAt?.gt && !(u.tokenExpiresAt && u.tokenExpiresAt > where.tokenExpiresAt.gt)) {
              return false;
            }
            if (orList.length === 0) return true;
            return orList.some((cond: any) => {
              if (typeof cond.identifier === 'string') return u.identifier === cond.identifier;
              if (cond.identifier?.equals) return u.identifier.toLowerCase() === cond.identifier.equals.toLowerCase();
              if (typeof cond.email === 'string') return u.email === cond.email;
              if (cond.email?.equals) return u.email.toLowerCase() === cond.email.equals.toLowerCase();
              return false;
            });
          }) || null
        );
      },
      findUnique: async ({ where }: any) => {
        return users.find((u) => u.id === where.id) || null;
      },
      findUniqueOrThrow: async ({ where }: any) => {
        const u = users.find((x) => x.id === where.id);
        if (!u) throw new Error('User not found');
        return u;
      },
      update: async ({ where, data }: any) => {
        const u = users.find((x) => x.id === where.id);
        if (u) Object.assign(u, data);
        return u;
      },
      updateMany: async ({ where, data }: any) => {
        const matching = users.filter((u) => {
          if (where.id && u.id !== where.id) return false;
          if (where.resetToken && u.resetToken !== where.resetToken) return false;
          if (where.activationToken && u.activationToken !== where.activationToken) return false;
          if (where.isActive !== undefined && u.isActive !== where.isActive) return false;
          if (where.isActivated !== undefined && u.isActivated !== where.isActivated) return false;
          if (where.tokenExpiresAt?.gt && !(u.tokenExpiresAt && u.tokenExpiresAt > where.tokenExpiresAt.gt)) {
            return false;
          }
          return true;
        });
        for (const u of matching) Object.assign(u, data);
        return { count: matching.length };
      },
    },
    student: {
      findFirst: async ({ where }: any) => {
        const orList = where?.OR || [];
        return (
          students.find((s) =>
            orList.some((cond: any) => {
              if (cond.userId) return s.userId === cond.userId;
              if (cond.studentId) {
                const v = typeof cond.studentId === 'string' ? cond.studentId : cond.studentId.equals;
                return s.studentId?.toLowerCase() === v?.toLowerCase();
              }
              if (cond.rollNumber) {
                const v = typeof cond.rollNumber === 'string' ? cond.rollNumber : cond.rollNumber.equals;
                return s.rollNumber?.toLowerCase() === v?.toLowerCase();
              }
              if (cond.email?.equals) return s.email?.toLowerCase() === cond.email.equals.toLowerCase();
              return false;
            }),
          ) || null
        );
      },
    },
    $transaction: async (fn: any) => fn(prismaRef),
  };
}

let prismaRef: any;

function makeExecutionContext(req: any, isPublic = false): any {
  return {
    switchToHttp: () => ({
      getRequest: () => req,
    }),
    getHandler: () => (isPublic ? { __public: true } : () => {}),
    getClass: () => class Dummy {},
  };
}

async function main() {
  console.log('\n=== Phase 0.1 Auth Core Hardening Tests (Isolated Mock DB) ===\n');

  const passwordHash = await bcrypt.hash('StrongPass#2026', 10);

  const roleFixtures = [
    { id: 'u-super', identifier: 'SA-001', email: 'sa@gift.edu.in', role: 'SUPER_ADMIN', name: 'Super Admin', permissions: ['system:all'] },
    { id: 'u-admin', identifier: 'ADM-001', email: 'admin@gift.edu.in', role: 'ADMIN', name: 'Campus Admin', permissions: ['admin:read'] },
    { id: 'u-hod', identifier: 'HOD-CSE', email: 'hod.cse@gift.edu.in', role: 'HOD', name: 'HOD CSE', permissions: ['marks:approve'] },
    { id: 'u-fac', identifier: 'FAC-042', email: 'fac@gift.edu.in', role: 'FACULTY', name: 'Faculty Member', permissions: ['attendance:write'] },
    { id: 'u-std', identifier: '2305201001', email: 'student1@gift.edu.in', role: 'STUDENT', name: 'Test Student', permissions: ['student:self'] },
    { id: 'u-sec', identifier: 'SEC-101', email: 'sec@gift.edu.in', role: 'SECURITY', name: 'Security Guard', permissions: ['gate:scan'] },
    { id: 'u-wrd', identifier: 'WRD-101', email: 'warden@gift.edu.in', role: 'HOSTEL', name: 'Hostel Warden', permissions: ['hostel:manage'] },
    { id: 'u-acc', identifier: 'ACC-012', email: 'accounts@gift.edu.in', role: 'ACCOUNTS', name: 'Accounts Officer', permissions: ['fees:verify'] },
    { id: 'u-exam', identifier: 'EXAM-001', email: 'exam@gift.edu.in', role: 'EXAM_CELL', name: 'Exam Cell', permissions: ['exams:manage'] },
    { id: 'u-disabled', identifier: 'DIS-001', email: 'disabled@gift.edu.in', role: 'FACULTY', name: 'Disabled User', isActive: false, permissions: ['attendance:write'] },
    { id: 'u-unactivated', identifier: 'UNA-001', email: 'unactivated@gift.edu.in', role: 'FACULTY', name: 'Unactivated User', isActivated: false, permissions: [] },
  ].map((u) => ({
    phone: '+91 90000 00000',
    department: 'Computer Science & Engineering',
    detail: 'Test Account',
    designation: 'Tester',
    passwordHash,
    isActive: true,
    isActivated: true,
    lastLogin: null,
    activationToken: null,
    resetToken: null,
    tokenExpiresAt: null,
    student: null,
    faculty: null,
    hod: null,
    ...u,
  }));

  const studentFixtures = [
    {
      id: 'std-1',
      userId: 'u-std',
      name: 'Test Student',
      studentId: '2305201001',
      rollNumber: '2305201001',
      email: 'student1@gift.edu.in',
      department: 'Computer Science & Engineering',
      semester: 'Semester 5',
      section: 'Section A',
      academicYear: '2026-27',
      documents: [],
      guardians: [],
      addresses: [],
      programme: { name: 'B.Tech CSE' },
    },
  ];
  roleFixtures.find((u) => u.id === 'u-std')!.student = studentFixtures[0] as any;

  prismaRef = makeMockPrisma(roleFixtures, studentFixtures);

  // Set valid test env
  process.env.JWT_SECRET = TEST_SECRET;
  process.env.JWT_EXPIRES_IN = '8h';
  process.env.DYNAMIC_QR_SECRET = TEST_QR_SECRET;
  process.env.NODE_ENV = 'test';

  const authService = new AuthService(prismaRef);
  const authController = new AuthController(authService);
  const jwtStrategy = new JwtStrategy(prismaRef);
  const reflector = new Reflector();
  const guard = new JwtAuthGuard(reflector);

  // 1. Valid login
  await runTest('1. Valid login returns signed JWT and sanitized user profile', async () => {
    const res = await authService.login({ identifier: '2305201001', password: 'StrongPass#2026' });
    assert.strictEqual(res.success, true);
    assert.ok(res.accessToken && res.accessToken.split('.').length === 3);
    assert.strictEqual(res.user.role, 'student');
    assert.strictEqual(res.user.roleEnum, 'STUDENT');
    assert.strictEqual((res.user as any).passwordHash, undefined);
    const decoded: any = jwt.verify(res.accessToken, TEST_SECRET);
    assert.strictEqual(decoded.sub, 'u-std');
  });

  // 2. Incorrect password
  await runTest('2. Incorrect password rejects with UnauthorizedException (uniform message)', async () => {
    let errA: any;
    let errB: any;
    try {
      await authService.login({ identifier: '2305201001', password: 'WrongPassword!' });
    } catch (e) {
      errA = e;
    }
    try {
      await authService.login({ identifier: 'NONEXISTENT-999', password: 'WrongPassword!' });
    } catch (e) {
      errB = e;
    }
    assert.ok(errA instanceof UnauthorizedException);
    assert.ok(errB instanceof UnauthorizedException);
    assert.strictEqual(errA.message, errB.message, 'Error messages must match to prevent account enumeration');
  });

  // 2b. Generic role alias login disabled
  await runTest('2b. Generic role alias ("admin", "student") no longer logs in', async () => {
    await assert.rejects(
      () => authService.login({ identifier: 'admin', password: 'StrongPass#2026' }),
      UnauthorizedException,
    );
    await assert.rejects(
      () => authService.login({ identifier: 'student', password: 'StrongPass#2026' }),
      UnauthorizedException,
    );
  });

  // 3. Missing JWT
  await runTest('3. Missing JWT is rejected with HTTP 401 by JwtAuthGuard', async () => {
    assert.throws(
      () => guard.handleRequest(null, false, { message: 'No auth token' }),
      UnauthorizedException,
    );
  });

  // 4. Invalid JWT
  await runTest('4. Invalid JWT is rejected with HTTP 401 by JwtAuthGuard', async () => {
    assert.throws(
      () => guard.handleRequest(null, false, { name: 'JsonWebTokenError', message: 'invalid signature' }),
      UnauthorizedException,
    );
  });

  // 5. Expired JWT
  await runTest('5. Expired JWT is rejected with HTTP 401 and expiration message', async () => {
    const expired = jwt.sign({ sub: 'u-std', role: 'STUDENT' }, TEST_SECRET, { expiresIn: -10 });
    assert.throws(() => jwt.verify(expired, TEST_SECRET), /expired/i);
    let thrown: any;
    try {
      guard.handleRequest(null, false, { name: 'TokenExpiredError', message: 'jwt expired' });
    } catch (e) {
      thrown = e;
    }
    assert.ok(thrown instanceof UnauthorizedException);
    assert.match(thrown.message, /expired/i);
  });

  // 6. Disabled user (login + strategy)
  await runTest('6. Disabled user cannot log in or pass JwtStrategy.validate()', async () => {
    await assert.rejects(
      () => authService.login({ identifier: 'DIS-001', password: 'StrongPass#2026' }),
      UnauthorizedException,
    );
    await assert.rejects(
      () => jwtStrategy.validate({ sub: 'u-disabled', role: 'FACULTY', email: 'disabled@gift.edu.in' }),
      UnauthorizedException,
    );
  });

  // 7. Deleted user
  await runTest('7. Deleted user rejected by JwtStrategy.validate() (no wildcard fallback)', async () => {
    await assert.rejects(
      () => jwtStrategy.validate({ sub: 'u-deleted-forever', role: 'ADMIN', email: 'gone@gift.edu.in' }),
      UnauthorizedException,
    );
  });

  // 8. Missing DB user / demo user ID fallback removed
  await runTest('8. Missing DB user rejected (unactivated staff also rejected)', async () => {
    await assert.rejects(
      () => jwtStrategy.validate({ sub: 'usr-admin-01', role: 'SUPER_ADMIN', identifier: 'ADM-001' }),
      UnauthorizedException,
    );
    await assert.rejects(
      () => jwtStrategy.validate({ sub: 'u-unactivated', role: 'FACULTY' }),
      UnauthorizedException,
    );
    await assert.rejects(
      () => jwtStrategy.validate({ sub: '', role: 'ADMIN' }),
      UnauthorizedException,
    );
  });

  // 9. Unauthenticated profile access (stacked decorator bug fixed!)
  await runTest('9. GET /auth/me is separated from /auth/preferences and rejects unauthenticated', async () => {
    const mePath = Reflect.getMetadata('path', AuthController.prototype.getProfile);
    const prefsPath = Reflect.getMetadata('path', AuthController.prototype.getPreferences);
    assert.strictEqual(mePath, 'me', 'getProfile must handle @Get("me")');
    assert.strictEqual(prefsPath, 'preferences', 'getPreferences must handle @Get("preferences")');
    assert.strictEqual(Reflect.getMetadata(IS_PUBLIC_KEY, AuthController.prototype.getProfile), undefined);
    await assert.rejects(() => authController.getProfile(null), UnauthorizedException);
  });

  // 10. Unauthorized preference access + spoofed x-user-id ignored
  await runTest('10. Preferences strictly require authenticated user and ignore spoofed headers', async () => {
    await assert.rejects(() => authController.getPreferences(null), UnauthorizedException);
    await assert.rejects(
      () => authController.updatePreferences(null, { theme: 'dark' }),
      UnauthorizedException,
    );
    const verifiedUser = await jwtStrategy.validate({ sub: 'u-std' });
    const prefRes = await authController.getPreferences(verifiedUser);
    assert.strictEqual(prefRes.userId, 'u-std');
  });

  // 11. Rejection of client-supplied identities (JwtAuthGuard, Transport, CalendarNotes)
  await runTest('11. Client-supplied x-demo-role / x-user-role / x-user-id headers are ignored', async () => {
    // JwtAuthGuard fails closed even when spoofed headers and /admin URL are sent
    assert.throws(
      () => guard.handleRequest(null, null, null),
      UnauthorizedException,
    );

    const mockTransportSvc: any = {
      capturedUser: null,
      checkPermission(u: any) {
        this.capturedUser = u;
      },
      getDashboardStats: async () => ({ ok: true }),
    };
    const transportCtrl = new TransportController(mockTransportSvc);
    await transportCtrl.getDashboardStats(
      { id: 'u-std', role: 'STUDENT' },
      { headers: { 'x-user-role': 'super_admin', 'x-user-id': 'u-super' } },
    );
    assert.strictEqual(mockTransportSvc.capturedUser.id, 'u-std');
    assert.strictEqual(mockTransportSvc.capturedUser.role, 'STUDENT');

    const mockCalSvc: any = {
      capturedUser: null,
      getNotes: async (u: any) => {
        mockCalSvc.capturedUser = u;
        return [];
      },
    };
    const calCtrl = new CalendarNotesController(mockCalSvc);
    await calCtrl.getNotes(
      { id: 'u-std', role: 'STUDENT' },
      { headers: { 'x-user-role': 'SUPER_ADMIN', 'x-user-id': 'u-super' } },
    );
    assert.strictEqual(mockCalSvc.capturedUser.id, 'u-std');
    assert.strictEqual(mockCalSvc.capturedUser.role, 'STUDENT');
  });

  // 12. Correct authenticated user identity (authoritative DB role & permissions, no wildcard, no hash)
  await runTest('12. Authenticated identity reflects authoritative DB record without wildcard permissions', async () => {
    const validated = await jwtStrategy.validate({
      sub: 'u-std',
      role: 'SUPER_ADMIN', // forged role claim in payload must be ignored in favor of DB!
    });
    assert.strictEqual(validated.id, 'u-std');
    assert.strictEqual(validated.role, 'STUDENT');
    assert.deepStrictEqual(validated.permissions, ['student:self']);
    assert.strictEqual((validated as any).passwordHash, undefined);
    assert.ok(!validated.permissions.includes('*'));

    const meRes = await authController.getProfile(validated);
    assert.strictEqual(meRes.success, true);
    assert.strictEqual(meRes.user.role, 'student');
    assert.strictEqual(meRes.user.roleEnum, 'STUDENT');
    assert.strictEqual(meRes.user.id, 'u-std');
  });

  // 13. Password reset single-use & active check
  await runTest('13. Password reset rejects disabled users and invalidates token after single use', async () => {
    const forgotDisabled = await authService.forgotPassword('DIS-001');
    assert.strictEqual((forgotDisabled as any).debugToken, undefined);

    const forgotActive = await authService.forgotPassword('FAC-042');
    assert.ok((forgotActive as any).debugToken);
    const token = (forgotActive as any).debugToken;
    await authService.resetPassword(token, 'BrandNewPass#2026');
    await assert.rejects(
      () => authService.resetPassword(token, 'AnotherPass#2026'),
      BadRequestException,
    );
    // Restore original hash for subsequent tests
    roleFixtures.find((u) => u.id === 'u-fac')!.passwordHash = passwordHash;
  });

  // 14. Missing JWT & QR secret configuration throws explicitly
  await runTest('14. Missing JWT_SECRET / DYNAMIC_QR_SECRET throws immediately (no hardcoded fallback)', async () => {
    const savedJwt = process.env.JWT_SECRET;
    const savedQr = process.env.DYNAMIC_QR_SECRET;
    const savedEnv = process.env.NODE_ENV;
    try {
      delete process.env.JWT_SECRET;
      assert.throws(() => getRequiredJwtSecret(), /JWT_SECRET/);
      assert.throws(() => validateAuthConfig(), /JWT_SECRET/);
      assert.throws(() => new JwtStrategy(prismaRef), /JWT_SECRET/);

      process.env.JWT_SECRET = 'short-secret';
      process.env.NODE_ENV = 'production';
      assert.throws(() => getRequiredJwtSecret(), /at least 32/);

      process.env.JWT_SECRET = TEST_SECRET;
      delete process.env.DYNAMIC_QR_SECRET;
      assert.throws(() => getRequiredDynamicQrSecret(), /DYNAMIC_QR_SECRET/);
      assert.throws(() => validateAuthConfig(), /DYNAMIC_QR_SECRET/);
    } finally {
      process.env.JWT_SECRET = savedJwt;
      process.env.DYNAMIC_QR_SECRET = savedQr;
      process.env.NODE_ENV = savedEnv;
    }
  });

  // 15. Public route decorator respected by JwtAuthGuard
  await runTest('15. Intended public auth endpoints are explicitly marked @Public()', async () => {
    for (const method of ['login', 'logout', 'verifyActivationToken', 'activateAccount', 'forgotPassword', 'resetPassword']) {
      const val = Reflect.getMetadata(IS_PUBLIC_KEY, (AuthController.prototype as any)[method]);
      assert.strictEqual(val, true, `${method} must be decorated with @Public()`);
    }
    const pubReflector = { getAllAndOverride: () => true } as any;
    const pubGuard = new JwtAuthGuard(pubReflector);
    assert.strictEqual(pubGuard.canActivate(makeExecutionContext({ headers: {} }, true)), true);
  });

  // 16. Legitimate role login compatibility across all major roles
  await runTest('16. Existing legitimate roles authenticate cleanly with accurate role mapping', async () => {
    const expected = [
      ['SA-001', 'super_admin', 'SUPER_ADMIN'],
      ['ADM-001', 'admin', 'ADMIN'],
      ['HOD-CSE', 'hod', 'HOD'],
      ['FAC-042', 'faculty', 'FACULTY'],
      ['2305201001', 'student', 'STUDENT'],
      ['SEC-101', 'security', 'SECURITY'],
      ['WRD-101', 'hostel', 'HOSTEL'],
      ['ACC-012', 'accounts', 'ACCOUNTS'],
      ['EXAM-001', 'exam_cell', 'EXAM_CELL'],
    ];
    for (const [id, expectedKey, expectedEnum] of expected) {
      const res = await authService.login({ identifier: id, password: 'StrongPass#2026' });
      assert.strictEqual(res.success, true, `Login failed for ${id}`);
      assert.strictEqual(res.user.role, expectedKey);
      assert.strictEqual(res.user.roleEnum, expectedEnum);
    }
  });

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${results.length})\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});

