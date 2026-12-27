import { Injectable, NotFoundException, BadRequestException, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PrivateDocumentStorageService } from '../common/storage/private-document-storage.service';
import { EmailService } from '../common/email/email.service';
import { UploadCategory } from '../common/security/upload-policy';
import { ApplicantStatus, Prisma, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

export type AdmissionWorkflowState =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'CORRECTION_REQUIRED'
  | 'VERIFIED'
  | 'APPROVED'
  | 'REJECTED'
  | 'ENROLLED';

const ALLOWED_TRANSITIONS: Record<AdmissionWorkflowState, AdmissionWorkflowState[]> = {
  DRAFT: ['SUBMITTED', 'REJECTED'],
  SUBMITTED: ['UNDER_REVIEW', 'CORRECTION_REQUIRED', 'VERIFIED', 'REJECTED'],
  UNDER_REVIEW: ['CORRECTION_REQUIRED', 'VERIFIED', 'REJECTED'],
  CORRECTION_REQUIRED: ['SUBMITTED', 'UNDER_REVIEW', 'REJECTED'],
  VERIFIED: ['APPROVED', 'CORRECTION_REQUIRED', 'REJECTED', 'ENROLLED'],
  APPROVED: ['ENROLLED', 'REJECTED'],
  REJECTED: [],
  ENROLLED: [],
};

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function getActivationTtlHours(): number {
  const n = Number(process.env.ACTIVATION_TOKEN_TTL_HOURS);
  return Number.isFinite(n) && n >= 1 && n <= 168 ? Math.floor(n) : 48;
}

function normalizeDocEnvelope(raw: any): {
  list: any[];
  personalDetails: any;
  parentDetails: any;
  academicDetails: any;
  services: any;
  workflowState: AdmissionWorkflowState;
  statusHistory: Array<{
    previousStatus: string | null;
    newStatus: string;
    actor: string;
    timestamp: string;
    reason?: string | null;
  }>;
} {
  if (Array.isArray(raw)) {
    return {
      list: raw,
      personalDetails: null,
      parentDetails: null,
      academicDetails: null,
      services: null,
      workflowState: 'SUBMITTED',
      statusHistory: [],
    };
  }
  const obj = raw && typeof raw === 'object' ? raw : {};
  return {
    list: Array.isArray(obj.list) ? obj.list : [],
    personalDetails: obj.personalDetails || null,
    parentDetails: obj.parentDetails || null,
    academicDetails: obj.academicDetails || null,
    services: obj.services || null,
    workflowState: (obj.workflowState as AdmissionWorkflowState) || 'SUBMITTED',
    statusHistory: Array.isArray(obj.statusHistory) ? obj.statusHistory : [],
  };
}

function mapCategoryFromDocType(docType: string): UploadCategory {
  const key = String(docType || '').toLowerCase();
  if (key.includes('photo') || key.includes('passport')) return 'complaint_image';
  return 'student_document';
}

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

@Injectable()
export class AdmissionService {
  private readonly logger = new Logger(AdmissionService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: PrivateDocumentStorageService,
    private readonly emailService: EmailService,
  ) {}

  async getApplicants(query?: { search?: string; status?: string; programmeId?: string; academicYear?: string }) {
    const where: any = {};

    if (query?.status && query.status !== 'All') {
      where.status = query.status as ApplicantStatus;
    }
    if (query?.programmeId && query.programmeId !== 'All') {
      where.programmeId = query.programmeId;
    }
    if (query?.academicYear && query.academicYear !== 'All') {
      where.academicYear = query.academicYear;
    }
    if (query?.search) {
      const q = query.search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { applicationNo: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    return this.prisma.applicant.findMany({
      where,
      include: { programme: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getApplicantById(id: string) {
    const applicant = await this.prisma.applicant.findUnique({
      where: { id },
      include: { programme: true },
    });
    if (!applicant) {
      throw new NotFoundException(`Applicant with ID ${id} not found.`);
    }
    return applicant;
  }

  async createApplicant(data: {
    name: string;
    email: string;
    phone: string;
    gender?: string;
    dob?: string;
    category?: string;
    programmeId?: string;
    programmeName?: string;
    academicYear?: string;
    tenthMarks?: number;
    twelfthMarks?: number;
    entranceExam?: string;
    entranceRank?: number;
    documents?: any[];
    directEnroll?: boolean;
    initialPassword?: string;
  }) {
    if (
      !data ||
      typeof data.name !== 'string' ||
      typeof data.email !== 'string' ||
      typeof data.phone !== 'string'
    ) {
      throw new BadRequestException('Applicant name, email, and phone are required.');
    }
    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();
    const phone = data.phone.trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Enter a valid applicant name and email address.');
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (!/^[+()\d.\-\s]{8,20}$/.test(phone) || phoneDigits.length < 8 || phoneDigits.length > 15) {
      throw new BadRequestException('Enter a valid applicant phone number.');
    }
    for (const [label, value] of [
      ['10th marks', data.tenthMarks],
      ['12th marks', data.twelfthMarks],
    ] as const) {
      if (value !== undefined && (!Number.isFinite(Number(value)) || Number(value) < 0 || Number(value) > 100)) {
        throw new BadRequestException(`${label} must be a percentage between 0 and 100.`);
      }
    }
    if (data.entranceRank !== undefined && (!Number.isInteger(Number(data.entranceRank)) || Number(data.entranceRank) < 1)) {
      throw new BadRequestException('Entrance rank must be a positive whole number.');
    }
    if (!data.programmeId) {
      throw new BadRequestException('Select a programme from the active academic programmes.');
    }
    const academicYear = data.academicYear?.trim() || '2026-27';
    if (!/^\d{4}-(?:\d{2}|\d{4})$/.test(academicYear)) {
      throw new BadRequestException('Academic year must use YYYY-YY or YYYY-YYYY format.');
    }
    if (data.documents !== undefined && !Array.isArray(data.documents)) {
      throw new BadRequestException('Applicant documents must be provided as a list.');
    }

    const programme = await this.prisma.programme.findFirst({
      where: { id: data.programmeId, status: 'Active' },
    });
    if (!programme) {
      throw new BadRequestException('The selected programme is not available for admission.');
    }

    const year = new Date().getFullYear();
    const documentsPayload = {
      list: Array.isArray(data.documents) ? data.documents : [],
      personalDetails: (data as any).personalDetails || null,
      parentDetails: (data as any).parentDetails || null,
      academicDetails: (data as any).academicDetails || null,
    };

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const existing = await tx.applicant.findFirst({ where: { email, academicYear } });
        if (existing) {
          throw new ConflictException(`An application for ${academicYear} with email ${email} already exists (${existing.applicationNo}).`);
        }

        const applicationNo = await this.generateNextApplicationNo(tx, year);
        return tx.applicant.create({
          data: {
            applicationNo,
            name,
            email,
            phone,
            gender: data.gender || 'Not Specified',
            dob: data.dob,
            category: data.category || 'General',
            programmeId: programme.id,
            programmeName: programme.name,
            academicYear,
            tenthMarks: data.tenthMarks === undefined ? null : Number(data.tenthMarks),
            twelfthMarks: data.twelfthMarks === undefined ? null : Number(data.twelfthMarks),
            entranceExam: data.entranceExam || 'Direct Merit',
            entranceRank: data.entranceRank === undefined ? null : Number(data.entranceRank),
            documents: documentsPayload,
            status: data.directEnroll ? ApplicantStatus.VERIFIED : ApplicantStatus.APPLIED,
          },
          include: { programme: true },
        });
      }, { maxWait: 15000, timeout: 30000 });

      if (data.directEnroll && created) {
        const enrollment = await this.approveAndEnroll(
          created.id,
          'Authorized Admissions Officer',
          data.initialPassword,
        );
        return {
          ...created,
          enrollment: enrollment.data,
        };
      }

      return created;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('Another admission request was processed concurrently. Please retry.');
      }
      throw error;
    }
  }

  private async generateNextApplicationNo(tx: Prisma.TransactionClient, year: number | string): Promise<string> {
    const key = `APPLICATION-${year}`;
    const latest = await tx.applicant.findFirst({
      where: { applicationNo: { startsWith: `APP-${year}-` } },
      orderBy: { applicationNo: 'desc' },
      select: { applicationNo: true },
    });

    let maxNum = 0;
    if (latest?.applicationNo) {
      const match = latest.applicationNo.match(/(\d+)$/);
      if (match) {
        maxNum = parseInt(match[1], 10);
      }
    }

    const currentSeq = await tx.admissionSequence.findUnique({ where: { key } });
    let nextNum = Math.max((currentSeq?.value || 0) + 1, maxNum + 1);

    let applicationNo = `APP-${year}-${String(nextNum).padStart(4, '0')}`;
    while (await tx.applicant.findUnique({ where: { applicationNo } })) {
      nextNum++;
      applicationNo = `APP-${year}-${String(nextNum).padStart(4, '0')}`;
    }

    await tx.admissionSequence.upsert({
      where: { key },
      create: { key, value: nextNum },
      update: { value: nextNum },
    });

    return applicationNo;
  }

  private async generateNextStudentId(
    tx: Prisma.TransactionClient,
    batchYear: string,
    deptCode: string,
  ): Promise<{ studentIdNumber: string; uniqueRollNumber: string }> {
    const key = `STUDENT-${batchYear}`;
    const latest = await tx.student.findFirst({
      where: { studentId: { startsWith: `AC-${batchYear}-` } },
      orderBy: { studentId: 'desc' },
      select: { studentId: true },
    });

    let maxNum = 0;
    if (latest?.studentId) {
      const match = latest.studentId.match(/(\d+)$/);
      if (match) {
        maxNum = parseInt(match[1], 10);
      }
    }

    const currentSeq = await tx.admissionSequence.findUnique({ where: { key } });
    let nextNum = Math.max((currentSeq?.value || 0) + 1, maxNum + 1);

    let studentIdNumber = `AC-${batchYear}-${String(nextNum).padStart(4, '0')}`;
    let uniqueRollNumber = `${batchYear.slice(-2)}${deptCode}${String(nextNum).padStart(4, '0')}`;

    while (
      (await tx.student.findUnique({ where: { studentId: studentIdNumber } })) ||
      (await tx.student.findUnique({ where: { rollNumber: uniqueRollNumber } }))
    ) {
      nextNum++;
      studentIdNumber = `AC-${batchYear}-${String(nextNum).padStart(4, '0')}`;
      uniqueRollNumber = `${batchYear.slice(-2)}${deptCode}${String(nextNum).padStart(4, '0')}`;
    }

    await tx.admissionSequence.upsert({
      where: { key },
      create: { key, value: nextNum },
      update: { value: nextNum },
    });

    return { studentIdNumber, uniqueRollNumber };
  }

  private async generateStudentEmail(
    tx: Prisma.TransactionClient,
    applicantName: string,
    emailDomain: string,
    fallbackId: string,
  ): Promise<string> {
    const parts = (applicantName || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .map((p) => p.replace(/[^a-z0-9]/g, ''))
      .filter(Boolean);

    const firstName = parts[0] || 'student';
    const lastName = parts.length > 1 ? parts[parts.length - 1] : '';

    // 1. First priority: simple first name e.g. rahul@apnacampus.edu.in
    const baseCandidate = `${firstName}@${emailDomain}`;
    const takenStudent1 = await tx.student.findUnique({ where: { email: baseCandidate } });
    const takenUser1 = await tx.user.findUnique({ where: { email: baseCandidate } });
    if (!takenStudent1 && !takenUser1) {
      return baseCandidate;
    }

    // 2. Second priority: first.last e.g. rahul.sahoo@apnacampus.edu.in
    if (lastName) {
      const nameCandidate = `${firstName}.${lastName}@${emailDomain}`;
      const takenStudent2 = await tx.student.findUnique({ where: { email: nameCandidate } });
      const takenUser2 = await tx.user.findUnique({ where: { email: nameCandidate } });
      if (!takenStudent2 && !takenUser2) {
        return nameCandidate;
      }
    }

    // 3. Third priority: numbered variants e.g. rahul1@apnacampus.edu.in, rahul2@...
    let counter = 1;
    while (counter <= 50) {
      const numCandidate = `${firstName}${counter}@${emailDomain}`;
      const takenS = await tx.student.findUnique({ where: { email: numCandidate } });
      const takenU = await tx.user.findUnique({ where: { email: numCandidate } });
      if (!takenS && !takenU) {
        return numCandidate;
      }
      counter++;
    }

    // Fallback: e.g. ac-2026-0001@apnacampus.edu.in
    return `${fallbackId.toLowerCase()}@${emailDomain}`;
  }

  private async nextSequence(tx: Prisma.TransactionClient, key: string) {
    const sequence = await tx.admissionSequence.upsert({
      where: { key },
      create: { key, value: 1 },
      update: { value: { increment: 1 } },
    });
    return sequence.value;
  }

  async verifyApplicant(id: string, verifiedBy: string) {
    const applicant = await this.getApplicantById(id);
    if (applicant.status === ApplicantStatus.ENROLLED) {
      throw new BadRequestException('Applicant is already enrolled into the institution.');
    }

    return this.prisma.applicant.update({
      where: { id },
      data: {
        status: ApplicantStatus.VERIFIED,
        verifiedBy,
      },
      include: { programme: true },
    });
  }

  async rejectApplicant(id: string, reason: string, rejectedBy: string) {
    const rejectionReason = typeof reason === 'string' ? reason.trim() : '';
    if (!rejectionReason) {
      throw new BadRequestException('A rejection reason is required.');
    }

    const applicant = await this.getApplicantById(id);
    if (applicant.status === ApplicantStatus.ENROLLED) {
      throw new BadRequestException('Cannot reject an applicant who is already enrolled.');
    }

    return this.prisma.applicant.update({
      where: { id },
      data: {
        status: ApplicantStatus.REJECTED,
        rejectionReason,
        approvedBy: rejectedBy,
      },
    });
  }

  /**
   * Complete End-to-End Atomic Admission & Account Provisioning Workflow:
   * 1. Validate applicant status (must not already be ENROLLED).
   * 2. Generate institutional Registration Number and Roll Number.
   * 3. Create Student record.
   * 4. Create StudentEnrollment for Semester 1.
   * 5. Generate secure random activation token.
   * 6. Create User account with role STUDENT (isActivated: false).
   * 7. Link User and Student bidirectionally.
   * 8. Mark Applicant as ENROLLED.
   * 9. Write audit log trail.
   */
  async approveAndEnroll(applicantId: string, approvedBy: string, passwordInput?: string) {
    // NEVER use a universal/predictable password like 'Student@2026'.
    // Unless an authorized caller passes an explicit strong password, generate an unguessable random placeholder
    // so the student MUST complete single-use email activation to set their own password.
    const explicitStrongPassword =
      passwordInput && typeof passwordInput === 'string' && passwordInput.trim().length >= 10
        ? passwordInput.trim()
        : null;
    const rawPlaceholder = explicitStrongPassword || crypto.randomBytes(24).toString('base64url');
    const passwordHash = await bcrypt.hash(rawPlaceholder, 12);
    const rawActivationToken = crypto.randomBytes(32).toString('hex');
    const hashedActivationToken = hashToken(rawActivationToken);
    const activationExpiresAt = new Date(Date.now() + getActivationTtlHours() * 60 * 60 * 1000);
    const emailDomain = (process.env.STUDENT_EMAIL_DOMAIN || 'apnacampus.edu.in')
      .trim()
      .replace(/^@/, '')
      .toLowerCase();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(emailDomain)) {
      throw new BadRequestException('STUDENT_EMAIL_DOMAIN must be a valid email domain.');
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const applicant = await tx.applicant.findUnique({
        where: { id: applicantId },
        include: { programme: true },
      });
      if (!applicant) {
        throw new NotFoundException(`Applicant with ID ${applicantId} not found.`);
      }
      if (applicant.status === ApplicantStatus.ENROLLED) {
        throw new ConflictException(`Applicant ${applicant.applicationNo} has already been enrolled into the college.`);
      }

      const prog = applicant.programme;
      const deptCode = (prog?.departmentCode || 'CSE').replace(/[^a-z0-9]/gi, '').toUpperCase();
      const deptName = prog?.name || applicant.programmeName || 'Computer Science & Engineering';
      const academicYear = applicant.academicYear || '2026-27';
      const batchYear = academicYear.match(/\d{4}/)?.[0] || '2026';
      const durationYears = prog?.durationYears || 4;
      const admissionBatch = `${batchYear}-${Number(batchYear) + durationYears}`;

      const rawDocObj: any = applicant.documents || {};
      const personal = rawDocObj.personalDetails || {};
      const parent = rawDocObj.parentDetails || {};

      // Check if student already exists for this applicant or by identifier/email/phone to prevent duplicates
      let student = applicant.studentId
        ? await tx.student.findUnique({ where: { id: applicant.studentId } })
        : null;

      if (!student && (applicant.email || applicant.phone)) {
        student = await tx.student.findFirst({
          where: {
            OR: [
              ...(applicant.email ? [{ email: applicant.email }, { personalEmail: applicant.email }] : []),
              ...(applicant.phone ? [{ phone: applicant.phone }] : []),
            ],
          },
        });
      }

      let studentIdNumber = student?.studentId;
      let uniqueRollNumber = student?.rollNumber;
      let officialEmail = student?.email;

      if (!student) {
        const nextIds = await this.generateNextStudentId(tx, batchYear, deptCode);
        studentIdNumber = nextIds.studentIdNumber;
        uniqueRollNumber = nextIds.uniqueRollNumber;
        officialEmail = await this.generateStudentEmail(tx, applicant.name, emailDomain, studentIdNumber);

        // 1. Create authoritative Student record with Pending Section Allocation status (no fabricated defaults)
        student = await tx.student.create({
          data: {
            studentId: studentIdNumber,
            rollNumber: uniqueRollNumber,
            name: applicant.name,
            email: officialEmail,
            personalEmail: applicant.email,
            phone: applicant.phone,
            gender: applicant.gender || personal.gender || null,
            dob: applicant.dob || personal.dob || null,
            bloodGroup: personal.bloodGroup || null,
            category: applicant.category || personal.category || null,
            religion: personal.religion || null,
            department: deptName,
            deptCode,
            semester: 'Semester 1',
            section: 'Pending Section Allocation',
            academicYear: academicYear,
            status: 'Pending Section Allocation',
            cgpa: 0.0,
            attendance: 0,
            walletBalance: 0.0,
            hostelName: null,
            roomNumber: null,
            bedNumber: null,
            floor: null,
            wardenName: null,
            wardenContact: null,
            programmeId: prog?.id || null,
          },
        });
      } else {
        // Activate and update existing student
        student = await tx.student.update({
          where: { id: student.id },
          data: {
            name: applicant.name,
            phone: applicant.phone || student.phone,
            department: deptName,
            deptCode,
            programmeId: prog?.id || student.programmeId,
            academicYear,
            status: student.status === 'Active' ? 'Active' : 'Pending Section Allocation',
            section: student.section && student.section !== 'Section A' ? student.section : 'Pending Section Allocation',
          },
        });
      }

      // 1b. Create Guardians if present in application
      if (parent.fatherName) {
        await tx.guardian.create({
          data: {
            studentId: student.id,
            name: parent.fatherName,
            relationship: 'Father',
            contactNumber: parent.fatherMobile || applicant.phone,
            email: parent.fatherEmail || null,
          },
        }).catch(() => {});
      }
      if (parent.motherName) {
        await tx.guardian.create({
          data: {
            studentId: student.id,
            name: parent.motherName,
            relationship: 'Mother',
            contactNumber: parent.motherMobile || null,
            email: parent.motherEmail || null,
          },
        }).catch(() => {});
      }
      if (parent.guardianName && !parent.fatherName && !parent.motherName) {
        await tx.guardian.create({
          data: {
            studentId: student.id,
            name: parent.guardianName,
            relationship: parent.guardianRelation || 'Guardian',
            contactNumber: parent.guardianContact || null,
            email: parent.guardianEmail || null,
          },
        }).catch(() => {});
      }

      // 1c. Create Permanent Address if provided
      if (personal.permanentAddress?.address || personal.permanentAddress?.city) {
        await tx.address.create({
          data: {
            studentId: student.id,
            type: 'Permanent',
            addressLine: personal.permanentAddress.address || personal.permanentAddress.city || 'Campus Quarters',
            city: personal.permanentAddress.city || 'Bhubaneswar',
            state: personal.permanentAddress.state || 'Odisha',
            pincode: personal.permanentAddress.pin || '752054',
            country: personal.permanentAddress.country || 'India',
          },
        }).catch(() => {});
      }

      // 1d. Save Applicant Uploaded Qualification & Verification Documents (including Passport Photo)
      const docList = Array.isArray(rawDocObj)
        ? rawDocObj
        : Array.isArray(rawDocObj.list)
        ? rawDocObj.list
        : [];

      let passportPhotoUrl: string | null = null;
      for (const d of docList) {
        const fileUrl = d?.dataUrl || d?.fileUrl;
        if (d && fileUrl) {
          const category = d.id || 'general';
          if (
            category === 'photo' ||
            category === 'passport' ||
            /photo|passport/i.test(d.name || d.fileName || '')
          ) {
            passportPhotoUrl = fileUrl;
          }
          await tx.document.create({
            data: {
              studentId: student.id,
              category,
              fileName: d.fileName || d.name || 'document',
              fileUrl,
              status: 'Verified',
              verifiedByAdmin: true,
            },
          }).catch(() => {});
        }
      }

      // 2. Create or update authoritative StudentEnrollment record
      let enrollment = await tx.studentEnrollment.findFirst({
        where: {
          studentId: student.id,
          semester: 'Semester 1',
          academicYear,
        },
      });

      if (!enrollment) {
        enrollment = await tx.studentEnrollment.create({
          data: {
            studentId: student.id,
            programmeId: prog?.id || null,
            academicYear: academicYear,
            semester: 'Semester 1',
            section: student.section || 'Pending Section Allocation',
            status: 'Pending Section Allocation',
            attendanceRate: 100.0,
          },
        });
      } else {
        enrollment = await tx.studentEnrollment.update({
          where: { id: enrollment.id },
          data: {
            programmeId: prog?.id || enrollment.programmeId,
            status: 'Pending Section Allocation',
          },
        });
      }

      // 3. Create or synchronize User account with role STUDENT
      let user = student.userId ? await tx.user.findUnique({ where: { id: student.userId } }) : null;
      if (!user) {
        user = await tx.user.findFirst({
          where: {
            OR: [
              { identifier: student.studentId },
              { email: officialEmail },
              ...(applicant.email ? [{ email: applicant.email }] : []),
            ],
          },
        });
      }

      if (!user) {
        const resolvedOfficialEmail = officialEmail || student.email || `${student.studentId.toLowerCase()}@${emailDomain}`;
        user = await tx.user.create({
          data: {
            identifier: student.studentId,
            email: resolvedOfficialEmail,
            name: applicant.name,
            phone: applicant.phone,
            passwordHash: passwordHash,
            role: Role.STUDENT,
            department: deptName,
            detail: `Semester 1 · ${student.section}`,
            isActive: true,
            isActivated: Boolean(explicitStrongPassword),
            activationToken: explicitStrongPassword ? null : hashedActivationToken,
            tokenExpiresAt: explicitStrongPassword ? null : activationExpiresAt,
            permissions: ['student.portal', 'academics.view', 'attendance.view', 'marks.view', 'complaints.submit'],
          },
        });
      } else {
        user = await tx.user.update({
          where: { id: user.id },
          data: {
            role: Role.STUDENT,
            detail: `Semester 1 · ${student.section}`,
            isActive: true,
            ...(!explicitStrongPassword && !user.isActivated
              ? {
                  activationToken: hashedActivationToken,
                  tokenExpiresAt: activationExpiresAt,
                }
              : {}),
          },
        });
      }

      // 4. Link Student to User
      if (student.userId !== user.id) {
        student = await tx.student.update({
          where: { id: student.id },
          data: { userId: user.id },
        });
      }

      // 5. Update Applicant to ENROLLED & record state transition history
      const envDoc = normalizeDocEnvelope(applicant.documents);
      const prevState = envDoc.workflowState || applicant.status;
      envDoc.workflowState = 'ENROLLED';
      envDoc.statusHistory.push({
        previousStatus: prevState,
        newStatus: 'ENROLLED',
        actor: approvedBy,
        timestamp: new Date().toISOString(),
        reason: 'Admission approved and student account provisioned',
      });
      const updatedApplicant = await tx.applicant.update({
        where: { id: applicant.id },
        data: {
          status: ApplicantStatus.ENROLLED,
          approvedBy,
          studentId: student.id,
          enrolledUserId: user.id,
          documents: envDoc as any,
        },
      });

      // 6. Record audit log
      await tx.auditLog.create({
        data: {
          user: approvedBy,
          role: 'ADMIN',
          targetStudent: student.name,
          subject: 'Admissions & Enrollment',
          reason: `Approved admission for applicant ${applicant.applicationNo} -> Created/Activated Student ID: ${student.studentId} (${student.department}) - Status: ${student.status}`,
          changedAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }),
        },
      });

      return { student, enrollment, user, updatedApplicant, passportPhotoUrl, admissionBatch };
    }, { maxWait: 15000, timeout: 30000 }).catch((error) => {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('Another admission action was processed concurrently. Refresh the application and retry.');
      }
      throw error;
    });

    // Dispatch single-use activation link through email provider abstraction (never logs token)
    const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
    const activationUrl = `${clientBase}/activate?token=${encodeURIComponent(rawActivationToken)}`;
    let emailDelivery: any = { delivered: false, provider: 'not_required', message: 'Account activated with provided password.' };
    if (!explicitStrongPassword) {
      emailDelivery = await this.emailService.sendActivationEmail({
        to: result.student.personalEmail || result.student.email,
        name: result.student.name,
        identifier: result.student.studentId,
        activationUrl,
        expiresAt: activationExpiresAt,
      });
    }

    return {
      success: true,
      message: `Applicant ${result.updatedApplicant.name} successfully admitted & enrolled!`,
      data: {
        applicationNo: result.updatedApplicant.applicationNo,
        studentId: result.student.studentId,
        rollNumber: result.student.rollNumber,
        name: result.student.name,
        email: result.student.email,
        personalEmail: result.student.personalEmail,
        department: result.student.department,
        semester: result.student.semester,
        section: result.student.section,
        academicYear: result.student.academicYear,
        academicStatus: result.student.status,
        admissionBatch: result.admissionBatch,
        loginId: result.student.studentId,
        accountActivated: Boolean(explicitStrongPassword),
        activationExpiresAt: explicitStrongPassword ? null : activationExpiresAt.toISOString(),
        emailDelivery,
        status: 'ENROLLED',
        photo: result.passportPhotoUrl,
        photoUrl: result.passportPhotoUrl,
      },
    };
  }

  async getAdmissionStats() {
    const total = await this.prisma.applicant.count();
    const applied = await this.prisma.applicant.count({ where: { status: ApplicantStatus.APPLIED } });
    const verified = await this.prisma.applicant.count({ where: { status: ApplicantStatus.VERIFIED } });
    const approved = await this.prisma.applicant.count({ where: { status: ApplicantStatus.APPROVED } });
    const enrolled = await this.prisma.applicant.count({ where: { status: ApplicantStatus.ENROLLED } });
    const rejected = await this.prisma.applicant.count({ where: { status: ApplicantStatus.REJECTED } });

    return {
      total,
      applied,
      verified,
      approved,
      enrolled,
      rejected,
      conversionRate: total > 0 ? `${Math.round((enrolled / total) * 100)}%` : '0%',
    };
  }

  async trackApplicant(applicationNo: string) {
    const cleanNo = applicationNo?.trim();
    if (!cleanNo) {
      throw new BadRequestException('Application number is required.');
    }
    const applicant = await this.prisma.applicant.findUnique({
      where: { applicationNo: cleanNo },
      include: {
        programme: true,
      },
    });
    if (!applicant) {
      throw new NotFoundException(`No application found with number "${cleanNo}".`);
    }

    let studentRecord: any = null;
    if (applicant.studentId) {
      studentRecord = await this.prisma.student.findUnique({
        where: { id: applicant.studentId },
        select: {
          id: true,
          studentId: true,
          rollNumber: true,
          email: true,
          department: true,
          semester: true,
          section: true,
        },
      });
    }

    return {
      applicant,
      student: studentRecord,
    };
  }

  async getPublicProgrammes() {
    return this.prisma.programme.findMany({
      where: { status: 'Active' },
      orderBy: { code: 'asc' },
    });
  }

  async getAdmissionFormOptions() {
    const [departments, programmes, semesters, sections, academicYears] = await Promise.all([
      this.prisma.department.findMany({ where: { status: 'Active' }, orderBy: { code: 'asc' } }),
      this.prisma.programme.findMany({ where: { status: 'Active' }, orderBy: { code: 'asc' } }),
      this.prisma.semester.findMany({ where: { status: 'Active' }, orderBy: { number: 'asc' } }),
      this.prisma.section.findMany({ orderBy: [{ department: 'asc' }, { semester: 'asc' }, { section: 'asc' }] }),
      this.prisma.academicYear.findMany({ orderBy: { year: 'desc' } }),
    ]);
    return { departments, programmes, semesters, sections, academicYears };
  }

  private assertValidTransition(current: AdmissionWorkflowState, next: AdmissionWorkflowState) {
    if (!ALLOWED_TRANSITIONS[current]?.includes(next)) {
      throw new BadRequestException(`Invalid admission status transition: ${current} -> ${next}.`);
    }
  }

  async saveDraftApplicant(data: any, actor: string) {
    const name = String(data?.name || 'Untitled Draft').trim();
    const email = String(data?.email || '').trim().toLowerCase();
    const phone = String(data?.phone || '').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('A valid email is required to save an admission draft.');
    }
    const academicYear = String(data?.academicYear || '2026-27').trim();
    const year = new Date().getFullYear();

    let programme: any = null;
    if (data?.programmeId) {
      programme = await this.prisma.programme.findUnique({ where: { id: data.programmeId } });
    }

    const envelope = normalizeDocEnvelope({
      list: Array.isArray(data?.documents) ? data.documents : [],
      personalDetails: data?.personalDetails || null,
      parentDetails: data?.parentDetails || null,
      academicDetails: data?.academicDetails || null,
      services: data?.services || null,
      workflowState: 'DRAFT',
      statusHistory: [{ previousStatus: null, newStatus: 'DRAFT', actor, timestamp: new Date().toISOString(), reason: 'Draft saved' }],
    });

    return this.prisma.$transaction(async (tx) => {
      const applicationNo = await this.generateNextApplicationNo(tx, year);
      return tx.applicant.create({
        data: {
          applicationNo,
          name,
          email,
          phone: phone || 'PENDING',
          gender: data?.gender || 'Not Specified',
          dob: data?.dob || null,
          category: data?.category || 'General',
          programmeId: programme?.id || null,
          programmeName: programme?.name || String(data?.programmeName || 'Pending Selection'),
          academicYear,
          tenthMarks: data?.tenthMarks !== undefined && data?.tenthMarks !== '' ? Number(data.tenthMarks) : null,
          twelfthMarks: data?.twelfthMarks !== undefined && data?.twelfthMarks !== '' ? Number(data.twelfthMarks) : null,
          entranceExam: data?.entranceExam || null,
          entranceRank: data?.entranceRank !== undefined && data?.entranceRank !== '' ? Number(data.entranceRank) : null,
          documents: envelope as any,
          status: ApplicantStatus.APPLIED,
        },
        include: { programme: true },
      });
    });
  }

  async transitionWorkflowState(
    id: string,
    targetState: AdmissionWorkflowState,
    actor: string,
    reason?: string,
  ) {
    const applicant = await this.getApplicantById(id);
    const envelope = normalizeDocEnvelope(applicant.documents);
    const currentState: AdmissionWorkflowState =
      applicant.status === ApplicantStatus.ENROLLED
        ? 'ENROLLED'
        : applicant.status === ApplicantStatus.REJECTED
        ? 'REJECTED'
        : applicant.status === ApplicantStatus.VERIFIED && envelope.workflowState !== 'CORRECTION_REQUIRED'
        ? 'VERIFIED'
        : envelope.workflowState;

    this.assertValidTransition(currentState, targetState);

    if ((targetState === 'CORRECTION_REQUIRED' || targetState === 'REJECTED') && !String(reason || '').trim()) {
      throw new BadRequestException(`A reason is required when moving to ${targetState}.`);
    }

    envelope.workflowState = targetState;
    envelope.statusHistory.push({
      previousStatus: currentState,
      newStatus: targetState,
      actor,
      timestamp: new Date().toISOString(),
      reason: reason ? String(reason).trim() : null,
    });

    const dbStatus: ApplicantStatus =
      targetState === 'VERIFIED'
        ? ApplicantStatus.VERIFIED
        : targetState === 'APPROVED'
        ? ApplicantStatus.APPROVED
        : targetState === 'REJECTED'
        ? ApplicantStatus.REJECTED
        : targetState === 'ENROLLED'
        ? ApplicantStatus.ENROLLED
        : ApplicantStatus.APPLIED;

    return this.prisma.applicant.update({
      where: { id },
      data: {
        status: dbStatus,
        ...(targetState === 'VERIFIED' ? { verifiedBy: actor } : {}),
        ...(targetState === 'REJECTED' ? { rejectionReason: String(reason).trim(), approvedBy: actor } : {}),
        documents: envelope as any,
      },
      include: { programme: true },
    });
  }

  async uploadApplicantDocument(
    applicantId: string,
    body: { docType: string; fileName: string; mimeType: string; dataUrl: string },
    actor: string,
  ) {
    const applicant = await this.getApplicantById(applicantId);
    const category = mapCategoryFromDocType(body.docType);
    const saved = this.storage.saveValidatedBase64({
      namespace: `admission_${applicant.id}`,
      category,
      originalName: body.fileName,
      mimeType: body.mimeType,
      dataUrlOrBase64: body.dataUrl,
    });

    const envelope = normalizeDocEnvelope(applicant.documents);
    const docId = `doc_${crypto.randomBytes(8).toString('hex')}`;
    const entry = {
      id: docId,
      docType: String(body.docType || 'other').trim(),
      fileName: saved.originalName,
      storageKey: saved.storageKey,
      mimeType: saved.mimeType,
      sizeBytes: saved.sizeBytes,
      sha256: saved.sha256,
      status: 'PENDING_VERIFICATION',
      rejectionReason: null,
      uploadedBy: actor,
      uploadedAt: new Date().toISOString(),
    };

    // Replace existing document of same docType if resubmitted
    const filtered = envelope.list.filter((d: any) => String(d?.docType || '').toLowerCase() !== entry.docType.toLowerCase());
    filtered.push(entry);
    envelope.list = filtered;

    await this.prisma.applicant.update({
      where: { id: applicantId },
      data: { documents: envelope as any },
    });

    return entry;
  }

  async getApplicantDocumentPreview(applicantId: string, docId: string) {
    const applicant = await this.getApplicantById(applicantId);
    const envelope = normalizeDocEnvelope(applicant.documents);
    const doc = envelope.list.find((d: any) => d?.id === docId);
    if (!doc || !doc.storageKey) {
      throw new NotFoundException('Requested admission document not found.');
    }
    const buffer = this.storage.readPrivateFile(doc.storageKey);
    return {
      fileName: doc.fileName || 'document',
      mimeType: doc.mimeType || 'application/octet-stream',
      buffer,
    };
  }

  async verifyApplicantDocument(
    applicantId: string,
    docId: string,
    decision: 'VERIFIED' | 'REJECTED',
    reason: string | undefined,
    actor: string,
  ) {
    if (decision === 'REJECTED' && !String(reason || '').trim()) {
      throw new BadRequestException('A rejection reason is required when rejecting a document.');
    }
    const applicant = await this.getApplicantById(applicantId);
    const envelope = normalizeDocEnvelope(applicant.documents);
    const idx = envelope.list.findIndex((d: any) => d?.id === docId);
    if (idx === -1) throw new NotFoundException('Admission document not found.');

    envelope.list[idx] = {
      ...envelope.list[idx],
      status: decision,
      rejectionReason: decision === 'REJECTED' ? String(reason).trim() : null,
      verifiedBy: actor,
      verifiedAt: new Date().toISOString(),
    };
    if (decision === 'REJECTED') {
      envelope.workflowState = 'CORRECTION_REQUIRED';
      envelope.statusHistory.push({
        previousStatus: applicant.status,
        newStatus: 'CORRECTION_REQUIRED',
        actor,
        timestamp: new Date().toISOString(),
        reason: `Document ${envelope.list[idx].docType} rejected: ${String(reason).trim()}`,
      });
    }

    await this.prisma.applicant.update({
      where: { id: applicantId },
      data: { documents: envelope as any },
    });
    return envelope.list[idx];
  }

  async resendActivationLink(applicantId: string, actor: string) {
    const applicant = await this.getApplicantById(applicantId);
    if (!applicant.enrolledUserId) {
      throw new BadRequestException('This applicant does not yet have a student user account.');
    }
    const user = await this.prisma.user.findUnique({ where: { id: applicant.enrolledUserId } });
    if (!user) throw new NotFoundException('Linked student user account not found.');
    if (user.isActivated) {
      throw new BadRequestException('Student account is already activated.');
    }
    if (!user.isActive) {
      throw new BadRequestException('Student account is deactivated. Reactivate before resending activation.');
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + getActivationTtlHours() * 60 * 60 * 1000);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { activationToken: tokenHash, tokenExpiresAt: expiresAt },
    });

    const clientBase = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
    const activationUrl = `${clientBase}/activate?token=${encodeURIComponent(rawToken)}`;
    const delivery = await this.emailService.sendActivationEmail({
      to: applicant.email || user.email,
      name: user.name,
      identifier: user.identifier,
      activationUrl,
      expiresAt,
    });

    await this.prisma.auditLog.create({
      data: {
        user: actor,
        role: 'ADMISSIONS',
        action: 'Resend Student Activation Link',
        target: user.identifier,
        changedAt: new Date().toISOString(),
        reason: `Activation link regenerated (expires ${expiresAt.toISOString()})`,
      },
    });

    return { success: true, identifier: user.identifier, expiresAt: expiresAt.toISOString(), emailDelivery: delivery };
  }

  async exportApplicantsCsv(query?: { status?: string; programmeId?: string; academicYear?: string }): Promise<string> {
    const rows = await this.getApplicants(query);
    const header = ['Application No', 'Name', 'Email', 'Phone', 'Programme', 'Academic Year', 'Status', 'Verified By', 'Approved By', 'Created At'];
    const lines = [header.map(csvCell).join(',')];
    for (const r of rows) {
      lines.push([r.applicationNo, r.name, r.email, r.phone, r.programmeName, r.academicYear, r.status, r.verifiedBy || '', r.approvedBy || '', r.createdAt.toISOString()].map(csvCell).join(','));
    }
    return lines.join('\n');
  }

  async updateApplicant(id: string, data: any, updatedBy?: string) {
    const existing = await this.prisma.applicant.findUnique({
      where: { id },
      include: { programme: true },
    });
    if (!existing) {
      throw new NotFoundException(`Applicant with ID "${id}" not found.`);
    }

    const applicantUpdates: any = {};
    if (data.name !== undefined) applicantUpdates.name = String(data.name).trim();
    if (data.email !== undefined) applicantUpdates.email = String(data.email).trim();
    if (data.phone !== undefined) applicantUpdates.phone = String(data.phone).trim();
    if (data.gender !== undefined) applicantUpdates.gender = data.gender;
    if (data.dob !== undefined) applicantUpdates.dob = data.dob;
    if (data.category !== undefined) applicantUpdates.category = data.category;
    if (data.tenthMarks !== undefined) applicantUpdates.tenthMarks = data.tenthMarks === '' ? null : Number(data.tenthMarks);
    if (data.twelfthMarks !== undefined) applicantUpdates.twelfthMarks = data.twelfthMarks === '' ? null : Number(data.twelfthMarks);
    if (data.entranceExam !== undefined) applicantUpdates.entranceExam = data.entranceExam ? String(data.entranceExam).trim() : null;
    if (data.entranceRank !== undefined) applicantUpdates.entranceRank = data.entranceRank === '' ? null : Number(data.entranceRank);
    if (data.documents !== undefined) {
      // Preserve existing workflowState & statusHistory so document edits can NEVER overwrite audit trail
      const existingEnv = normalizeDocEnvelope(existing.documents);
      const incoming = data.documents;
      if (Array.isArray(incoming)) {
        existingEnv.list = incoming;
      } else if (incoming && typeof incoming === 'object') {
        if (Array.isArray(incoming.list)) existingEnv.list = incoming.list;
        if (incoming.personalDetails !== undefined) existingEnv.personalDetails = incoming.personalDetails;
        if (incoming.parentDetails !== undefined) existingEnv.parentDetails = incoming.parentDetails;
        if (incoming.academicDetails !== undefined) existingEnv.academicDetails = incoming.academicDetails;
        if (incoming.services !== undefined) existingEnv.services = incoming.services;
      }
      applicantUpdates.documents = existingEnv as any;
    }

    const updatedApplicant = await this.prisma.applicant.update({
      where: { id },
      data: applicantUpdates,
      include: { programme: true },
    });

    // If the applicant is already enrolled, synchronize changes to Student & User records
    if (existing.studentId || existing.enrolledUserId || existing.status === ApplicantStatus.ENROLLED) {
      try {
        const student = await this.prisma.student.findFirst({
          where: {
            OR: [
              ...(existing.studentId ? [{ id: existing.studentId }] : []),
              { email: existing.email },
              { personalEmail: existing.email },
            ],
          },
        });

        if (student) {
          const studentUpdates: any = {};
          if (data.name) studentUpdates.name = String(data.name).trim();
          if (data.phone) studentUpdates.phone = String(data.phone).trim();
          if (data.dob) studentUpdates.dob = data.dob;
          if (data.gender) studentUpdates.gender = data.gender;
          if (data.category) studentUpdates.category = data.category;
          if (data.bloodGroup) studentUpdates.bloodGroup = data.bloodGroup;
          if (data.section) studentUpdates.section = data.section;
          if (data.rollNumber) studentUpdates.rollNumber = data.rollNumber;

          if (Object.keys(studentUpdates).length > 0) {
            await this.prisma.student.update({
              where: { id: student.id },
              data: studentUpdates,
            });
          }

          if (student.userId) {
            const userUpdates: any = {};
            if (data.name) userUpdates.name = String(data.name).trim();
            if (data.phone) userUpdates.phone = String(data.phone).trim();
            if (Object.keys(userUpdates).length > 0) {
              await this.prisma.user.update({
                where: { id: student.userId },
                data: userUpdates,
              });
            }
          }
        }
      } catch (syncError: any) {
        console.warn(`Could not sync applicant updates to enrolled student/user: ${syncError.message}`);
      }
    }

    return updatedApplicant;
  }
}
