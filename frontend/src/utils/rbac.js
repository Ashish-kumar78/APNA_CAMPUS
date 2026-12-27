/**
 * Frontend RBAC Utility — mirrors backend/src/rbac/rbac.ts canonical policies.
 *
 * IMPORTANT: Frontend checks are purely for UX (hiding unauthorized buttons/menus
 * and showing the AccessDeniedPage). Backend NestJS guards remain authoritative.
 */

export const ROLE_PERMISSIONS = {
  super_admin: [
    'student.read', 'student.create', 'student.update', 'student.delete',
    'faculty.read', 'faculty.manage', 'attendance.read', 'marks.read', 'fees.read',
    'exam.read', 'complaints.read', 'complaints.assign', 'complaints.resolve',
    'reports.read', 'reports.export', 'users.manage', 'roles.manage',
    'system.config', 'system.backup', 'audit.read', 'departments.manage',
    'academics.read', 'academics.manage', 'admission.read', 'admission.manage',
    'timetable.read', 'timetable.manage', 'hostel.read', 'hostel.manage',
    'transport.read', 'transport.manage', 'canteen.read', 'canteen.manage',
    'mess.read', 'mess.manage', 'library.read', 'library.manage',
    'placement.read', 'placement.manage', 'scholarship.read', 'scholarship.manage',
    'security.read', 'security.manage', 'laboratory.read', 'laboratory.manage',
    'bonafide.read', 'bonafide.review', 'internship.read', 'internship.manage',
    'documents.read', 'documents.manage', 'notifications.read', 'notifications.manage',
    'cms.read', 'cms.manage', 'chatbot.query', 'calendar.own',
    'analytics.read', 'approvals.review', 'governance.read',
  ],
  management: [
    'student.read', 'faculty.read', 'attendance.read', 'marks.read', 'fees.read',
    'exam.read', 'complaints.read', 'reports.read', 'reports.export', 'audit.read',
    'analytics.read', 'academics.read', 'departments.read', 'budget.read', 'budget.approve',
    'approvals.review', 'governance.read', 'hostel.read', 'transport.read',
    'placement.read', 'scholarship.read', 'notifications.read', 'cms.read',
    'chatbot.query', 'calendar.own',
  ],
  principal: [
    'student.read', 'faculty.read', 'attendance.read', 'marks.read', 'fees.read',
    'exam.read', 'complaints.read', 'complaints.assign', 'complaints.resolve',
    'reports.read', 'reports.export', 'analytics.read', 'academics.read',
    'departments.read', 'admission.read', 'timetable.read', 'timetable.manage',
    'bonafide.read', 'bonafide.review', 'internship.read', 'documents.read',
    'notifications.read', 'notifications.manage', 'cms.read', 'cms.manage',
    'placement.read', 'scholarship.read', 'hostel.read', 'security.read',
    'laboratory.read', 'approvals.review', 'leave.approve', 'chatbot.query', 'calendar.own',
  ],
  admin: [
    'student.read', 'student.create', 'student.update', 'faculty.read', 'faculty.manage',
    'attendance.read', 'marks.read', 'fees.read', 'exam.read',
    'complaints.read', 'complaints.assign', 'complaints.resolve',
    'reports.read', 'reports.export', 'users.manage', 'audit.read', 'analytics.read',
    'academics.read', 'academics.manage', 'departments.read', 'departments.manage',
    'admission.read', 'admission.manage', 'timetable.read', 'timetable.manage',
    'hostel.read', 'hostel.manage', 'transport.read', 'transport.manage',
    'library.read', 'placement.read', 'scholarship.read', 'security.read',
    'laboratory.read', 'laboratory.manage', 'bonafide.read', 'bonafide.review',
    'internship.read', 'internship.manage', 'documents.read', 'documents.manage',
    'notifications.read', 'notifications.manage', 'cms.read', 'cms.manage',
    'chatbot.query', 'calendar.own',
  ],
  hod: [
    'student.read', 'faculty.read', 'attendance.read',
    'marks.read', 'marks.approve', 'marks.reject', 'marks.unlock',
    'exam.read', 'complaints.read', 'complaints.assign', 'complaints.resolve',
    'reports.read', 'reports.export', 'analytics.read', 'academics.read',
    'timetable.read', 'timetable.manage', 'notes.read', 'notes.review',
    'laboratory.read', 'laboratory.manage', 'bonafide.read', 'documents.read',
    'notifications.read', 'notifications.manage', 'leave.approve', 'cms.read',
    'chatbot.query', 'calendar.own',
  ],
  faculty: [
    'student.read', 'attendance.read', 'attendance.create', 'attendance.update',
    'marks.read', 'marks.create', 'marks.update', 'exam.read',
    'complaints.read', 'complaints.resolve', 'reports.read', 'timetable.read',
    'notes.read', 'notes.create', 'notes.review', 'laboratory.read',
    'notifications.read', 'notifications.manage', 'academics.read', 'cms.read',
    'chatbot.query', 'calendar.own',
  ],
  student: [
    'student.read_own', 'attendance.read_own', 'marks.read_own', 'exam.results_read_own',
    'fees.read_own', 'fees.submit_proof', 'timetable.read_own', 'notes.read', 'notes.create',
    'library.read_own', 'hostel.read_own', 'transport.read_own', 'canteen.read_own',
    'placement.read_own', 'placement.apply', 'scholarship.read_own', 'scholarship.apply',
    'complaints.create', 'complaints.read_own', 'bonafide.read_own', 'bonafide.create',
    'internship.read_own', 'security.request_own', 'notifications.read', 'cms.read',
    'academics.read', 'chatbot.query', 'calendar.own',
  ],
  exam_cell: [
    'student.read', 'marks.read', 'marks.update', 'marks.approve', 'marks.reject',
    'exam.read', 'exam.create', 'exam.manage', 'exam.publish',
    'reports.read', 'reports.export', 'academics.read', 'timetable.read',
    'notifications.read', 'notifications.manage', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  accounts: [
    'student.read', 'fees.read', 'fees.create', 'fees.verify', 'fees.manage_structures',
    'fees.refund', 'scholarship.read', 'reports.read', 'reports.export', 'documents.read',
    'bonafide.read', 'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  scholarship: [
    'student.read', 'scholarship.read', 'scholarship.manage', 'fees.read',
    'bonafide.read', 'bonafide.review', 'reports.read', 'reports.export',
    'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  library: [
    'student.read', 'library.read', 'library.manage', 'reports.read', 'reports.export',
    'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  placement: [
    'student.read', 'placement.read', 'placement.manage', 'internship.read', 'internship.manage',
    'bonafide.read', 'bonafide.review', 'reports.read', 'reports.export',
    'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  transport: [
    'student.read', 'transport.read', 'transport.manage', 'reports.read', 'reports.export',
    'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  hostel: [
    'student.read', 'hostel.read', 'hostel.manage', 'hostel.gate_passes', 'mess.read',
    'complaints.read', 'complaints.assign', 'complaints.resolve', 'security.approve_pass',
    'reports.read', 'reports.export', 'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  warden: [
    'student.read', 'hostel.read', 'hostel.manage', 'hostel.gate_passes', 'mess.read',
    'complaints.read', 'complaints.assign', 'complaints.resolve', 'security.approve_pass',
    'reports.read', 'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  canteen: [
    'canteen.read', 'canteen.manage', 'mess.read', 'reports.read',
    'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  mess_manager: [
    'mess.read', 'mess.manage', 'canteen.read', 'complaints.read', 'complaints.resolve',
    'reports.read', 'reports.export', 'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  admissions: [
    'admission.read', 'admission.manage', 'student.read', 'student.create',
    'reports.read', 'reports.export', 'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  staff: [
    'laboratory.read', 'laboratory.manage', 'complaints.read', 'complaints.resolve',
    'reports.read', 'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  maintenance: [
    'complaints.read', 'complaints.resolve', 'laboratory.read', 'hostel.read',
    'reports.read', 'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
  non_teaching: [
    'notifications.read', 'cms.read', 'reports.read', 'chatbot.query', 'calendar.own',
  ],
  security: [
    'security.read', 'security.scan', 'security.manage_visitors', 'security.report_incident',
    'notifications.read', 'cms.read', 'chatbot.query', 'calendar.own',
  ],
};

export function normalizeRoleKey(role) {
  if (!role) return '';
  const cleaned = String(role).toLowerCase().replace(/[\s-]+/g, '_').trim();
  if (cleaned === 'superadmin') return 'super_admin';
  if (cleaned === 'director') return 'principal';
  if (cleaned === 'hostel_admin') return 'hostel';
  if (cleaned === 'security_guard' || cleaned === 'guard') return 'security';
  if (cleaned === 'mess') return 'mess_manager';
  if (cleaned === 'lab_staff' || cleaned === 'lab_assistant' || cleaned === 'lab_incharge' || cleaned === 'technician') {
    return 'staff';
  }
  return cleaned;
}

export function hasRole(account, allowedRoles = []) {
  if (!account?.role || !Array.isArray(allowedRoles) || allowedRoles.length === 0) return false;
  const userRole = normalizeRoleKey(account.roleEnum || account.role);
  return allowedRoles.some((r) => normalizeRoleKey(r) === userRole);
}

export function hasPermission(account, permission) {
  if (!account || !permission) return false;
  const required = String(permission).trim().toLowerCase();

  // Check explicit server-returned permissions (never accept wildcard '*')
  const explicit = Array.isArray(account.permissions) ? account.permissions : [];
  if (explicit.some((p) => p !== '*' && String(p).trim().toLowerCase() === required)) {
    return true;
  }

  const roleKey = normalizeRoleKey(account.roleEnum || account.role);
  const rolePerms = ROLE_PERMISSIONS[roleKey] || [];
  return rolePerms.includes(required);
}

export function hasAnyPermission(account, permissions = []) {
  if (!Array.isArray(permissions) || permissions.length === 0) return true;
  return permissions.some((p) => hasPermission(account, p));
}

export function filterMenuByPermissions(sections = [], account) {
  if (!Array.isArray(sections)) return [];
  return sections
    .map((section) => ({
      ...section,
      items: (section.items || []).filter((item) => {
        if (item.requiredRoles && !hasRole(account, item.requiredRoles)) return false;
        if (item.requiredPermissions && !hasAnyPermission(account, item.requiredPermissions)) {
          return false;
        }
        return true;
      }),
    }))
    .filter((section) => section.items.length > 0);
}

