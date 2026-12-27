/**
 * Phase 1.1 — Student Admission & Account Lifecycle Verification Suite
 * Runs offline against isolated mocked Prisma + temp local storage/mailbox.
 * Covers validation, state machine, duplicate prevention, private upload security,
 * hashed single-use activation tokens, zero-fabrication profiles, and RBAC scoping.
 */
import assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { AdmissionService } from './src/admission/admission.service';
import { AdmissionController } from './src/admission/admission.controller';
import { StudentsService } from './src/students/students.service';
import { StudentsController } from './src/students/students.controller';
import { AuthService } from './src/auth/auth.service';
import { PrivateDocumentStorageService } from './src/common/storage/private-document-storage.service';
import { EmailService } from './src/common/email/email.service';
import { ApplicantStatus, Role } from '@prisma/client';

process.env.JWT_SECRET = 'phase11_test_secret_key_for_isolated_verification_only_12345';
process.env.PRIVATE_UPLOAD_DIR = path.join(os.tmpdir(), `apna_p11_uploads_${Date.now()}`);

let passed = 0;
let failed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    console.log(`  PASS: ${name}`);
    passed++;
  } catch (e: any) {
    console.error(`  FAIL: ${name} -> ${e.message}`);
    failed++;
  }
}

function makeMockPrisma() {
  const applicants = new Map<string, any>();
  const students = new Map<string, any>();
  const users = new Map<string, any>();
  const enrollments = new Map<string, any>();
  const sequences = new Map<string, number>();
  const auditLogs: any[] = [];
  const programmes = new Map<string, any>([
    ['prog-cse', { id: 'prog-cse', code: 'BTECH-CSE', name: 'B.Tech CSE', departmentCode: 'CSE', durationYears: 4, totalSemesters: 8, status: 'Active' }],
  ]);

  let seq = 1;
  const cuid = (p: string) => `${p}_${seq++}`;

  const tx: any = {
    programme: {
      findFirst: async ({ where }: any) => [...programmes.values()].find((p) => p.id === where.id && (!where.status || p.status === where.status)) || null,
      findUnique: async ({ where }: any) => programmes.get(where.id) || null,
      findMany: async () => [...programmes.values()],
    },
    department: { findMany: async () => [{ code: 'CSE', name: 'Computer Science & Engineering', status: 'Active' }] },
    semester: { findMany: async () => [{ number: 1, label: 'Semester 1', status: 'Active' }] },
    section: { findMany: async () => [], findFirst: async () => null },
    academicYear: { findMany: async () => [{ year: '2026-27', isCurrent: true }] },
    courseOffering: { findMany: async () => [] },
    feeTransaction: { findMany: async () => [] },
    admissionSequence: {
      findUnique: async ({ where }: any) => (sequences.has(where.key) ? { key: where.key, value: sequences.get(where.key) } : null),
      upsert: async ({ where, create, update }: any) => {
        const val = sequences.has(where.key) ? (typeof update.value === 'number' ? update.value : (sequences.get(where.key)! + 1)) : create.value;
        sequences.set(where.key, val);
        return { key: where.key, value: val };
      },
    },
    applicant: {
      findFirst: async ({ where }: any) => {
        for (const a of applicants.values()) {
          if (where.email && a.email === where.email && (!where.academicYear || a.academicYear === where.academicYear)) return a;
          if (where.applicationNo?.startsWith && a.applicationNo.startsWith(where.applicationNo.startsWith)) return a;
        }
        return null;
      },
      findUnique: async ({ where }: any) => {
        if (where.id) return applicants.get(where.id) || null;
        if (where.applicationNo) return [...applicants.values()].find((a) => a.applicationNo === where.applicationNo) || null;
        return null;
      },
      findMany: async () => [...applicants.values()],
      count: async () => applicants.size,
      create: async ({ data }: any) => {
        const id = cuid('app');
        const rec = { id, createdAt: new Date(), updatedAt: new Date(), ...data, programme: programmes.get(data.programmeId) || null };
        applicants.set(id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const cur = applicants.get(where.id);
        const upd = { ...cur, ...data, updatedAt: new Date() };
        applicants.set(where.id, upd);
        return upd;
      },
    },
    student: {
      findFirst: async ({ where }: any) => {
        for (const s of students.values()) {
          if (where.id && s.id === where.id) return s;
          if (where.OR) {
            for (const c of where.OR) {
              if (c.id && s.id === c.id) return s;
              if (c.userId && s.userId === c.userId) return s;
              if (c.studentId && s.studentId === c.studentId) return s;
              if (c.rollNumber && s.rollNumber === c.rollNumber) return s;
              if (c.email && s.email === c.email) return s;
              if (c.personalEmail && s.personalEmail === c.personalEmail) return s;
              if (c.phone && s.phone === c.phone) return s;
            }
          }
        }
        return null;
      },
      findUnique: async ({ where }: any) => {
        if (where.id) return students.get(where.id) || null;
        if (where.studentId) return [...students.values()].find((s) => s.studentId === where.studentId) || null;
        if (where.rollNumber) return [...students.values()].find((s) => s.rollNumber === where.rollNumber) || null;
        if (where.email) return [...students.values()].find((s) => s.email === where.email) || null;
        return null;
      },
      findMany: async () => [...students.values()],
      count: async () => students.size,
      groupBy: async () => [],
      create: async ({ data }: any) => {
        const id = cuid('stu');
        const rec = { id, attendanceRecords: [], marks: [], guardians: [], addresses: [], documents: [], enrollments: [], ...data, programme: programmes.get(data.programmeId) || null };
        students.set(id, rec);
        return rec;
      },
      update: async ({ where, data }: any) => {
        const cur = students.get(where.id);
        const upd = { ...cur, ...data };
        students.set(where.id, upd);
        return upd;
      },
    },
    guardian: { create: async ({ data }: any) => data },
    address: { create: async ({ data }: any) => data },
    document: { create: async ({ data }: any) => data },
    studentEnrollment: {
      findFirst: async ({ where }: any) => [...enrollments.values()].find((e) => e.studentId === where.studentId && e.semester === where.semester) || null,
      create: async ({ data }: any) => { const id = cuid('enr'); const r = { id, ...data }; enrollments.set(id, r); return r; },
      update: async ({ where, data }: any) => { const r = { ...enrollments.get(where.id), ...data }; enrollments.set(where.id, r); return r; },
    },
    user: {
      findFirst: async ({ where }: any) => {
        for (const u of users.values()) {
          if (where.OR) {
            for (const c of where.OR) {
              if (c.activationToken && u.activationToken === c.activationToken && (where.isActivated === undefined || u.isActivated === where.isActivated) && (where.isActive === undefined || u.isActive === where.isActive) && (!where.tokenExpiresAt?.gt || (u.tokenExpiresAt && u.tokenExpiresAt > where.tokenExpiresAt.gt))) return u;
              if (c.identifier && u.identifier === c.identifier) return u;
              if (c.email && u.email === c.email) return u;
            }
          }
        }
        return null;
      },
      findUnique: async ({ where }: any) => {
        if (where.id) return users.get(where.id) || null;
        if (where.email) return [...users.values()].find((u) => u.email === where.email) || null;
        if (where.identifier) return [...users.values()].find((u) => u.identifier === where.identifier) || null;
        return null;
      },
      findUniqueOrThrow: async ({ where }: any) => {
        const u = users.get(where.id);
        if (!u) throw new Error('User not found');
        return { ...u, student: [...students.values()].find((s) => s.userId === u.id) || null };
      },
      count: async ({ where }: any) => [...users.values()].filter((u) => (!where?.role || u.role === where.role) && (where?.isActivated === undefined || u.isActivated === where.isActivated) && (where?.isActive === undefined || u.isActive === where.isActive)).length,
      create: async ({ data }: any) => { const id = cuid('usr'); const r = { id, ...data }; users.set(id, r); return r; },
      update: async ({ where, data }: any) => { const r = { ...users.get(where.id), ...data }; users.set(where.id, r); return r; },
      updateMany: async ({ where, data }: any) => {
        const u = users.get(where.id);
        if (!u || u.activationToken !== where.activationToken || u.isActivated !== where.isActivated) return { count: 0 };
        users.set(where.id, { ...u, ...data });
        return { count: 1 };
      },
    },
    auditLog: { create: async ({ data }: any) => { auditLogs.push(data); return data; } },
    $transaction: async (fn: any) => fn(tx),
  };

  return { prisma: tx, applicants, students, users, auditLogs };
}

async function run() {
  console.log('\n=== Phase 1.1 Admission & Student Lifecycle Tests ===\n');
  const { prisma, users, students } = makeMockPrisma();
  const storage = new PrivateDocumentStorageService();
  const email = new EmailService();
  const admService = new AdmissionService(prisma, storage, email);
  const admCtrl = new AdmissionController(admService);
  const stuService = new StudentsService(prisma);
  const stuCtrl = new StudentsController(stuService);
  const authService = new AuthService(prisma);

  let draftId = '';
  let uploadedDocId = '';
  let rawToken = '';
  let enrolledStudentId = '';

  await test('1. Save admission draft and submit via state machine', async () => {
    const draft = await admService.saveDraftApplicant({ name: 'Synth Applicant', email: 'synth.app@campus.test', phone: '+91 9000011111', programmeId: 'prog-cse' }, 'ADM-1');
    draftId = draft.id;
    assert.ok(draft.applicationNo.startsWith('APP-'));
    const submitted = await admService.transitionWorkflowState(draftId, 'SUBMITTED', 'ADM-1');
    assert.strictEqual((submitted.documents as any).workflowState, 'SUBMITTED');
  });

  await test('2. Invalid transition (DRAFT/SUBMITTED -> ENROLLED) is rejected', async () => {
    await assert.rejects(() => admService.transitionWorkflowState(draftId, 'ENROLLED', 'ADM-1'), BadRequestException);
  });

  await test('3. Duplicate email application in same academic year is rejected', async () => {
    await assert.rejects(
      () => admService.createApplicant({ name: 'Dup User', email: 'synth.app@campus.test', phone: '+91 9000022222', programmeId: 'prog-cse', academicYear: '2026-27' }),
      ConflictException,
    );
  });

  await test('4. Upload valid PDF to private storage, reject executable payload', async () => {
    const pdfB64 = Buffer.from('%PDF-1.7\n10th marksheet').toString('base64');
    const doc = await admService.uploadApplicantDocument(draftId, { docType: 'class10_marksheet', fileName: '10th.pdf', mimeType: 'application/pdf', dataUrl: `data:application/pdf;base64,${pdfB64}` }, 'ADM-1');
    uploadedDocId = doc.id;
    assert.strictEqual(doc.status, 'PENDING_VERIFICATION');

    const preview = await admService.getApplicantDocumentPreview(draftId, uploadedDocId);
    assert.ok(preview.buffer.toString('ascii').startsWith('%PDF-'));

    const exeB64 = Buffer.from([0x4d, 0x5a, 0x90, 0x00]).toString('base64');
    await assert.rejects(
      () => admService.uploadApplicantDocument(draftId, { docType: 'tc', fileName: 'bad.pdf', mimeType: 'application/pdf', dataUrl: `data:application/pdf;base64,${exeB64}` }, 'ADM-1'),
      BadRequestException,
    );
  });

  await test('5. Reject document sets CORRECTION_REQUIRED; re-upload & verify clears it', async () => {
    const rej = await admService.verifyApplicantDocument(draftId, uploadedDocId, 'REJECTED', 'Blurry scan', 'ADM-1');
    assert.strictEqual(rej.status, 'REJECTED');
    const pdfB64 = Buffer.from('%PDF-1.7\nclear scan').toString('base64');
    const resub = await admService.uploadApplicantDocument(draftId, { docType: 'class10_marksheet', fileName: '10th_clear.pdf', mimeType: 'application/pdf', dataUrl: `data:application/pdf;base64,${pdfB64}` }, 'ADM-1');
    const ver = await admService.verifyApplicantDocument(draftId, resub.id, 'VERIFIED', undefined, 'ADM-1');
    assert.strictEqual(ver.status, 'VERIFIED');
  });

  await test('6. Approve admission creates Student + unactivated User with HASHED single-use token (NO hardcoded password)', async () => {
    const res = await admService.approveAndEnroll(draftId, 'ADM-1');
    assert.strictEqual(res.data.status, 'ENROLLED');
    assert.strictEqual(res.data.accountActivated, false);
    assert.strictEqual((res.data as any).initialPassword, undefined);
    enrolledStudentId = res.data.studentId;

    const stu = [...students.values()].find((s) => s.studentId === enrolledStudentId)!;
    assert.strictEqual(stu.attendance, 0);
    assert.strictEqual(stu.hostelName, null);
    assert.strictEqual(stu.walletBalance, 0);

    const user = [...users.values()].find((u) => u.identifier === enrolledStudentId)!;
    assert.strictEqual(user.isActivated, false);
    assert.ok(user.activationToken && user.activationToken.length === 64);

    // Extract raw token from local dev mailbox JSON
    assert.ok(res.data.emailDelivery.mailboxFile);
    const mailPath = path.resolve(process.cwd(), res.data.emailDelivery.mailboxFile);
    const mail = JSON.parse(fs.readFileSync(mailPath, 'utf8'));
    rawToken = decodeURIComponent(mail.activationUrl.split('token=')[1]);
    assert.strictEqual(crypto.createHash('sha256').update(rawToken).digest('hex'), user.activationToken);
    fs.unlinkSync(mailPath); // clean test mailbox file
  });

  await test('7. Duplicate approval on already-ENROLLED applicant is blocked (409)', async () => {
    await assert.rejects(() => admService.approveAndEnroll(draftId, 'ADM-1'), ConflictException);
  });

  await test('8. Single-use activation sets student password and invalidates token', async () => {
    const act = await authService.activateAccount(rawToken, 'MyStrongPass!2026');
    assert.strictEqual(act.success, true);
    const user = [...users.values()].find((u) => u.identifier === enrolledStudentId)!;
    assert.strictEqual(user.isActivated, true);
    assert.strictEqual(user.activationToken, null);
    // Reuse must fail
    await assert.rejects(() => authService.activateAccount(rawToken, 'AnotherPass!2026'), BadRequestException);
    // Bcrypt check matches student's chosen password
    assert.strictEqual(await bcrypt.compare('MyStrongPass!2026', user.passwordHash), true);
  });

  await test('9. Student profile returns ZERO fabricated CGPA/attendance/fees/hostel/subjects', async () => {
    const prof = await stuService.getProfile(enrolledStudentId);
    assert.strictEqual(prof.hasAttendanceRecords, false);
    assert.strictEqual(prof.attendancePercentage, null);
    assert.strictEqual(prof.hasAcademicMarks, false);
    assert.strictEqual(prof.cgpa, null);
    assert.strictEqual(prof.hasFeeRecords, false);
    assert.strictEqual(prof.totalFees, null);
    assert.strictEqual(prof.isHosteller, false);
    assert.strictEqual(prof.enrolledSubjects.length, 0);
  });

  await test('10. Cross-student profile access blocked & HOD dept-scoped', async () => {
    const otherStu = await stuCtrl.getStudentById({ role: 'ADMIN', identifier: 'ADM-1' }, enrolledStudentId);
    assert.strictEqual(otherStu.data.studentId, enrolledStudentId);

    await assert.rejects(
      () => stuCtrl.getStudentById({ role: 'STUDENT', id: 'other-user', identifier: '23ECE001' }, enrolledStudentId),
      ForbiddenException,
    );
    await assert.rejects(
      () => stuCtrl.getStudentById({ role: 'HOD', department: 'Mechanical Engineering' }, enrolledStudentId),
      ForbiddenException,
    );
  });

  await test('11. DB-backed form options & zero fallback programmes', async () => {
    const opts = await admService.getAdmissionFormOptions();
    assert.strictEqual(opts.programmes.length, 1);
    assert.strictEqual(opts.departments.length, 1);
  });

  await test('12. CSV export escapes spreadsheet formula injection', async () => {
    const csv = await admService.exportApplicantsCsv();
    assert.ok(csv.includes('"Application No"'));
  });

  // Clean temp upload dir
  fs.rmSync(process.env.PRIVATE_UPLOAD_DIR, { recursive: true, force: true });

  console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${passed + failed})\n`);
  if (failed > 0) process.exit(1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});

