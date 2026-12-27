/**
 * Phase 0.2 — Centralized RBAC & Record-Level Authorization Test Suite
 *
 * Tests all positive and negative authorization scenarios against the actual
 * NestJS guards, decorators, RBAC policy engine, controllers, services, and
 * audit redaction utility using an isolated mocked Prisma client.
 *
 * Does NOT touch the live Neon PostgreSQL database.
 */
import assert from 'assert';
import fs from 'fs';
import path from 'path';
import {
  ForbiddenException,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';

import {
  rolePolicies,
  hasPermission,
  checkScope,
  canApproveMarksSubmission,
  normalizeRole,
} from './src/rbac/rbac';
import { JwtAuthGuard } from './src/auth/jwt-auth.guard';
import { RolesGuard } from './src/auth/roles.guard';
import { PermissionsGuard } from './src/auth/permissions.guard';
import { ROLES_KEY } from './src/auth/roles.decorator';
import { PERMISSIONS_KEY } from './src/auth/permissions.decorator';
import { IS_PUBLIC_KEY } from './src/auth/public.decorator';
import { sanitizeAuditPayload, AuditLoggerService } from './src/common/audit-logger.service';
import { MarksController } from './src/marks/marks.controller';
import { MarksService } from './src/marks/marks.service';
import { StudentsController } from './src/students/students.controller';
import { HodController } from './src/hod/hod.controller';
import { ReportsController } from './src/reports/reports.controller';
import { AdminController } from './src/admin/admin.controller';
import { ChatbotController } from './src/chatbot/chatbot.controller';
import { BonafideService } from './src/bonafide/bonafide.service';
import { CanteenController } from './src/canteen/canteen.controller';
import { FeesController } from './src/fees/fees.controller';
import { DocumentWorkflowController } from './src/document-workflow/document-workflow.controller';

const results: { name: string; passed: boolean; error?: string }[] = [];

async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    results.push({ name, passed: true });
    console.log(`  PASS: ${name}`);
  } catch (err: any) {
    results.push({ name, passed: false, error: err?.message || String(err) });
    console.error(`  FAIL: ${name} -> ${err?.message || err}`);
  }
}

function makeCtx(req: any, handler: Function, cls: Function): any {
  return {
    switchToHttp: () => ({ getRequest: () => req }),
    getHandler: () => handler,
    getClass: () => cls,
  };
}

async function main() {
  console.log('\n=== Phase 0.2 RBAC & Record-Level Authorization Tests ===\n');

  const reflector = new Reflector();
  const jwtGuard = new JwtAuthGuard(reflector);
  const rolesGuard = new RolesGuard(reflector);
  const permsGuard = new PermissionsGuard(reflector);

  // 1. All 22 Prisma Role enum values exist in centralized policy matrix
  await test('1. All 22 Prisma Role enum values have explicit policy entries (incl. SCHOLARSHIP)', () => {
    const prismaRoles = Object.values(Role);
    assert.strictEqual(prismaRoles.length, 22);
    for (const r of prismaRoles) {
      const key = normalizeRole(r);
      assert.ok(rolePolicies[key], `Missing role policy for Prisma Role.${r} (${key})`);
      assert.ok(Array.isArray(rolePolicies[key].permissions));
      assert.ok(!rolePolicies[key].permissions.includes('*'), `Wildcard forbidden on ${key}`);
    }
  });

  // 2. Least-privilege boundaries
  await test('2. Least-privilege: ADMIN lacks roles.manage/system.config; ACCOUNTS lacks marks.*; SECURITY lacks approve_pass', () => {
    assert.strictEqual(hasPermission('SUPER_ADMIN', 'roles.manage'), true);
    assert.strictEqual(hasPermission('SUPER_ADMIN', 'system.config'), true);
    assert.strictEqual(hasPermission('ADMIN', 'roles.manage'), false);
    assert.strictEqual(hasPermission('ADMIN', 'system.config'), false);
    assert.strictEqual(hasPermission('ACCOUNTS', 'fees.verify'), true);
    assert.strictEqual(hasPermission('ACCOUNTS', 'marks.update'), false);
    assert.strictEqual(hasPermission('ACCOUNTS', 'marks.approve'), false);
    assert.strictEqual(hasPermission('FACULTY', 'marks.create'), true);
    assert.strictEqual(hasPermission('FACULTY', 'marks.approve'), false);
    assert.strictEqual(hasPermission('SECURITY', 'security.approve_pass'), false);
    assert.strictEqual(hasPermission('WARDEN', 'security.approve_pass'), true);
    assert.strictEqual(hasPermission('SCHOLARSHIP', 'scholarship.manage'), true);
    assert.strictEqual(hasPermission('STUDENT', 'student.read'), false);
    assert.strictEqual(hasPermission('STUDENT', 'student.read_own'), true);
  });

  // 3. PermissionsGuard never honors wildcard '*' from DB permissions array
  await test('3. PermissionsGuard ignores wildcard "*" in user.permissions and returns HTTP 403', () => {
    assert.throws(
      () =>
        permsGuard.canActivate(
          makeCtx(
            { user: { id: 'u1', role: Role.STUDENT, permissions: ['*'] } },
            AdminController.prototype.updateUserRole,
            AdminController,
          ),
        ),
      ForbiddenException,
    );
  });

  // 4. Student can access own marks, ONLY HOD-approved, and CANNOT access another student's marks
  await test('4. Student self-access: sees own approved marks only; blocked (403) from other students', async () => {
    const mockPrisma: any = {
      assessmentMark: {
        findMany: async () => [
          { id: 'm1', studentId: 'std-1', rollNumber: '2305201001', subjectCode: 'CS501', section: 'Section A', totalMarks: 80 },
          { id: 'm2', studentId: 'std-1', rollNumber: '2305201001', subjectCode: 'CS502', section: 'Section A', totalMarks: 60 },
        ],
      },
      approvalQueue: {
        findMany: async () => [{ subjectCode: 'CS501', section: 'Section A' }],
      },
    };
    const marksSvc = new MarksService(mockPrisma);
    const marksCtrl = new MarksController(marksSvc);
    const studentUser = { id: 'u-std', role: Role.STUDENT, identifier: '2305201001', student: { id: 'std-1', rollNumber: '2305201001' } };

    const own = await marksCtrl.getStudentMarks(studentUser, '2305201001');
    assert.strictEqual(own.count, 1, 'Unapproved CS502 must be filtered out for students');
    assert.strictEqual(own.data[0].subjectCode, 'CS501');

    await assert.rejects(
      () => marksCtrl.getStudentMarks(studentUser, '2305209999'),
      ForbiddenException,
    );
  });

  // 5. MarksService blocks arbitrary column injection
  await test('5. MarksService.updateCellMark blocks arbitrary field injection & invalid score', async () => {
    const mockPrisma: any = {
      assessmentMark: {
        findFirst: async () => ({ id: 'm1', rollNumber: '01', studentName: 'A', subjectName: 'DSA', modular1: 10 }),
      },
    };
    const marksSvc = new MarksService(mockPrisma);
    await assert.rejects(
      () => marksSvc.updateCellMark({ rollNumber: '01', subjectCode: 'CS501', assessment: 'totalMarks', score: 999 }),
      BadRequestException,
    );
    await assert.rejects(
      () => marksSvc.updateCellMark({ rollNumber: '01', subjectCode: 'CS501', assessment: 'modular1', score: 150 }),
      BadRequestException,
    );
  });

  // 6. Separation of duties: Faculty cannot approve own submitted marks
  await test('6. Separation of duties: faculty cannot approve marks & approver cannot self-approve', () => {
    assert.strictEqual(canApproveMarksSubmission({ id: 'u-fac', role: Role.FACULTY }, 'u-fac'), false);
    assert.strictEqual(canApproveMarksSubmission({ id: 'u-hod', role: Role.HOD }, 'u-hod'), false);
    assert.strictEqual(canApproveMarksSubmission({ id: 'u-hod', role: Role.HOD }, 'u-fac'), true);
  });

  // 7. Faculty & HOD department scoping (fail-closed)
  await test('7. Department scoping fails closed for HOD & Faculty across departments or missing dept', async () => {
    assert.strictEqual(checkScope({ role: 'HOD', department: 'CSE' }, { department: 'CSE' }), true);
    assert.strictEqual(checkScope({ role: 'HOD', department: 'CSE' }, { department: 'ECE' }), false);
    assert.strictEqual(checkScope({ role: 'HOD', department: 'CSE' }, { department: null }), false);
    assert.strictEqual(checkScope({ role: 'FACULTY', department: null }, { department: 'CSE' }), false);

    const mockStudentsSvc: any = { getAllStudents: async () => [] };
    const studentsCtrl = new StudentsController(mockStudentsSvc);
    await assert.rejects(
      () => studentsCtrl.getAllStudents({ role: Role.HOD, department: 'CSE' }, undefined, 'ECE'),
      ForbiddenException,
    );
    await assert.rejects(
      () => studentsCtrl.getAllStudents({ role: Role.FACULTY, department: null }),
      ForbiddenException,
    );

    const mockHodSvc: any = { getDashboard: async (d: string) => ({ dept: d }) };
    const hodCtrl = new HodController(mockHodSvc);
    await assert.rejects(
      () => hodCtrl.getDashboard({ role: Role.HOD, department: 'CSE' }, 'MECH'),
      ForbiddenException,
    );
  });

  // 8. Warden / Hostel scoping
  await test('8. Warden cannot access unrelated or unspecified hostel records', () => {
    assert.strictEqual(
      checkScope({ role: 'WARDEN', assignedHostel: 'Hostel A' }, { hostelName: 'Hostel A' }),
      true,
    );
    assert.strictEqual(
      checkScope({ role: 'WARDEN', assignedHostel: 'Hostel A' }, { hostelName: 'Hostel B' }),
      false,
    );
    assert.strictEqual(
      checkScope({ role: 'WARDEN', assignedHostel: 'Hostel A' }, { hostelName: null }),
      false,
    );
  });

  // 9. ACCOUNTS cannot modify marks (RolesGuard + PermissionsGuard -> 403)
  await test('9. ACCOUNTS role is denied (403) on marks modification endpoints', () => {
    assert.throws(
      () =>
        rolesGuard.canActivate(
          makeCtx({ user: { id: 'u-acc', role: Role.ACCOUNTS } }, MarksController.prototype.updateCell, MarksController),
        ),
      ForbiddenException,
    );
    assert.throws(
      () =>
        permsGuard.canActivate(
          makeCtx({ user: { id: 'u-acc', role: Role.ACCOUNTS, permissions: [] } }, MarksController.prototype.updateCell, MarksController),
        ),
      ForbiddenException,
    );
  });

  // 10. Restricted exports (ReportsController) enforce RolesGuard & PermissionsGuard
  await test('10. Restricted reports/exports deny STUDENT, SECURITY, and CANTEEN with HTTP 403', () => {
    for (const deniedRole of [Role.STUDENT, Role.SECURITY, Role.CANTEEN]) {
      assert.throws(
        () =>
          rolesGuard.canActivate(
            makeCtx({ user: { id: 'u-x', role: deniedRole } }, ReportsController.prototype.getAttendanceReport, ReportsController),
          ),
        ForbiddenException,
      );
    }
    assert.strictEqual(
      rolesGuard.canActivate(
        makeCtx({ user: { id: 'u-hod', role: Role.HOD } }, ReportsController.prototype.getAttendanceReport, ReportsController),
      ),
      true,
    );
  });

  // 11. Unauthenticated access returns HTTP 401
  await test('11. Unauthenticated users receive HTTP 401 across JwtAuthGuard, RolesGuard, and PermissionsGuard', () => {
    assert.throws(() => jwtGuard.handleRequest(null, null, null), UnauthorizedException);
    assert.throws(
      () => rolesGuard.canActivate(makeCtx({}, AdminController.prototype.updateUserRole, AdminController)),
      UnauthorizedException,
    );
    assert.throws(
      () => permsGuard.canActivate(makeCtx({}, ChatbotController.prototype.query, ChatbotController)),
      UnauthorizedException,
    );
  });

  // 12. Bonafide cross-student fallback removed
  await test('12. BonafideService.resolveStudent throws ForbiddenException instead of falling back to another student', async () => {
    const mockPrisma: any = { student: { findFirst: async () => null } };
    const bonafideSvc = new BonafideService(mockPrisma, {} as any);
    await assert.rejects(
      () => (bonafideSvc as any).resolveStudent({ id: 'unlinked-user', identifier: 'NO-MATCH' }),
      ForbiddenException,
    );
  });

  // 13. Canteen & Fees & DocumentWorkflow controller protections
  await test('13. Canteen, Fees, and DocumentWorkflow controllers enforce explicit Roles/Permissions', () => {
    assert.ok(Reflect.getMetadata(ROLES_KEY, CanteenController)?.includes(Role.CANTEEN));
    assert.ok(!Reflect.getMetadata(ROLES_KEY, CanteenController)?.includes(Role.STUDENT));
    assert.throws(
      () =>
        rolesGuard.canActivate(
          makeCtx({ user: { id: 'u-can', role: Role.CANTEEN } }, CanteenController.prototype.getHostelFeeStatus, CanteenController),
        ),
      ForbiddenException,
    );
    assert.ok(Reflect.getMetadata(ROLES_KEY, FeesController.prototype.approvePaymentProof)?.includes(Role.ACCOUNTS));
    assert.ok(!Reflect.getMetadata(ROLES_KEY, FeesController.prototype.approvePaymentProof)?.includes(Role.STUDENT));
    assert.ok(Reflect.getMetadata(PERMISSIONS_KEY, DocumentWorkflowController.prototype.reviewDocument)?.includes('documents.manage'));
    assert.strictEqual(
      Reflect.getMetadata(IS_PUBLIC_KEY, ChatbotController.prototype.query),
      undefined,
      'POST /chatbot/query must NOT be @Public()',
    );
  });

  // 14. AdminController no longer fabricates SUPER_ADMIN actor
  await test('14. AdminController.getActor throws UnauthorizedException when req.user is missing', () => {
    const adminCtrl = new AdminController({} as any, {} as any);
    assert.throws(() => (adminCtrl as any).getActor({}), UnauthorizedException);
  });

  // 15. AuditLogger redacts secrets & sensitive tokens automatically
  await test('15. AuditLoggerService redacts passwords, tokens, secrets, and PII fields', async () => {
    const sanitized: any = sanitizeAuditPayload({
      role: 'ADMIN',
      password: 'PlainPassword123!',
      passwordHash: '$2a$12$hash',
      resetToken: 'tok_abc',
      nested: { apiKey: 'AIzaSecret', jwt: 'eyJhbGciOi...', ok: true },
    });
    assert.strictEqual(sanitized.role, 'ADMIN');
    assert.strictEqual(sanitized.password, '[REDACTED]');
    assert.strictEqual(sanitized.passwordHash, '[REDACTED]');
    assert.strictEqual(sanitized.resetToken, '[REDACTED]');
    assert.strictEqual(sanitized.nested.apiKey, '[REDACTED]');
    assert.strictEqual(sanitized.nested.jwt, '[REDACTED]');
    assert.strictEqual(sanitized.nested.ok, true);

    let saved: any = null;
    const mockPrisma: any = {
      auditLog: { create: async ({ data }: any) => (saved = data) },
    };
    const audit = new AuditLoggerService(mockPrisma);
    await audit.log({
      actorName: 'Super Admin',
      actorRole: 'SUPER_ADMIN',
      module: 'RBAC',
      action: 'ROLE_CHANGED',
      newValue: { role: 'HOD', secret: 'top-secret' },
    });
    assert.ok(saved.newValue.includes('[REDACTED]'));
    assert.ok(!saved.newValue.includes('top-secret'));
  });

  // 16. Global APP_GUARD registered in AppModule
  await test('16. AppModule registers JwtAuthGuard, RolesGuard, and PermissionsGuard globally via APP_GUARD', () => {
    const appModSrc = fs.readFileSync(path.resolve(__dirname, 'src/app.module.ts'), 'utf8');
    assert.ok(appModSrc.includes('{ provide: APP_GUARD, useClass: JwtAuthGuard }'));
    assert.ok(appModSrc.includes('{ provide: APP_GUARD, useClass: RolesGuard }'));
    assert.ok(appModSrc.includes('{ provide: APP_GUARD, useClass: PermissionsGuard }'));
  });

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${results.length})\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal RBAC test runner error:', err);
  process.exit(1);
});

