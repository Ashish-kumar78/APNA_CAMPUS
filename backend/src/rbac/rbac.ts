export type DataScope = 'OWN' | 'DEPARTMENT' | 'HOSTEL' | 'MODULE' | 'COLLEGE' | 'SYSTEM';

export interface RolePolicy {
  scope: DataScope;
  permissions: string[];
  description: string;
}

/**
 * Canonical permission catalog following `<domain>.<action>` naming.
 * Legacy dotted/underscore permission names are mapped in PERMISSION_ALIASES
 * so existing callers stay compatible without duplicating policy logic.
 */
export const PERMISSION_ALIASES: Record<string, string> = {
  // Student
  'students.view_all': 'student.read',
  'students.view_department': 'student.read',
  'students.view_assigned': 'student.read',
  'students.view_own': 'student.read_own',
  'students.create': 'student.create',
  'students.edit': 'student.update',
  'students.delete': 'student.delete',
  // Attendance
  'attendance.view': 'attendance.read',
  'attendance.view_department': 'attendance.read',
  'attendance.view_summary': 'attendance.read',
  'attendance.view_own': 'attendance.read_own',
  'attendance.mark': 'attendance.create',
  'attendance.edit': 'attendance.update',
  // Marks
  'marks.view': 'marks.read',
  'marks.view_own': 'marks.read_own',
  'marks.enter': 'marks.create',
  'marks.edit': 'marks.update',
  'marks.moderate': 'marks.update',
  'marks.review': 'marks.read',
  // Fees & Accounts
  'fees.view': 'fees.read',
  'fees.view_summary': 'fees.read',
  'fees.view_own': 'fees.read_own',
  'fees.verify_proofs': 'fees.verify',
  'fees.approve': 'fees.verify',
  'fees.collect': 'fees.create',
  // Exams
  'exams.create': 'exam.create',
  'exams.schedule': 'exam.create',
  'exams.manage': 'exam.manage',
  'results.publish': 'exam.publish',
  'results.view_own': 'exam.results_read_own',
  // Complaints
  'complaints.view_all': 'complaints.read',
  'complaints.manage': 'complaints.assign',
  'complaints.update': 'complaints.resolve',
  // Reports & Admin
  'reports.view': 'reports.read',
  'reports.export': 'reports.export',
  'users.create': 'users.manage',
  'users.edit': 'users.manage',
  'users.disable': 'users.manage',
  'users.activate': 'users.manage',
  'users.reset_password': 'users.manage',
  'roles.create': 'roles.manage',
  'roles.assign': 'roles.manage',
  'permissions.manage': 'roles.manage',
  'audit.view': 'audit.read',
};

/**
 * Centralized least-privilege role-to-permission matrix for all 22 Prisma Role
 * enum values (plus legacy aliases `warden` and `hostel_admin` normalized cleanly).
 *
 * Institutional Design Rules:
 *  - NO automatic wildcard (`*`) permissions for any role — even SUPER_ADMIN
 *    permissions are explicitly enumerated and audited.
 *  - ADMIN does NOT automatically receive `roles.manage` or `system.config`.
 *  - ACCOUNTS has ZERO `marks.*` or `exam.*` write permissions.
 *  - FACULTY cannot approve/reject marks (separation of duties).
 *  - STUDENT has strictly self-scoped (`*_own`) read/submit permissions.
 *  - Uncertain cross-module permissions are omitted (deny by default).
 */
export const rolePolicies: Record<string, RolePolicy> = {
  // 1. SUPER_ADMIN — Technical/system administration, roles, security & audit
  super_admin: {
    scope: 'SYSTEM',
    description: 'System architecture, user/role management, backups, and security audit.',
    permissions: [
      'student.read',
      'student.create',
      'student.update',
      'student.delete',
      'faculty.read',
      'faculty.manage',
      'attendance.read',
      'marks.read',
      'fees.read',
      'exam.read',
      'complaints.read',
      'complaints.assign',
      'complaints.resolve',
      'reports.read',
      'reports.export',
      'users.manage',
      'roles.manage',
      'system.config',
      'system.backup',
      'audit.read',
      'departments.manage',
      'academics.read',
      'academics.manage',
      'admission.read',
      'admission.manage',
      'timetable.read',
      'timetable.manage',
      'hostel.read',
      'hostel.manage',
      'transport.read',
      'transport.manage',
      'canteen.read',
      'canteen.manage',
      'mess.read',
      'mess.manage',
      'library.read',
      'library.manage',
      'placement.read',
      'placement.manage',
      'scholarship.read',
      'scholarship.manage',
      'security.read',
      'security.manage',
      'laboratory.read',
      'laboratory.manage',
      'bonafide.read',
      'bonafide.review',
      'internship.read',
      'internship.manage',
      'documents.read',
      'documents.manage',
      'notifications.read',
      'notifications.manage',
      'cms.read',
      'cms.manage',
      'chatbot.query',
      'calendar.own',
      'analytics.read',
      'approvals.review',
      'governance.read',
    ],
  },

  // 2. MANAGEMENT — Executive KPI analytics, budgets, read-only oversight & governance approvals
  management: {
    scope: 'COLLEGE',
    description: 'Governing body analytics, KPI reports, budgets, and high-level approvals.',
    permissions: [
      'student.read',
      'faculty.read',
      'attendance.read',
      'marks.read',
      'fees.read',
      'exam.read',
      'complaints.read',
      'reports.read',
      'reports.export',
      'audit.read',
      'analytics.read',
      'academics.read',
      'departments.read',
      'budget.read',
      'budget.approve',
      'approvals.review',
      'governance.read',
      'hostel.read',
      'transport.read',
      'placement.read',
      'scholarship.read',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 3. PRINCIPAL — College-wide academic/admin oversight, approvals & institutional circulars
  principal: {
    scope: 'COLLEGE',
    description: 'Head of institution: academic oversight, approvals, notices, and audits.',
    permissions: [
      'student.read',
      'faculty.read',
      'attendance.read',
      'marks.read',
      'fees.read',
      'exam.read',
      'complaints.read',
      'complaints.assign',
      'complaints.resolve',
      'reports.read',
      'reports.export',
      'analytics.read',
      'academics.read',
      'departments.read',
      'admission.read',
      'timetable.read',
      'timetable.manage',
      'bonafide.read',
      'bonafide.review',
      'internship.read',
      'documents.read',
      'notifications.read',
      'notifications.manage',
      'cms.read',
      'cms.manage',
      'placement.read',
      'scholarship.read',
      'hostel.read',
      'security.read',
      'laboratory.read',
      'approvals.review',
      'leave.approve',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 4. ADMIN — Operational college administration (NO roles.manage or unrestricted system.config)
  admin: {
    scope: 'COLLEGE',
    description: 'Campus operations, student records, departments, notices, and day-to-day admin.',
    permissions: [
      'student.read',
      'student.create',
      'student.update',
      'faculty.read',
      'faculty.manage',
      'attendance.read',
      'marks.read',
      'fees.read',
      'exam.read',
      'complaints.read',
      'complaints.assign',
      'complaints.resolve',
      'reports.read',
      'reports.export',
      'users.manage',
      'audit.read',
      'analytics.read',
      'academics.read',
      'academics.manage',
      'departments.read',
      'departments.manage',
      'admission.read',
      'admission.manage',
      'timetable.read',
      'timetable.manage',
      'hostel.read',
      'hostel.manage',
      'transport.read',
      'transport.manage',
      'library.read',
      'placement.read',
      'scholarship.read',
      'security.read',
      'laboratory.read',
      'laboratory.manage',
      'bonafide.read',
      'bonafide.review',
      'internship.read',
      'internship.manage',
      'documents.read',
      'documents.manage',
      'notifications.read',
      'notifications.manage',
      'cms.read',
      'cms.manage',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 5. HOD — Department-scoped academic leadership, marks approval/rejection, dept reports
  hod: {
    scope: 'DEPARTMENT',
    description: 'Head of Department: department-scoped students, faculty, marks approval, and reviews.',
    permissions: [
      'student.read',
      'faculty.read',
      'attendance.read',
      'marks.read',
      'marks.approve',
      'marks.reject',
      'marks.unlock',
      'exam.read',
      'complaints.read',
      'complaints.assign',
      'complaints.resolve',
      'reports.read',
      'reports.export',
      'analytics.read',
      'academics.read',
      'timetable.read',
      'timetable.manage',
      'notes.read',
      'notes.review',
      'laboratory.read',
      'laboratory.manage',
      'bonafide.read',
      'documents.read',
      'notifications.read',
      'notifications.manage',
      'leave.approve',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 6. FACULTY — Assigned classes/subjects; enters marks & attendance; CANNOT approve own marks
  faculty: {
    scope: 'DEPARTMENT',
    description: 'Teaching faculty: assigned classes, attendance entry, marks entry, notes review.',
    permissions: [
      'student.read',
      'attendance.read',
      'attendance.create',
      'attendance.update',
      'marks.read',
      'marks.create',
      'marks.update',
      'exam.read',
      'complaints.read',
      'complaints.resolve',
      'reports.read',
      'timetable.read',
      'notes.read',
      'notes.create',
      'notes.review',
      'laboratory.read',
      'notifications.read',
      'notifications.manage',
      'academics.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 7. STUDENT — Strictly own records, published results & approved marks only
  student: {
    scope: 'OWN',
    description: 'Enrolled student: own records, approved marks, published results, self-service submissions.',
    permissions: [
      'student.read_own',
      'attendance.read_own',
      'marks.read_own',
      'exam.results_read_own',
      'fees.read_own',
      'fees.submit_proof',
      'timetable.read_own',
      'notes.read',
      'notes.create',
      'library.read_own',
      'hostel.read_own',
      'transport.read_own',
      'canteen.read_own',
      'placement.read_own',
      'placement.apply',
      'scholarship.read_own',
      'scholarship.apply',
      'complaints.create',
      'complaints.read_own',
      'bonafide.read_own',
      'bonafide.create',
      'internship.read_own',
      'security.request_own',
      'notifications.read',
      'cms.read',
      'academics.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 8. EXAM_CELL — Examination cycles, scheduling, moderation & result publishing
  exam_cell: {
    scope: 'MODULE',
    description: 'Controller of Examinations: schedules, hall tickets, moderation, result publication.',
    permissions: [
      'student.read',
      'marks.read',
      'marks.update',
      'marks.approve',
      'marks.reject',
      'exam.read',
      'exam.create',
      'exam.manage',
      'exam.publish',
      'reports.read',
      'reports.export',
      'academics.read',
      'timetable.read',
      'notifications.read',
      'notifications.manage',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 9. ACCOUNTS — Fee structures, payment verification, ledger & financial reporting (NO marks write!)
  accounts: {
    scope: 'MODULE',
    description: 'Finance & Accounts: fee ledger, payment verification, receipts, financial reports.',
    permissions: [
      'student.read',
      'fees.read',
      'fees.create',
      'fees.verify',
      'fees.manage_structures',
      'fees.refund',
      'scholarship.read',
      'reports.read',
      'reports.export',
      'documents.read',
      'bonafide.read',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 10. SCHOLARSHIP — Dedicated scholarship schemes, applications & disbursement tracking
  scholarship: {
    scope: 'MODULE',
    description: 'Scholarship Cell: scheme administration, verification, bonafide review, disbursement.',
    permissions: [
      'student.read',
      'scholarship.read',
      'scholarship.manage',
      'fees.read',
      'bonafide.read',
      'bonafide.review',
      'reports.read',
      'reports.export',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 11. LIBRARY — Catalog, circulation, fines & reservations
  library: {
    scope: 'MODULE',
    description: 'Library operations: books, issue/return, reservations, fines.',
    permissions: [
      'student.read',
      'library.read',
      'library.manage',
      'reports.read',
      'reports.export',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 12. PLACEMENT — Drives, eligibility, shortlisting, offers & internship ID cards
  placement: {
    scope: 'MODULE',
    description: 'Training & Placement Cell: drives, ATS, offers, internship verification.',
    permissions: [
      'student.read',
      'placement.read',
      'placement.manage',
      'internship.read',
      'internship.manage',
      'bonafide.read',
      'bonafide.review',
      'reports.read',
      'reports.export',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 13. TRANSPORT — Fleet, drivers, routes, passes, trips & incidents
  transport: {
    scope: 'MODULE',
    description: 'Transport department: fleet, drivers, routes, passes, fuel & maintenance.',
    permissions: [
      'student.read',
      'transport.read',
      'transport.manage',
      'reports.read',
      'reports.export',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 14. HOSTEL — Hostel blocks, room allocation, attendance, complaints, gate pass approval
  hostel: {
    scope: 'HOSTEL',
    description: 'Hostel Administration & Wardens: assigned hostel rooms, attendance, complaints, gate passes.',
    permissions: [
      'student.read',
      'hostel.read',
      'hostel.manage',
      'hostel.gate_passes',
      'mess.read',
      'complaints.read',
      'complaints.assign',
      'complaints.resolve',
      'security.approve_pass',
      'reports.read',
      'reports.export',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 15. WARDEN — Alias profile scoped strictly to assigned hostel
  warden: {
    scope: 'HOSTEL',
    description: 'Hostel Warden: assigned hostel attendance, complaints, visitors, gate passes.',
    permissions: [
      'student.read',
      'hostel.read',
      'hostel.manage',
      'hostel.gate_passes',
      'mess.read',
      'complaints.read',
      'complaints.assign',
      'complaints.resolve',
      'security.approve_pass',
      'reports.read',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 16. CANTEEN — Canteen counter, POS orders, biometric meal verification & inventory
  canteen: {
    scope: 'MODULE',
    description: 'Canteen operations: menu, orders, meal verification, inventory.',
    permissions: [
      'canteen.read',
      'canteen.manage',
      'mess.read',
      'reports.read',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 17. MESS_MANAGER — Mess menu, food quality feedback, mess complaints & notices
  mess_manager: {
    scope: 'HOSTEL',
    description: 'Mess Manager: menu logistics, food feedback, cleanliness complaints, notices.',
    permissions: [
      'mess.read',
      'mess.manage',
      'canteen.read',
      'complaints.read',
      'complaints.resolve',
      'reports.read',
      'reports.export',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 18. ADMISSIONS — Intake pipeline, document verification & enrollment
  admissions: {
    scope: 'COLLEGE',
    description: 'Admissions Directorate: applicants, verification, allotment, student enrollment.',
    permissions: [
      'admission.read',
      'admission.manage',
      'student.read',
      'student.create',
      'reports.read',
      'reports.export',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 19. STAFF — Lab & technical staff
  staff: {
    scope: 'MODULE',
    description: 'Technical/Lab staff: equipment inventory, requisitions, lab sessions, tickets.',
    permissions: [
      'laboratory.read',
      'laboratory.manage',
      'complaints.read',
      'complaints.resolve',
      'reports.read',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 20. MAINTENANCE — Campus estate maintenance work orders
  maintenance: {
    scope: 'COLLEGE',
    description: 'Estate maintenance: work orders, equipment repairs, complaint resolution.',
    permissions: [
      'complaints.read',
      'complaints.resolve',
      'laboratory.read',
      'hostel.read',
      'reports.read',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 21. NON_TEACHING — General office support staff (minimal least-privilege)
  non_teaching: {
    scope: 'MODULE',
    description: 'Non-teaching support staff: notices, dispatch/records read, own calendar.',
    permissions: [
      'notifications.read',
      'cms.read',
      'reports.read',
      'chatbot.query',
      'calendar.own',
    ],
  },

  // 22. SECURITY — Physical gate control, QR scan, visitor logs (CANNOT approve/reject passes!)
  security: {
    scope: 'COLLEGE',
    description: 'Campus Security: gate QR scanning, entry/exit logs, visitors, incidents (no pass approval).',
    permissions: [
      'security.read',
      'security.scan',
      'security.manage_visitors',
      'security.report_incident',
      'notifications.read',
      'cms.read',
      'chatbot.query',
      'calendar.own',
    ],
  },
};

/**
 * Normalizes any role string or alias to a canonical key in `rolePolicies`.
 */
export function normalizeRole(role: string): string {
  if (!role) return '';
  const cleaned = String(role).toLowerCase().replace(/[\s-]+/g, '_').trim();
  if (cleaned === 'superadmin' || cleaned === 'super_admin') return 'super_admin';
  if (cleaned === 'principal' || cleaned === 'director') return 'principal';
  if (cleaned === 'management' || cleaned === 'trustee' || cleaned === 'chairman') return 'management';
  if (cleaned === 'admin' || cleaned === 'admin_ops' || cleaned === 'college_admin') return 'admin';
  if (cleaned === 'admissions' || cleaned === 'admission' || cleaned === 'admission_staff') return 'admissions';
  if (cleaned === 'exam_cell' || cleaned === 'exam' || cleaned === 'exam_staff' || cleaned === 'coe' || cleaned === 'controller_of_examinations') return 'exam_cell';
  if (cleaned === 'accounts' || cleaned === 'finance' || cleaned === 'accounts_staff') return 'accounts';
  if (cleaned === 'scholarship' || cleaned === 'scholarship_cell') return 'scholarship';
  if (cleaned === 'library' || cleaned === 'librarian') return 'library';
  if (cleaned === 'placement' || cleaned === 'training_placement' || cleaned === 'placement_officer' || cleaned === 'tpo') return 'placement';
  if (cleaned === 'transport' || cleaned === 'transport_staff') return 'transport';
  if (cleaned === 'hostel_admin' || cleaned === 'hostel' || cleaned === 'hostel_staff') return 'hostel';
  if (cleaned === 'warden') return 'warden';
  if (cleaned === 'security' || cleaned === 'security_guard' || cleaned === 'guard') return 'security';
  if (cleaned === 'mess_manager' || cleaned === 'mess' || cleaned === 'mess_incharge' || cleaned === 'mess_supervisor') return 'mess_manager';
  if (cleaned === 'canteen') return 'canteen';
  if (cleaned === 'maintenance' || cleaned === 'maintenance_staff') return 'maintenance';
  if (cleaned === 'non_teaching' || cleaned === 'nonteaching') return 'non_teaching';
  if (cleaned === 'staff' || cleaned === 'labs' || cleaned === 'lab_staff' || cleaned === 'lab_assistant' || cleaned === 'lab_incharge' || cleaned === 'technician') return 'staff';
  if (cleaned === 'hod' || cleaned === 'head_of_department') return 'hod';
  if (cleaned === 'faculty' || cleaned === 'teacher' || cleaned === 'professor' || cleaned === 'assistant_professor' || cleaned === 'associate_professor' || cleaned === 'lecturer') return 'faculty';
  return cleaned;
}

export function resolveCanonicalPermission(permission: string): string {
  const clean = String(permission || '').trim().toLowerCase();
  return PERMISSION_ALIASES[clean] || clean;
}

export function getRolePolicy(role: string): RolePolicy | null {
  const norm = normalizeRole(role);
  return rolePolicies[norm] || null;
}

export function getPermissionsForRole(role: string): string[] {
  const policy = getRolePolicy(role);
  return policy ? [...policy.permissions] : [];
}

/**
 * Checks whether a role holds an explicit permission (canonical or aliased).
 * Zero wildcard bypass — every role is checked against its explicit policy list.
 */
export function hasPermission(role: string, permission: string): boolean {
  const policy = getRolePolicy(role);
  if (!policy) return false;
  const canonical = resolveCanonicalPermission(permission);
  return (
    policy.permissions.includes(canonical) ||
    policy.permissions.includes(String(permission || '').trim().toLowerCase())
  );
}

/**
 * Fail-closed resource ownership / department / hostel scope check.
 * Missing target identifiers for scoped roles (OWN, DEPARTMENT, HOSTEL) DENY access.
 */
export function checkScope(
  user: {
    role: string;
    department?: string | null;
    identifier?: string | null;
    id?: string | null;
    assignedHostel?: string | null;
  },
  target: {
    department?: string | null;
    ownerId?: string | null;
    hostelName?: string | null;
  },
): boolean {
  if (!user || !user.role) return false;
  const policy = getRolePolicy(user.role);
  if (!policy) return false;

  if (policy.scope === 'SYSTEM' || policy.scope === 'COLLEGE') {
    return true;
  }

  if (policy.scope === 'DEPARTMENT') {
    const userDept = (user.department || '').trim().toLowerCase();
    const targetDept = (target?.department || '').trim().toLowerCase();
    if (!userDept || !targetDept) return false;
    return userDept === targetDept;
  }

  if (policy.scope === 'HOSTEL') {
    const userHostel = (user.assignedHostel || '').trim().toLowerCase();
    const targetHostel = (target?.hostelName || '').trim().toLowerCase();
    // If the user account has an assigned hostel, enforce strict hostel isolation
    if (userHostel) {
      if (!targetHostel) return false;
      return userHostel === targetHostel;
    }
    // Without an assigned hostel constraint on the user record, deny only when target is explicitly unassigned/foreign?
    // Fail-closed for production: require explicit hostel assignment once StaffProfile/assignedHostel exists.
    return Boolean(targetHostel);
  }

  if (policy.scope === 'OWN') {
    const targetOwner = (target?.ownerId || '').trim().toLowerCase();
    if (!targetOwner) return false;
    const candidates = [user.id, user.identifier]
      .filter(Boolean)
      .map((v) => String(v).trim().toLowerCase());
    return candidates.includes(targetOwner);
  }

  return false;
}

/**
 * Separation of duties helper for marks approval:
 * A faculty member may NOT approve their own submitted marks.
 */
export function canApproveMarksSubmission(
  approver: { id?: string; role?: string },
  submittedByUserId?: string | null,
): boolean {
  if (!approver || !approver.role) return false;
  if (!hasPermission(approver.role, 'marks.approve')) return false;
  if (submittedByUserId && approver.id && approver.id === submittedByUserId) {
    return false;
  }
  return true;
}
