import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  DEFAULT_ATTENDANCE_POLICY,
  calculateAggregateFromRecords,
  calculateAttendanceMetrics,
  creditForStatus,
} from './attendance-calculator';

const VALID_STATUSES = new Set(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED', 'ON_DUTY']);

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  private csvCell(value: unknown): string {
    const raw = String(value ?? '');
    const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  private async getActivePolicy() {
    const row = await this.prisma.attendancePolicy.findFirst({ where: { isDefault: true } });
    if (!row) return DEFAULT_ATTENDANCE_POLICY;
    return {
      targetRatio: row.targetRatio,
      lateCredit: row.lateCredit,
      excusedCredit: row.excusedCredit,
      onDutyCredit: row.onDutyCredit,
      theoryWeight: row.theoryWeight,
      labWeight: row.labWeight,
    };
  }

  async createOrOpenDraftSession(
    body: {
      courseOfferingId: string;
      section: string;
      attendanceDate: string;
      periodNumber: number;
      startTime?: string;
      endTime?: string;
      sessionType?: string;
    },
    actor: any,
  ) {
    const offering = await this.prisma.courseOffering.findUnique({ where: { id: body.courseOfferingId } });
    if (!offering) throw new NotFoundException(`Course offering '${body.courseOfferingId}' not found.`);

    const facultyId = actor.faculty?.employeeId || actor.identifier || actor.id;
    const section = String(body.section || 'Section A').trim();
    const date = String(body.attendanceDate || new Date().toISOString().slice(0, 10)).trim();
    const period = Number(body.periodNumber) || 1;

    const existing = await this.prisma.attendanceSession.findUnique({
      where: {
        courseOfferingId_section_attendanceDate_periodNumber: {
          courseOfferingId: offering.id,
          section,
          attendanceDate: date,
          periodNumber: period,
        },
      },
      include: { records: true },
    });

    if (existing) {
      if (existing.status === 'SUBMITTED' || existing.status === 'LOCKED') {
        throw new ConflictException(`Attendance for ${offering.subjectCode} (${section}) on ${date} Period ${period} is already ${existing.status}.`);
      }
      return existing;
    }

    return this.prisma.attendanceSession.create({
      data: {
        courseOfferingId: offering.id,
        facultyId,
        department: offering.department,
        academicYear: offering.academicYear,
        semester: offering.semester,
        section,
        subjectCode: offering.subjectCode,
        subjectName: offering.subjectName,
        attendanceDate: date,
        periodNumber: period,
        startTime: body.startTime || null,
        endTime: body.endTime || null,
        sessionType: body.sessionType || 'Theory',
        method: 'MANUAL',
        status: 'DRAFT',
        version: 1,
        createdBy: actor.name || actor.identifier || actor.id,
      },
      include: { records: true },
    });
  }

  async getSessions(filter: { facultyId?: string; department?: string; semester?: string; section?: string; status?: string }) {
    return this.prisma.attendanceSession.findMany({
      where: {
        ...(filter.facultyId ? { facultyId: filter.facultyId } : {}),
        ...(filter.department ? { department: { contains: filter.department.trim(), mode: 'insensitive' } } : {}),
        ...(filter.semester ? { semester: filter.semester } : {}),
        ...(filter.section ? { section: filter.section } : {}),
        ...(filter.status ? { status: filter.status } : {}),
      },
      include: { _count: { select: { records: true } } },
      orderBy: [{ attendanceDate: 'desc' }, { periodNumber: 'desc' }],
    });
  }

  async getSessionById(id: string) {
    const session = await this.prisma.attendanceSession.findUnique({
      where: { id },
      include: { records: true, corrections: true },
    });
    if (!session) throw new NotFoundException(`Attendance session '${id}' not found.`);
    return session;
  }

  async saveDraft(
    sessionId: string,
    entries: Array<{ studentId: string; status?: string | null; remarks?: string }>,
    expectedVersion: number | undefined,
    actor: any,
  ) {
    const session = await this.prisma.attendanceSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException(`Attendance session '${sessionId}' not found.`);
    if (session.status !== 'DRAFT' && session.status !== 'OPEN') {
      throw new ConflictException(`Cannot edit session in status ${session.status}.`);
    }
    if (expectedVersion !== undefined && session.version !== expectedVersion) {
      throw new ConflictException('Session was updated by another request. Refresh before saving.');
    }

    const markedBy = actor.name || actor.identifier || actor.id;
    const validEntries = (entries || []).filter((e) => e && e.studentId);
    const unmarkedIds = validEntries.filter((e) => !e.status).map((e) => e.studentId);
    const markedEntries = validEntries.filter((e) => !!e.status);
    for (const entry of markedEntries) {
      const st = String(entry.status).toUpperCase();
      if (!VALID_STATUSES.has(st)) throw new BadRequestException(`Invalid attendance status '${entry.status}'.`);
    }

    return this.prisma.$transaction(
      async (tx) => {
        if (unmarkedIds.length > 0) {
          // Explicit unmarked state during draft — remove prior mark rather than converting to ABSENT
          await tx.studentAttendance.deleteMany({
            where: { sessionId, studentId: { in: unmarkedIds } },
          });
        }
        await Promise.all(
          markedEntries.map((entry) => {
            const st = String(entry.status).toUpperCase();
            return tx.studentAttendance.upsert({
              where: { sessionId_studentId: { sessionId, studentId: entry.studentId } },
              update: { status: st, remarks: entry.remarks || null, markedBy, markingMethod: 'MANUAL' },
              create: { sessionId, studentId: entry.studentId, status: st, remarks: entry.remarks || null, markedBy, markingMethod: 'MANUAL' },
            });
          }),
        );
        return tx.attendanceSession.update({
          where: { id: sessionId },
          data: { version: { increment: 1 } },
          include: { records: true },
        });
      },
      { maxWait: 10000, timeout: 30000 },
    );
  }

  async submitSession(
    sessionId: string,
    requiredStudentIds: string[] | undefined,
    actor: any,
  ) {
    const session = await this.prisma.attendanceSession.findUnique({
      where: { id: sessionId },
      include: { records: true },
    });
    if (!session) throw new NotFoundException(`Attendance session '${sessionId}' not found.`);
    if (session.status === 'SUBMITTED' || session.status === 'LOCKED') {
      throw new ConflictException(`Session is already ${session.status}. Duplicate submission blocked.`);
    }
    if (session.status === 'CANCELLED') {
      throw new ConflictException('Cannot submit a cancelled session.');
    }
    if (session.records.length === 0) {
      throw new BadRequestException('Cannot submit an empty attendance session.');
    }

    if (Array.isArray(requiredStudentIds) && requiredStudentIds.length > 0) {
      const markedSet = new Set(session.records.map((r) => r.studentId));
      const unmarked = requiredStudentIds.filter((sid) => !markedSet.has(sid));
      if (unmarked.length > 0) {
        throw new BadRequestException(`${unmarked.length} enrolled student(s) remain unmarked. Complete all entries before submitting.`);
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const res = await tx.attendanceSession.update({
        where: { id: sessionId },
        data: {
          status: 'SUBMITTED',
          submittedBy: actor.name || actor.identifier || actor.id,
          submittedAt: new Date(),
          version: { increment: 1 },
        },
        include: { records: true },
      });
      await tx.auditLog.create({
        data: {
          user: actor.name || actor.identifier || actor.id,
          role: String(actor.role || 'FACULTY'),
          action: 'ATTENDANCE:SESSION_SUBMITTED',
          target: sessionId,
          newValue: JSON.stringify({ subjectCode: res.subjectCode, section: res.section, date: res.attendanceDate, period: res.periodNumber, count: res.records.length }),
          status: 'SUCCESS',
          changedAt: new Date().toISOString(),
          reason: `Submitted manual attendance for ${res.subjectCode} (${res.section}) on ${res.attendanceDate} P${res.periodNumber}`,
        },
      });
      return res;
    }, { maxWait: 10000, timeout: 30000 });

    return updated;
  }

  async cancelSession(sessionId: string, reason: string, actor: any) {
    const session = await this.prisma.attendanceSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new NotFoundException(`Attendance session '${sessionId}' not found.`);
    return this.prisma.attendanceSession.update({
      where: { id: sessionId },
      data: { status: 'CANCELLED', version: { increment: 1 } },
    });
  }

  private async resolveStudentKeys(studentIdOrCode: string): Promise<string[]> {
    const keys = new Set<string>([studentIdOrCode]);
    const stu = await this.prisma.student.findFirst({
      where: {
        OR: [
          { id: studentIdOrCode },
          { studentId: studentIdOrCode },
          { rollNumber: studentIdOrCode },
        ],
      },
      select: { id: true, studentId: true, rollNumber: true },
    });
    if (stu) {
      keys.add(stu.id);
      if (stu.studentId) keys.add(stu.studentId);
      if (stu.rollNumber) keys.add(stu.rollNumber);
    }
    return Array.from(keys);
  }

  async getStudentSummary(studentId: string) {
    const policy = await this.getActivePolicy();
    const keys = await this.resolveStudentKeys(studentId);
    // STRICT: Only SUBMITTED or LOCKED sessions are visible to students (never DRAFT or CANCELLED!)
    const records = await this.prisma.studentAttendance.findMany({
      where: {
        studentId: { in: keys },
        session: { status: { in: ['SUBMITTED', 'LOCKED'] } },
      },
      include: { session: true },
      orderBy: [{ session: { attendanceDate: 'desc' } }, { session: { periodNumber: 'desc' } }],
    });

    const overall = calculateAggregateFromRecords(
      records.map((r) => ({ status: r.status, sessionType: r.session.sessionType })),
      policy,
    );

    const bySubjectMap = new Map<string, { subjectCode: string; subjectName: string; records: Array<{ status: string; sessionType?: string }> }>();
    for (const r of records) {
      const k = r.session.subjectCode;
      if (!bySubjectMap.has(k)) {
        bySubjectMap.set(k, { subjectCode: r.session.subjectCode, subjectName: r.session.subjectName, records: [] });
      }
      bySubjectMap.get(k)!.records.push({ status: r.status, sessionType: r.session.sessionType });
    }

    const subjects = Array.from(bySubjectMap.values()).map((g) => ({
      subjectCode: g.subjectCode,
      subjectName: g.subjectName,
      ...calculateAggregateFromRecords(g.records, policy),
    }));

    return {
      studentId,
      hasAttendance: records.length > 0,
      overall,
      subjects,
      history: records.map((r) => ({
        id: r.id,
        sessionId: r.sessionId,
        date: r.session.attendanceDate,
        period: r.session.periodNumber,
        subjectCode: r.session.subjectCode,
        subjectName: r.session.subjectName,
        section: r.session.section,
        sessionType: r.session.sessionType,
        status: r.status,
        remarks: r.remarks,
      })),
    };
  }

  async getDepartmentSummary(department: string) {
    const policy = await this.getActivePolicy();
    const sessions = await this.prisma.attendanceSession.findMany({
      where: {
        department: { contains: department.trim(), mode: 'insensitive' },
        status: { in: ['SUBMITTED', 'LOCKED'] },
      },
      include: { records: true },
    });
    const flat = sessions.flatMap((s) => s.records.map((r) => ({ status: r.status, sessionType: s.sessionType })));
    return {
      department,
      submittedSessions: sessions.length,
      overall: calculateAggregateFromRecords(flat, policy),
    };
  }

  async getInstitutionSummary() {
    const policy = await this.getActivePolicy();
    const sessions = await this.prisma.attendanceSession.findMany({
      where: { status: { in: ['SUBMITTED', 'LOCKED'] } },
      include: { records: true },
    });
    const flat = sessions.flatMap((s) => s.records.map((r) => ({ status: r.status, sessionType: s.sessionType })));
    const byDept = new Map<string, Array<{ status: string; sessionType?: string }>>();
    for (const s of sessions) {
      if (!byDept.has(s.department)) byDept.set(s.department, []);
      for (const r of s.records) {
        byDept.get(s.department)!.push({ status: r.status, sessionType: s.sessionType });
      }
    }
    return {
      submittedSessions: sessions.length,
      overall: calculateAggregateFromRecords(flat, policy),
      departments: Array.from(byDept.entries()).map(([department, recs]) => ({
        department,
        ...calculateAggregateFromRecords(recs, policy),
      })),
    };
  }

  async createCorrectionRequest(
    body: { sessionId: string; studentId: string; requestedStatus: string; reason: string },
    actor: any,
  ) {
    const keys = await this.resolveStudentKeys(body.studentId);
    const rec = await this.prisma.studentAttendance.findFirst({
      where: { sessionId: body.sessionId, studentId: { in: keys } },
    });
    if (!rec) throw new NotFoundException('Attendance record not found for correction.');
    const reqStatus = String(body.requestedStatus || '').toUpperCase();
    if (!VALID_STATUSES.has(reqStatus)) throw new BadRequestException(`Invalid requestedStatus '${body.requestedStatus}'.`);
    return this.prisma.attendanceCorrectionRequest.create({
      data: {
        sessionId: body.sessionId,
        studentId: rec.studentId,
        originalStatus: rec.status,
        requestedStatus: reqStatus,
        reason: String(body.reason || '').trim() || 'Requested correction',
        status: 'PENDING',
        requestedBy: actor.name || actor.identifier || actor.id,
      },
    });
  }

  async getCorrectionRequests(filter: { studentId?: string; status?: string }) {
    return this.prisma.attendanceCorrectionRequest.findMany({
      where: {
        ...(filter.studentId ? { studentId: filter.studentId } : {}),
        ...(filter.status ? { status: filter.status } : {}),
      },
      include: { session: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async decideCorrection(
    id: string,
    decision: 'APPROVED' | 'REJECTED',
    decisionNotes: string,
    actor: any,
  ) {
    const req = await this.prisma.attendanceCorrectionRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException(`Correction request '${id}' not found.`);
    if (req.status !== 'PENDING') throw new BadRequestException(`Correction request is already ${req.status}.`);

    return this.prisma.$transaction(async (tx) => {
      const updatedReq = await tx.attendanceCorrectionRequest.update({
        where: { id },
        data: {
          status: decision,
          reviewedBy: actor.name || actor.identifier || actor.id,
          decisionNotes: decisionNotes || null,
          decidedAt: new Date(),
        },
      });
      if (decision === 'APPROVED') {
        await tx.studentAttendance.update({
          where: { sessionId_studentId: { sessionId: req.sessionId, studentId: req.studentId } },
          data: { status: req.requestedStatus, markedBy: actor.name || actor.identifier || actor.id },
        });
      }
      await tx.auditLog.create({
        data: {
          user: actor.name || actor.identifier || actor.id,
          role: String(actor.role || 'HOD'),
          action: `ATTENDANCE:CORRECTION_${decision}`,
          target: id,
          oldValue: JSON.stringify({ status: req.originalStatus }),
          newValue: JSON.stringify({ status: decision === 'APPROVED' ? req.requestedStatus : req.originalStatus }),
          status: 'SUCCESS',
          changedAt: new Date().toISOString(),
          reason: `Correction ${decision} for student ${req.studentId}: ${decisionNotes || req.reason}`,
        },
      });
      return updatedReq;
    });
  }

  async exportAttendanceCsv(department?: string): Promise<string> {
    const deptLc = String(department || '').trim().toLowerCase();
    const deptFilter = deptLc.includes('computer science') ? 'CSE' : deptLc.includes('electronics') ? 'ECE' : department;
    const sessions = await this.prisma.attendanceSession.findMany({
      where: {
        status: { in: ['SUBMITTED', 'LOCKED'] },
        ...(deptFilter ? { department: { contains: deptFilter.trim(), mode: 'insensitive' } } : {}),
      },
      include: { records: true },
      orderBy: [{ attendanceDate: 'desc' }, { periodNumber: 'asc' }],
    });
    const header = ['Date', 'Period', 'Subject Code', 'Section', 'Department', 'Student ID', 'Status', 'Remarks'];
    const lines: string[] = [];
    for (const s of sessions) {
      for (const r of s.records) {
        lines.push([
          this.csvCell(s.attendanceDate),
          this.csvCell(s.periodNumber),
          this.csvCell(s.subjectCode),
          this.csvCell(s.section),
          this.csvCell(s.department),
          this.csvCell(r.studentId),
          this.csvCell(r.status),
          this.csvCell(r.remarks || ''),
        ].join(','));
      }
    }
    return [header.join(','), ...lines].join('\n');
  }
}

