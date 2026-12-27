# APNA CAMPUS — Role-Permission Matrix (Phase 0.2)

**Source of Truth:** [backend/src/rbac/rbac.ts](file:///d:/campus/backend/src/rbac/rbac.ts) (mirrored for UX in [frontend/src/utils/rbac.js](file:///d:/campus/frontend/src/utils/rbac.js))  
**Date:** 22 December 2026  
**Roles Identified:** **22 Prisma `Role` enum values** (plus aliases `warden`, `hostel_admin` normalized cleanly)

---

## 1. Core Security Principles

1. **Zero Wildcard Permissions:** No role (including `SUPER_ADMIN`) receives `'*'`. Both `PermissionsGuard` and frontend `hasPermission()` explicitly ignore `'*'` in DB arrays.
2. **Deny by Default:** Global `APP_GUARD` chain requires valid JWT (`401`) → `@Roles` (`403`) → `@Permissions` (`403`).
3. **Fail-Closed Data Scoping:** `checkScope()` denies access whenever `department`, `hostelName`, or `ownerId` is missing for `DEPARTMENT`, `HOSTEL`, or `OWN` scopes.
4. **Separation of Duties:** `FACULTY` cannot approve/reject marks; `canApproveMarksSubmission()` blocks self-approval even for `HOD`.
5. **Least Privilege:**
   - `ADMIN` does **not** hold `roles.manage`, `system.config`, or `system.backup`.
   - `ACCOUNTS` has **zero** `marks.*` or `exam.*` write permissions.
   - `SECURITY` has **zero** `security.approve_pass` permission.
   - `STUDENT` holds strictly self-scoped (`*_own`) read/submit permissions.

---

## 2. Canonical Permission Matrix (Core Operations)

| Role | Scope | `student.*` | `attendance.*` | `marks.*` | `exam.*` | `fees.*` | `complaints.*` | `reports.*` | `users/roles/sys` |
|---|---|---|---|---|---|---|---|---|---|
| **SUPER_ADMIN** | `SYSTEM` | read, create, update, delete | read | read | read | read | read, assign, resolve | read, export | `users.manage`, `roles.manage`, `system.config`, `system.backup`, `audit.read` |
| **MANAGEMENT** | `COLLEGE` | read | read | read | read | read | read | read, export | `audit.read`, `budget.*`, `governance.read` |
| **PRINCIPAL** | `COLLEGE` | read | read | read | read | read | read, assign, resolve | read, export | `approvals.review`, `leave.approve` |
| **ADMIN** | `COLLEGE` | read, create, update | read | read | read | read | read, assign, resolve | read, export | `users.manage`, `audit.read` *(NO `roles.manage`, `system.config`, `system.backup`)* |
| **HOD** | `DEPARTMENT` | read *(dept)* | read *(dept)* | read, **approve**, **reject**, unlock | read | — | read, assign, resolve | read, export | `leave.approve` *(dept)* |
| **FACULTY** | `DEPARTMENT` | read *(dept)* | read, create, update | read, create, update *(no approve)* | read | — | read, resolve | read | — |
| **STUDENT** | `OWN` | `read_own` | `read_own` | `read_own` *(approved only)* | `results_read_own` | `read_own`, `submit_proof` | create, `read_own` | — | — |
| **EXAM_CELL** | `MODULE` | read | — | read, update, approve, reject | read, create, manage, **publish** | — | — | read, export | — |
| **ACCOUNTS** | `MODULE` | read | — | **— (denied)** | **— (denied)** | read, create, **verify**, `manage_structures`, refund | — | read, export | — |
| **SCHOLARSHIP** | `MODULE` | read | — | — | — | read | — | read, export | `scholarship.*`, `bonafide.review` |
| **LIBRARY** | `MODULE` | read | — | — | — | — | — | read, export | `library.*` |
| **PLACEMENT** | `MODULE` | read | — | — | — | — | — | read, export | `placement.*`, `internship.*`, `bonafide.review` |
| **TRANSPORT** | `MODULE` | read | — | — | — | — | — | read, export | `transport.*` |
| **HOSTEL** | `HOSTEL` | read *(hostel)* | — | — | — | — | read, assign, resolve | read, export | `hostel.*`, `security.approve_pass` |
| **WARDEN** | `HOSTEL` | read *(hostel)* | — | — | — | — | read, assign, resolve | read | `hostel.*`, `security.approve_pass` |
| **CANTEEN** | `MODULE` | — | — | — | — | — | — | read | `canteen.*`, `mess.read` |
| **MESS_MANAGER** | `HOSTEL` | — | — | — | — | — | read, resolve | read, export | `mess.*`, `canteen.read` |
| **ADMISSIONS** | `COLLEGE` | read, create | — | — | — | — | — | read, export | `admission.*` |
| **STAFF** | `MODULE` | — | — | — | — | — | read, resolve | read | `laboratory.*` |
| **MAINTENANCE** | `COLLEGE` | — | — | — | — | — | read, resolve | read | `laboratory.read`, `hostel.read` |
| **NON_TEACHING** | `MODULE` | — | — | — | — | — | — | read | `notifications.read`, `cms.read` |
| **SECURITY** | `COLLEGE` | — | — | — | — | — | — | — | `security.read`, `security.scan`, `manage_visitors`, `report_incident` *(NO `approve_pass`)* |

*(All roles except non-interactive systems also hold `notifications.read`, `cms.read`, `chatbot.query`, and `calendar.own`.)*

---

## 3. Legacy Permission Aliases Supported
To maintain compatibility with existing checks while standardizing naming:
- `students.view_all` / `view_department` / `view_assigned` → `student.read`
- `students.view_own` → `student.read_own`
- `attendance.mark` → `attendance.create` | `attendance.edit` → `attendance.update`
- `marks.enter` → `marks.create` | `marks.edit` / `marks.moderate` → `marks.update`
- `fees.verify_proofs` / `fees.approve` → `fees.verify`
- `exams.create` / `exams.schedule` → `exam.create` | `results.publish` → `exam.publish`
- `users.create/edit/disable/activate/reset_password` → `users.manage`
- `roles.create/assign` / `permissions.manage` → `roles.manage`
- `audit.view` → `audit.read` | `reports.view` → `reports.read`

---

## 4. Business Permissions Requiring GIFT Autonomous Institutional Approval

These items are **denied by default** until confirmed by college leadership:
1. Whether **ADMIN** should ever be permitted to trigger/restore database backups or modify RBAC roles (currently restricted to `SUPER_ADMIN`).
2. Whether **PRINCIPAL** should be able to unlock/override HOD-approved marks directly without Exam Cell co-approval.
3. Whether **Class Representatives (CRs)** should receive a dedicated `notes.review` permission for peer-uploaded notes (no CR role exists in Prisma yet).
4. Whether **EXAM_CELL** vs **HOD** holds final authority over internal assessment moderation locks/unlocks.
5. Whether **ADMISSIONS** officers should see post-enrollment student records beyond admission clearance.
6. Multi-hostel warden assignment rules (requires `assignedHostel` column / `StaffProfile` model in DB schema phase).

