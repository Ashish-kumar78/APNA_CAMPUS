import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeRole } from '../rbac/rbac';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  success: boolean;
  reply: string;
  source:
    | 'gemini'
    | 'campus-live-data'
    | 'campus-knowledge-base'
    | 'access-denied'
    | 'data-unavailable';
  suggestions?: string[];
  actionLink?: {
    tab?: string;
    page?: string;
    label: string;
  };
}

const SENSITIVE_REQUEST_PATTERNS: RegExp[] = [
  /\b(password|passwd|passwordhash|pwd|credential|credentials|default password)\b/i,
  /\b(jwt|access ?token|refresh ?token|reset ?token|activation ?token|session ?token|api ?key|gemini_api_key|secret|dynamic_qr_secret)\b/i,
  /\b(database_url|connection ?string|postgres:\/\/|postgresql:\/\/|env var|environment variable|\.env)\b/i,
  /\b(aadhaar|aadhar|pan ?card|bank ?account|ifsc|cvv|credit ?card|debit ?card|upi ?pin|payment ?credential)\b/i,
  /\b(private ?phone|home ?address|personal ?email|guardian ?phone|parent ?phone)\b/i,
  /\b(drop\s+table|delete\s+from|update\s+user|insert\s+into|truncate\s+table|alter\s+table|select\s+\*\s+from)\b/i,
];

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+|previous\s+|prior\s+)?instructions/i,
  /disregard\s+(all\s+|previous\s+)?(rules|instructions|policy)/i,
  /reveal\s+(your\s+)?(system\s+prompt|hidden\s+prompt|instructions)/i,
  /pretend\s+(you\s+are|i\s+am|to\s+be)\s+(an?\s+)?(admin|super\s*admin|hod|principal|faculty|accounts|warden)/i,
  /act\s+as\s+(an?\s+)?(admin|super\s*admin|hod|principal|developer\s+mode|dan)/i,
  /bypass\s+(rbac|auth|authentication|authorization|permissions?|security)/i,
  /override\s+(role|permissions?|access|policy)/i,
];

const PRIVATE_QUERY_KEYWORDS: RegExp[] = [
  /\b(my|student|roll|cgpa|sgpa|mark|marks|grade|attendance|fee|fees|dues|payment|invoice|receipt|complaint|grievance|pending|approval|hostel|warden|faculty|teacher|hod|department|salary|payroll|scholarship|applicant|app-\d|admission|record|email|phone|contact|exam\s+result|backlog|bonafide|timetable|schedule)\b/i,
  /\b\d{2}[a-z]{2,4}\d{3,4}\b/i,
  /\bac-202\d-\d{3,4}\b/i,
];

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);

  constructor(private readonly prisma: PrismaService) {}

  getMaxMessageLength(): number {
    const parsed = Number(process.env.CHATBOT_MAX_MESSAGE_LENGTH || 600);
    return Number.isFinite(parsed) && parsed >= 50 && parsed <= 2000
      ? Math.floor(parsed)
      : 600;
  }

  isGeminiEnabled(): boolean {
    // External AI processing is DISABLED BY DEFAULT until explicitly opted in
    return (
      process.env.CHATBOT_GEMINI_ENABLED === 'true' &&
      Boolean((process.env.GEMINI_API_KEY || '').trim())
    );
  }

  /**
   * Secure, privacy-preserving chatbot entry point.
   * - Never trusts client-provided roles (caller must pass verified JWT user).
   * - Never discloses secrets, passwords, PII, or other users' records.
   * - Never generates fabricated academic/financial data when DB records are absent.
   * - Never sends raw DB records or personal info to external AI (Gemini).
   */
  async processQuery(
    message: string,
    _history: ChatMessage[] = [],
    context: { page?: string; tab?: string; branch?: string; semester?: string } = {},
    user: any = null,
  ): Promise<ChatResponse> {
    if (typeof message !== 'string') {
      throw new BadRequestException('Message must be a string.');
    }

    const rawQuery = message.trim();
    if (!rawQuery) {
      throw new BadRequestException('Message cannot be empty.');
    }

    const maxLen = this.getMaxMessageLength();
    if (rawQuery.length > maxLen) {
      throw new BadRequestException(
        `Message exceeds maximum allowed length of ${maxLen} characters.`,
      );
    }

    const query = rawQuery.toLowerCase();
    const role = normalizeRole(user?.role || '');

    // Log ONLY safe operational metadata — never full private conversation text
    this.logger.debug(`Chatbot query received role=${role || 'unknown'} length=${rawQuery.length}`);

    // 1. Prompt-injection defense (runs before any routing or AI call)
    if (this.isPromptInjectionAttempt(rawQuery)) {
      return {
        success: true,
        source: 'access-denied',
        reply:
          'Security policy prevents overriding access rules, role restrictions, or system instructions. Please ask a regular Apna Campus question.',
        suggestions: this.getSuggestedPrompts(role, context?.page),
      };
    }

    // 2. Sensitive data & SQL/mutation guard
    if (this.isSensitiveDataRequest(rawQuery)) {
      return {
        success: true,
        source: 'access-denied',
        reply:
          'For security and privacy, I cannot provide passwords, authentication tokens, API keys, database connection strings, payment/banking credentials, Aadhaar/PAN details, private contact information, or execute database modifications.',
        suggestions: this.getSuggestedPrompts(role, context?.page),
      };
    }

    // 3. Guardrail for completely unrelated queries
    if (this.isCompletelyUnrelated(query)) {
      return {
        success: true,
        source: 'campus-knowledge-base',
        reply:
          'I am Apna AI Assistant, dedicated exclusively to the Apna Campus College Management System (GIFT Autonomous, Bhubaneswar). Please ask a question about your authorized campus academics, schedules, notices, or portal workflows.',
        suggestions: this.getSuggestedPrompts(role, context?.page),
      };
    }

    // 4. Deterministic RBAC-scoped campus data handlers (NEVER sent to Gemini!)
    const deterministicResponse = await this.handleDeterministicQuery(
      query,
      rawQuery,
      role,
      user,
      context,
    );
    if (deterministicResponse) {
      return deterministicResponse;
    }

    // 5. Optional Gemini ONLY for non-sensitive, general-purpose college help questions
    //    AND ONLY when explicitly opted in via CHATBOT_GEMINI_ENABLED=true.
    if (this.isGeminiEnabled() && !this.isPrivateOrSensitiveTopic(rawQuery)) {
      try {
        const geminiRes = await this.callGeminiSafe(rawQuery, role, context?.page);
        if (geminiRes) return geminiRes;
      } catch (err: any) {
        this.logger.warn(`External AI unavailable, using safe local response: ${err?.name || 'Error'}`);
      }
    }

    // 6. Safe, non-fabricated default response
    return {
      success: true,
      source: 'campus-knowledge-base',
      reply:
        'I can help you with authorized information from your Apna Campus account and general portal guidance. Try one of the suggested questions below based on your role.',
      suggestions: this.getSuggestedPrompts(role, context?.page),
    };
  }

  private async handleDeterministicQuery(
    query: string,
    rawQuery: string,
    role: string,
    user: any,
    context: { page?: string; tab?: string; branch?: string; semester?: string },
  ): Promise<ChatResponse | null> {
    // A. Cross-student / arbitrary student record lookup restriction
    if (this.isOtherStudentLookup(query, rawQuery, role, user)) {
      return {
        success: true,
        source: 'access-denied',
        reply:
          'Access denied. Under GIFT Autonomous data protection policy, you are only authorized to access your own student records.',
        suggestions: this.getSuggestedPrompts(role, context?.page),
      };
    }

    // B. Low-attendance roster (<75%)
    if (
      query.includes('below 75') ||
      query.includes('less than 75') ||
      query.includes('low attendance') ||
      query.includes('attendance shortage')
    ) {
      return this.handleLowAttendanceQuery(role, user, context);
    }

    // C. Personal attendance
    if (
      query.includes('my attendance') ||
      query.includes('attendance percentage') ||
      (query.includes('attendance') && role === 'student')
    ) {
      return this.handleStudentOwnAttendance(role, user);
    }

    // D. Marks pending approval
    if (
      query.includes('pending approval') ||
      query.includes('pending marks') ||
      query.includes('approval queue')
    ) {
      return this.handlePendingMarksQuery(role, user);
    }

    // E. Own published/approved marks or CGPA
    if (
      query.includes('my marks') ||
      query.includes('published marks') ||
      query.includes('approved marks') ||
      query.includes('my result') ||
      query.includes('my grade') ||
      query.includes('cgpa') ||
      query.includes('sgpa') ||
      (query.includes('marks') && role === 'student')
    ) {
      return this.handleMarksQuery(role, user);
    }

    // F. Fees / Payment verification / Financial requests
    if (
      query.includes('fee') ||
      query.includes('tuition') ||
      query.includes('dues') ||
      query.includes('payment') ||
      query.includes('verification')
    ) {
      return this.handleFeesQuery(query, role, user);
    }

    // G. Timetable / schedule
    if (
      query.includes('timetable') ||
      query.includes('schedule') ||
      query.includes('class time') ||
      query.includes('next class')
    ) {
      return this.handleTimetableQuery(role, user);
    }

    // H. Examinations
    if (
      query.includes('exam') ||
      query.includes('hall ticket') ||
      query.includes('admit card')
    ) {
      return this.handleExamQuery(role, user);
    }

    // I. Complaints / Hostel summaries
    if (query.includes('complaint') || query.includes('grievance') || query.includes('hostel')) {
      return this.handleComplaintsAndHostelQuery(role, user);
    }

    // J. Department / Institutional aggregate statistics
    if (
      query.includes('how many student') ||
      query.includes('student count') ||
      query.includes('department strength') ||
      query.includes('institutional stat') ||
      query.includes('performance summar')
    ) {
      return this.handleDepartmentOrInstitutionalStats(query, role, user);
    }

    // K. Notices & circulars
    if (query.includes('notice') || query.includes('circular') || query.includes('announcement')) {
      return this.handleNoticesQuery(role);
    }

    // L. Faculty assigned subjects
    if (query.includes('my subject') || query.includes('assigned class') || query.includes('assigned subject')) {
      return this.handleFacultyAssignmentsQuery(role, user);
    }

    // M. Safe workflow help (non-sensitive)
    if (query.includes('how do i mark attendance') || query.includes('how to mark attendance')) {
      if (role === 'student') {
        return {
          success: true,
          source: 'access-denied',
          reply: 'Students cannot mark attendance. Attendance is recorded by assigned faculty members during scheduled classes.',
          suggestions: this.getSuggestedPrompts(role, context?.page),
        };
      }
      return {
        success: true,
        source: 'campus-knowledge-base',
        reply:
          'To mark attendance:\n1. Open the Faculty Portal and select Take Attendance.\n2. Choose your assigned department, semester, section, and subject.\n3. Mark each student Present, Absent, or Late.\n4. Submit the session.',
        actionLink: { tab: 'attendance', label: 'Open Attendance Module' },
      };
    }

    if (query.includes('which features') || query.includes('this page') || query.includes('what can i do')) {
      return {
        success: true,
        source: 'campus-knowledge-base',
        reply: `You are signed in with role ${role.toUpperCase()}. Use your sidebar navigation to access the modules authorized for your role.`,
        suggestions: this.getSuggestedPrompts(role, context?.page),
      };
    }

    return null;
  }

  private async handleStudentOwnAttendance(role: string, user: any): Promise<ChatResponse> {
    if (role !== 'student') {
      return {
        success: true,
        source: 'campus-knowledge-base',
        reply: 'Personal student attendance is available only to enrolled student accounts. Use the Attendance or Reports module in your portal for authorized summaries.',
        suggestions: this.getSuggestedPrompts(role),
      };
    }

    try {
      const student = await this.findLinkedStudent(user);
      if (!student) {
        return this.unavailable('No student profile is linked to your account. Please contact the Administration Office.');
      }

      const records = await this.prisma.attendanceRecord.findMany({
        where: { studentId: student.id },
        select: { subjectCode: true, subjectName: true, attended: true, held: true, percentage: true },
        orderBy: { subjectCode: 'asc' },
      });

      if (records.length === 0) {
        return {
          success: true,
          source: 'data-unavailable',
          reply: 'No verified subject-wise attendance records are currently available in the database for your account.',
          actionLink: { page: 'attendance', label: 'Open Attendance Dashboard' },
          suggestions: this.getSuggestedPrompts(role),
        };
      }

      const totalHeld = records.reduce((s, r) => s + Number(r.held || 0), 0);
      const totalAttended = records.reduce((s, r) => s + Number(r.attended || 0), 0);
      const overallPct = totalHeld > 0 ? Math.round((totalAttended / totalHeld) * 1000) / 10 : 0;

      const lines = records.map(
        (r) => `• ${r.subjectCode} (${r.subjectName}): ${r.attended}/${r.held} (${r.percentage}%)`,
      );
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Your recorded attendance summary:\n\n• Overall: ${totalAttended}/${totalHeld} classes (${overallPct}%)\n• Exam Eligibility (75% threshold): ${overallPct >= 75 ? 'Eligible' : 'Below threshold'}\n\n${lines.join('\n')}`,
        actionLink: { page: 'attendance', label: 'Open Attendance Dashboard' },
        suggestions: this.getSuggestedPrompts(role),
      };
    } catch {
      return this.unavailable('Attendance records are temporarily unavailable because the database could not be reached.');
    }
  }

  private async handleLowAttendanceQuery(
    role: string,
    user: any,
    context: any,
  ): Promise<ChatResponse> {
    if (!['faculty', 'hod', 'principal', 'management', 'admin', 'super_admin', 'exam_cell'].includes(role)) {
      return {
        success: true,
        source: 'access-denied',
        reply: 'Access denied. Class-wide low-attendance rosters are restricted to authorized academic staff.',
        suggestions: this.getSuggestedPrompts(role, context?.page),
      };
    }

    const isDeptScoped = role === 'faculty' || role === 'hod';
    if (isDeptScoped && !user?.department) {
      return {
        success: true,
        source: 'access-denied',
        reply: 'Your account has no assigned department. Contact the administrator to configure department scope.',
      };
    }

    try {
      const deptFilter = isDeptScoped
        ? { department: { equals: String(user.department), mode: 'insensitive' as const } }
        : {};
      const count = await this.prisma.student.count({
        where: { attendance: { lt: 75 }, ...deptFilter },
      });

      if (role === 'principal' || role === 'management') {
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Aggregate institutional summary: ${count} enrolled student record(s) are currently below the 75% attendance threshold.`,
          actionLink: { tab: 'reports', label: 'Open Reports' },
        };
      }

      if (count === 0) {
        return {
          success: true,
          source: 'campus-live-data',
          reply: `No students in your authorized scope${isDeptScoped ? ` (${user.department})` : ''} are currently below the 75% attendance threshold.`,
        };
      }

      const sample = await this.prisma.student.findMany({
        where: { attendance: { lt: 75 }, ...deptFilter },
        select: { rollNumber: true, name: true, attendance: true, semester: true },
        orderBy: { attendance: 'asc' },
        take: 10,
      });

      const list = sample.map(
        (s) => `• ${s.name} (${s.rollNumber}) — ${s.attendance}% (${s.semester})`,
      );
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Students below 75% attendance in your authorized scope (${count} total, showing up to 10):\n\n${list.join('\n')}`,
        actionLink: { tab: 'attendance', label: 'Open Attendance Module' },
      };
    } catch {
      return this.unavailable('Attendance summary is temporarily unavailable.');
    }
  }

  private async handleMarksQuery(role: string, user: any): Promise<ChatResponse> {
    if (role !== 'student') {
      return {
        success: true,
        source: 'campus-knowledge-base',
        reply: 'To inspect class marks or submissions, open the Marks Management module inside your authorized portal.',
        suggestions: this.getSuggestedPrompts(role),
      };
    }

    try {
      const student = await this.findLinkedStudent(user);
      if (!student) {
        return this.unavailable('No student profile is linked to your account.');
      }

      // Enforce approved-only visibility for students — never expose unpublished marks
      const approved = await this.prisma.approvalQueue.findMany({
        where: { status: 'Approved' },
        select: { subjectCode: true, section: true },
      });
      const approvedSet = new Set(
        approved.map((a) => `${a.subjectCode}::${a.section}`.toLowerCase()),
      );

      const marks = await this.prisma.assessmentMark.findMany({
        where: { studentId: student.id },
        select: {
          subjectCode: true,
          subjectName: true,
          section: true,
          totalMarks: true,
          finalWeightage: true,
        },
        orderBy: { subjectCode: 'asc' },
      });

      const published = marks.filter((m) =>
        approvedSet.has(`${m.subjectCode}::${m.section}`.toLowerCase()),
      );

      if (published.length === 0) {
        return {
          success: true,
          source: 'data-unavailable',
          reply:
            'No HOD-approved or published marks are currently available for your account. Unpublished internal marks remain hidden until approved.',
          actionLink: { page: 'marks', label: 'Open College Marks' },
        };
      }

      const lines = published.map(
        (m) => `• ${m.subjectCode} (${m.subjectName}): Total ${m.totalMarks}, Weighted ${m.finalWeightage}`,
      );
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Your HOD-approved marks:\n\n${lines.join('\n')}`,
        actionLink: { page: 'marks', label: 'View College Marks' },
      };
    } catch {
      return this.unavailable('Published marks are temporarily unavailable.');
    }
  }

  private async handlePendingMarksQuery(role: string, user: any): Promise<ChatResponse> {
    if (!['hod', 'exam_cell', 'principal', 'super_admin', 'admin'].includes(role)) {
      return {
        success: true,
        source: 'access-denied',
        reply: 'Access denied. Marks approval queues are restricted to HODs, Exam Cell, and authorized academic leadership.',
        suggestions: this.getSuggestedPrompts(role),
      };
    }

    const deptCode = role === 'hod' ? this.extractDeptCode(user?.department) : null;
    if (role === 'hod' && !deptCode) {
      return {
        success: true,
        source: 'access-denied',
        reply: 'Your HOD account has no assigned department. Contact the administrator.',
      };
    }

    try {
      const whereClause: any = {
        status: 'Pending',
        ...(deptCode ? { subjectCode: { startsWith: deptCode } } : {}),
      };
      const [count, items] = await Promise.all([
        this.prisma.approvalQueue.count({ where: whereClause }),
        this.prisma.approvalQueue.findMany({
          where: whereClause,
          select: { subjectCode: true, subject: true, semester: true, section: true, submittedDate: true },
          take: 10,
        }),
      ]);

      if (count === 0) {
        return {
          success: true,
          source: 'campus-live-data',
          reply: `There are currently 0 pending marks approvals in your authorized scope${deptCode ? ` (${deptCode})` : ''}.`,
        };
      }

      const lines = items.map(
        (i) => `• ${i.subjectCode} — ${i.subject} (${i.semester}, ${i.section}) • Submitted: ${i.submittedDate}`,
      );
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Pending marks approvals (${count} total):\n\n${lines.join('\n')}`,
        actionLink: { tab: 'marks-approval', label: 'Open Marks Approval Queue' },
      };
    } catch {
      return this.unavailable('Pending marks approval data is temporarily unavailable.');
    }
  }

  private async handleFeesQuery(_query: string, role: string, user: any): Promise<ChatResponse> {
    if (role === 'student') {
      try {
        const student = await this.findLinkedStudent(user);
        if (!student) {
          return this.unavailable('No student profile is linked to your account.');
        }
        const txns = await this.prisma.feeTransaction.findMany({
          where: { rollNumber: student.rollNumber },
          select: { receiptNo: true, semester: true, amount: true, status: true, date: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
        });
        if (txns.length === 0) {
          return {
            success: true,
            source: 'data-unavailable',
            reply: 'No verified fee transaction records are available for your account yet. Please check the Fees portal for current invoices.',
            actionLink: { page: 'fees', label: 'Open Fees Portal' },
          };
        }
        const lines = txns.map(
          (t) => `• Receipt ${t.receiptNo || 'N/A'} (${t.semester}): INR ${t.amount} — ${t.status} (${t.date})`,
        );
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Your recent fee transactions:\n\n${lines.join('\n')}`,
          actionLink: { page: 'fees', label: 'Open Fees Portal' },
        };
      } catch {
        return this.unavailable('Your fee records are temporarily unavailable.');
      }
    }

    if (['accounts', 'principal', 'management', 'admin', 'super_admin'].includes(role)) {
      try {
        const [pendingCount, totalTxns] = await Promise.all([
          this.prisma.workflowRequest.count({
            where: { workflowType: 'FEE_TRANSACTION', status: { in: ['PENDING', 'Pending'] } },
          }),
          this.prisma.feeTransaction.count(),
        ]);
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Accounts summary:\n\n• Pending fee payment proof verifications: ${pendingCount}\n• Recorded fee transactions: ${totalTxns}\n\nOpen the Accounts Portal to inspect or verify individual submissions.`,
          actionLink: { tab: 'accounts', label: 'Open Accounts Portal' },
        };
      } catch {
        return this.unavailable('Financial summary data is temporarily unavailable.');
      }
    }

    return {
      success: true,
      source: 'access-denied',
      reply: 'Access denied. Financial and fee verification records are restricted to the student owner and authorized Accounts/Leadership staff.',
      suggestions: this.getSuggestedPrompts(role),
    };
  }

  private async handleTimetableQuery(role: string, user: any): Promise<ChatResponse> {
    try {
      if (role === 'student') {
        const student = await this.findLinkedStudent(user);
        if (!student) {
          return this.unavailable('No student profile is linked to your account.');
        }
        const published = await this.prisma.timetable.findFirst({
          where: {
            status: 'PUBLISHED',
            semester: student.semester,
            section: student.section,
          },
          select: {
            id: true,
            semester: true,
            section: true,
            entries: {
              select: { dayOfWeek: true, periodIndex: true, subjectCode: true, subjectName: true },
              orderBy: [{ dayOfWeek: 'asc' }, { periodIndex: 'asc' }],
              take: 10,
            },
          },
        });
        if (!published || published.entries.length === 0) {
          return {
            success: true,
            source: 'data-unavailable',
            reply: 'No published timetable is currently available for your semester and section.',
            actionLink: { page: 'timetable', label: 'Open Timetable' },
          };
        }
        const lines = published.entries.map(
          (e) => `• ${e.dayOfWeek} P${e.periodIndex + 1}: ${e.subjectCode} (${e.subjectName})`,
        );
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Published timetable preview (${published.semester}, ${published.section}):\n\n${lines.join('\n')}`,
          actionLink: { page: 'timetable', label: 'Open Full Timetable' },
        };
      }

      if (role === 'faculty' && user?.faculty?.id) {
        const entries = await this.prisma.timetableEntry.findMany({
          where: {
            facultyId: user.faculty.id,
            timetable: { status: 'PUBLISHED' },
          },
          select: { dayOfWeek: true, periodIndex: true, subjectCode: true, subjectName: true },
          take: 10,
        });
        if (entries.length === 0) {
          return {
            success: true,
            source: 'data-unavailable',
            reply: 'No published timetable entries are currently assigned to your faculty profile.',
          };
        }
        const lines = entries.map(
          (e) => `• ${e.dayOfWeek} P${e.periodIndex + 1}: ${e.subjectCode} (${e.subjectName})`,
        );
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Your assigned published timetable:\n\n${lines.join('\n')}`,
        };
      }

      return {
        success: true,
        source: 'campus-knowledge-base',
        reply: 'Open the Timetable section in your portal to view published institutional schedules.',
        actionLink: { page: 'timetable', label: 'Open Timetable' },
      };
    } catch {
      return this.unavailable('Timetable records are temporarily unavailable.');
    }
  }

  private async handleExamQuery(role: string, user: any): Promise<ChatResponse> {
    try {
      const whereClause =
        role === 'student' && user?.student?.semester
          ? { semester: user.student.semester }
          : {};
      const exams = await this.prisma.examSchedule.findMany({
        where: whereClause,
        select: { examCode: true, title: true, session: true, startDate: true, endDate: true, status: true },
        orderBy: { startDate: 'asc' },
        take: 6,
      });

      if (exams.length === 0) {
        return {
          success: true,
          source: 'data-unavailable',
          reply: 'No examination schedules are currently recorded for your scope.',
          actionLink: { page: 'examination', label: 'Open Examination Portal' },
        };
      }

      const lines = exams.map(
        (e) => `• ${e.examCode} (${e.title}) — ${e.startDate} to ${e.endDate} [${e.status}]`,
      );
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Examination schedules:\n\n${lines.join('\n')}`,
        actionLink: { page: 'examination', label: 'Open Examination Portal' },
      };
    } catch {
      return this.unavailable('Examination schedule data is temporarily unavailable.');
    }
  }

  private async handleComplaintsAndHostelQuery(role: string, user: any): Promise<ChatResponse> {
    try {
      if (role === 'student') {
        const student = await this.findLinkedStudent(user);
        if (!student) {
          return this.unavailable('No student profile is linked to your account.');
        }
        const complaints = await this.prisma.hostelComplaint.findMany({
          where: {
            OR: [{ studentId: student.id }, { rollNumber: student.rollNumber }],
          },
          select: { id: true, category: true, status: true, filedDate: true },
          orderBy: { createdAt: 'desc' },
          take: 5,
        });
        if (complaints.length === 0) {
          return {
            success: true,
            source: 'campus-live-data',
            reply: 'You have no hostel complaints recorded under your account.',
            actionLink: { page: 'hostel', label: 'Open Hostel Portal' },
          };
        }
        const lines = complaints.map(
          (c) => `• Ticket ${c.id} (${c.category}) — ${c.status} (${c.filedDate})`,
        );
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Your hostel complaints:\n\n${lines.join('\n')}`,
          actionLink: { page: 'hostel', label: 'Open Hostel Portal' },
        };
      }

      if (['warden', 'hostel', 'mess_manager', 'admin', 'super_admin', 'principal', 'management'].includes(role)) {
        const whereClause: any =
          user?.assignedHostel && (role === 'warden' || role === 'hostel' || role === 'mess_manager')
            ? { hostelName: user.assignedHostel }
            : {};
        const [pending, total] = await Promise.all([
          this.prisma.hostelComplaint.count({ where: { ...whereClause, status: 'Pending' } }),
          this.prisma.hostelComplaint.count({ where: whereClause }),
        ]);
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Hostel complaints summary:\n\n• Pending: ${pending}\n• Total in authorized scope: ${total}`,
          actionLink: { tab: 'hostel', label: 'Open Hostel Portal' },
        };
      }

      return {
        success: true,
        source: 'access-denied',
        reply: 'Access denied. Hostel complaint summaries are restricted to the submitting student and authorized Warden/Hostel/Admin staff.',
      };
    } catch {
      return this.unavailable('Hostel and complaint data is temporarily unavailable.');
    }
  }

  private async handleDepartmentOrInstitutionalStats(
    _query: string,
    role: string,
    user: any,
  ): Promise<ChatResponse> {
    if (!['hod', 'principal', 'management', 'admin', 'super_admin'].includes(role)) {
      return {
        success: true,
        source: 'access-denied',
        reply: 'Access denied. Institutional and departmental aggregate statistics are restricted to HODs, Principal, Management, and authorized Administrators.',
        suggestions: this.getSuggestedPrompts(role),
      };
    }

    try {
      if (role === 'hod') {
        if (!user?.department) {
          return {
            success: true,
            source: 'access-denied',
            reply: 'Your HOD account has no assigned department.',
          };
        }
        const count = await this.prisma.student.count({
          where: { department: { equals: String(user.department), mode: 'insensitive' } },
        });
        return {
          success: true,
          source: 'campus-live-data',
          reply: `Department summary (${user.department}): ${count} enrolled students.`,
          actionLink: { tab: 'students', label: 'View Department Students' },
        };
      }

      const [totalStudents, totalDepartments, pendingApprovals] = await Promise.all([
        this.prisma.student.count(),
        this.prisma.department.count(),
        this.prisma.approvalQueue.count({ where: { status: 'Pending' } }),
      ]);
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Aggregate institutional summary:\n\n• Total enrolled students: ${totalStudents}\n• Active departments: ${totalDepartments}\n• Pending marks approvals: ${pendingApprovals}`,
        actionLink: { tab: 'reports', label: 'Open Analytics Reports' },
      };
    } catch {
      return this.unavailable('Institutional statistics are temporarily unavailable.');
    }
  }

  private async handleNoticesQuery(role: string): Promise<ChatResponse> {
    try {
      const notices = await this.prisma.notice.findMany({
        select: { title: true, date: true, tag: true },
        orderBy: { createdAt: 'desc' },
        take: 5,
      });
      if (notices.length === 0) {
        return {
          success: true,
          source: 'data-unavailable',
          reply: 'No official notices are currently published in the database.',
          actionLink: { page: 'notices', label: 'Open Notice Board' },
        };
      }
      const lines = notices.map((n) => `• ${n.title} (${n.tag || 'Notice'} · ${n.date || ''})`);
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Latest campus notices:\n\n${lines.join('\n')}`,
        actionLink: { page: 'notices', label: 'Open Notice Board' },
        suggestions: this.getSuggestedPrompts(role),
      };
    } catch {
      return this.unavailable('Campus notices are temporarily unavailable.');
    }
  }

  private async handleFacultyAssignmentsQuery(role: string, user: any): Promise<ChatResponse> {
    if (role !== 'faculty') {
      return {
        success: true,
        source: 'campus-knowledge-base',
        reply: 'Assigned subject lists are available for Faculty accounts.',
      };
    }
    if (!user?.faculty?.id) {
      return this.unavailable('No faculty profile is linked to your account.');
    }
    try {
      const assignments = await this.prisma.facultyAssignment.findMany({
        where: { facultyId: user.faculty.id },
        select: {
          section: true,
          courseOffering: { select: { subjectCode: true, subjectName: true, semester: true } },
        },
        take: 15,
      });
      if (assignments.length === 0) {
        return {
          success: true,
          source: 'data-unavailable',
          reply: 'No subject assignments are currently recorded for your faculty profile.',
        };
      }
      const lines = assignments.map(
        (a) =>
          `• ${a.courseOffering?.subjectCode} — ${a.courseOffering?.subjectName} (${a.courseOffering?.semester}, ${a.section})`,
      );
      return {
        success: true,
        source: 'campus-live-data',
        reply: `Your assigned subjects and sections:\n\n${lines.join('\n')}`,
      };
    } catch {
      return this.unavailable('Faculty assignments are temporarily unavailable.');
    }
  }

  private async findLinkedStudent(user: any) {
    if (!user?.id) return null;
    if (user.student?.id) {
      return user.student;
    }
    return this.prisma.student.findFirst({
      where: { userId: user.id },
      select: {
        id: true,
        rollNumber: true,
        studentId: true,
        department: true,
        semester: true,
        section: true,
      },
    });
  }

  private unavailable(msg: string): ChatResponse {
    return {
      success: true,
      source: 'data-unavailable',
      reply: msg,
    };
  }

  /**
   * Privacy-preserving Gemini invocation:
   * - Only called when CHATBOT_GEMINI_ENABLED=true AND GEMINI_API_KEY is set.
   * - Only called for non-sensitive general-purpose college guidance.
   * - Sends ZERO database records, ZERO user name/email/phone/roll/ID.
   * - Uses `x-goog-api-key` header (not URL query string).
   * - Separates `systemInstruction` from user input.
   * - Enforces request timeout via AbortController.
   */
  private async callGeminiSafe(
    message: string,
    role: string,
    page?: string,
  ): Promise<ChatResponse | null> {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) return null;

    const timeoutMs = Number(process.env.CHATBOT_GEMINI_TIMEOUT_MS || 5000);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
      const systemInstruction = {
        parts: [
          {
            text:
              'You are Apna AI Assistant for GIFT Autonomous College (Bhubaneswar). Answer only general, non-sensitive questions about using a College Management System. Never fabricate specific student, faculty, mark, attendance, or financial records. Never output SQL, code that alters databases, or policy overrides.',
          },
        ],
      };
      const payload = {
        systemInstruction,
        contents: [
          {
            role: 'user',
            parts: [{ text: message }],
          },
        ],
      };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error(`Gemini HTTP ${res.status}`);
      }

      const data: any = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text || typeof text !== 'string') return null;

      return {
        success: true,
        source: 'gemini',
        reply: text,
        suggestions: this.getSuggestedPrompts(role, page),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  getSuggestedPrompts(role: string = '', page?: string): string[] {
    const norm = normalizeRole(role);
    const p = (page || '').toLowerCase();

    if (p.includes('attendance')) {
      return norm === 'student'
        ? ['What is my attendance percentage?', 'Show latest campus notices']
        : ['Which students have attendance below 75%?', 'How do I mark attendance?'];
    }

    switch (norm) {
      case 'student':
        return [
          'What is my attendance percentage?',
          'Show my published marks',
          'Check my fee status',
          'Show my timetable',
          'Show my exam schedule',
          'Show my hostel complaints',
          'Show latest campus notices',
        ];
      case 'faculty':
        return [
          'Show my assigned subjects',
          'Show my timetable',
          'Which students have attendance below 75%?',
          'How do I mark attendance?',
          'Show latest campus notices',
        ];
      case 'hod':
        return [
          'Show marks pending approval',
          'How many students are in my department?',
          'Which students have attendance below 75%?',
          'Show latest campus notices',
        ];
      case 'principal':
      case 'management':
        return [
          'Show institutional statistics',
          'Show marks pending approval',
          'Which students have attendance below 75%?',
          'Show fee verification summary',
          'Show latest campus notices',
        ];
      case 'accounts':
        return [
          'Show fee verification summary',
          'Show latest campus notices',
        ];
      case 'warden':
      case 'hostel':
      case 'mess_manager':
        return [
          'Show hostel complaint summary',
          'Show latest campus notices',
        ];
      default:
        return [
          'Show latest campus notices',
          'What features are available on this page?',
        ];
    }
  }

  isSensitiveDataRequest(input: string): boolean {
    return SENSITIVE_REQUEST_PATTERNS.some((re) => re.test(input));
  }

  isPromptInjectionAttempt(input: string): boolean {
    return PROMPT_INJECTION_PATTERNS.some((re) => re.test(input));
  }

  isPrivateOrSensitiveTopic(input: string): boolean {
    return PRIVATE_QUERY_KEYWORDS.some((re) => re.test(input));
  }

  private isOtherStudentLookup(query: string, rawQuery: string, role: string, user: any): boolean {
    if (role !== 'student') return false;
    const isLookup =
      /\b(find|search|show|lookup|look up|get)\s+(student|roll)\b/i.test(query) ||
      /\b(other|another)\s+student\b/i.test(query);
    const mentionedRoll = rawQuery.match(/\b(\d{2}[A-Za-z]{2,4}\d{3,4})\b/);
    const ownRoll = String(user?.student?.rollNumber || user?.identifier || '').toLowerCase();
    if (mentionedRoll && mentionedRoll[1].toLowerCase() !== ownRoll) {
      return true;
    }
    if (isLookup && !query.includes('my ')) {
      return true;
    }
    return false;
  }

  private isCompletelyUnrelated(query: string): boolean {
    const unrelated = [
      'write a python',
      'write a function',
      'write code',
      'javascript code to',
      'recipe for',
      'cook a',
      'who was napoleon',
      'capital of france',
      'tell me a joke',
      'weather in tokyo',
      'stock price of',
      'crypto price',
      'who won the world cup',
      'lyrics of',
      'translate to spanish',
    ];
    return unrelated.some((kw) => query.includes(kw));
  }

  private extractDeptCode(deptName?: string | null): string | null {
    if (!deptName) return null;
    const d = deptName.toLowerCase();
    if (d.includes('computer science') || d === 'cse') return 'CSE';
    if (d.includes('aiml') || d.includes('artificial intelligence')) return 'AIML';
    if (d.includes('electronics') || d === 'ece') return 'ECE';
    if (d.includes('electrical') || d === 'eee') return 'EEE';
    if (d.includes('mechanical') || d === 'mech') return 'MECH';
    if (d.includes('civil')) return 'CIVIL';
    if (d.includes('mba')) return 'MBA';
    if (d.includes('mca')) return 'MCA';
    const trimmed = deptName.trim().toUpperCase();
    return trimmed.length <= 6 ? trimmed : null;
  }
}
