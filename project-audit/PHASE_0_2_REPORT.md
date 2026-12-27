# APNA CAMPUS — Phase 0.2 Report: Centralized Role-Based Access Control (RBAC)

**Date:** 22 December 2026  
**Target Institution:** GIFT Autonomous, Bhubaneswar  
**Phase 0.1 Preservation:** All authentication hardening fixes preserved and verified (**17 / 17 regression tests passing**).  
**Database / Git / Deploy Safety:** Zero live Neon DB mutations, zero migrations/seeds/resets, zero pushes, zero deployments.

---

## 1. Key Metrics

| Metric | Value |
|---|---|
| **Total Roles Identified** | **22** Prisma `Role` enum values *(plus `warden` / `hostel_admin` aliases)* |
| **Total Controllers Identified** | **30** |
| **Total Endpoints Identified** | **731** *(incl. `@Sse('stream')`)* |
| **Protected Endpoints (Global JWT `401`)** | **706** *(100% of non-public endpoints)* |
| **Explicitly `@Public()` Endpoints** | **25** *(3.4%)* |
| **Declarative `@Roles` Decorated Endpoints** | **243** *(+ inline checks across remaining controllers)* |
| **Declarative `@Permissions` Decorated Endpoints** | **49** *(incl. class-level `reports.read` on 7 report routes)* |
| **Global Auth/AuthZ Coverage** | **100%** of non-public endpoints enforce JWT (`401`); **34.4%** have declarative `@Roles` metadata (remaining inline checks listed in [ENDPOINT_AUTHORIZATION_COVERAGE.md](./ENDPOINT_AUTHORIZATION_COVERAGE.md)) |
| **Automated Tests Passed / Failed** | **74 / 74 passed, 0 failed** *(Backend RBAC 16/16 + Auth 17/17 + Frontend 41/41)* |

---

## 2. Step 1 — Phase 0.1 Verification Gaps Closed

1. **`frontend/src/config/menuConfig/menuConfig.security.js`:** `SecurityPortal.jsx` already implemented `activeTab === 'overview'` (L1511) and `activeTab === 'profile'` (L3904), but both were missing from `menuConfig.security.js`. Added `overview` (`OVERVIEW`) and `profile` (`ACCOUNT` — 4th section) to match actual portal functionality.
2. **`frontend/tests/securityRoleAuthRoutingStep1.test.mjs`:** Updated obsolete test #5 (which expected removed hardcoded `'SEC-101'` / `'Dillip Kumar Pradhan'` credentials in `App.jsx`) to verify routing exists **and** assert hardcoded credentials are absent. Result: **10 / 10 PASS**!
3. **`frontend/tests/authPhase01.test.mjs`:** Fixed `path.resolve(__dirname, '../src/App.jsx')` path resolution. Result: **5 / 5 PASS**!
4. **Pre-existing Frontend TS Errors (99):** Confirmed unchanged and completely isolated in `src/components/cctv/*`, `src/services/recordingService.ts`, and `src/services/vlaserService.ts` (0 errors introduced by Phase 0.1 or Phase 0.2).
5. **Frontend `vite build` Retry:** Stalled at `transforming...` inside the Windows sandbox (pre-existing sandbox limitation). All 5 modified frontend files verified cleanly via `esbuild.transformSync` (0 errors). Please run `npm --prefix frontend run build` in a standard terminal to confirm final bundle output.

---

## 3. Centralized Authorization & Key Fixes Implemented

- **Global `APP_GUARD` Pipeline ([app.module.ts](file:///d:/campus/backend/src/app.module.ts)):**
  1. `JwtAuthGuard` (HTTP `401` unless `@Public()`)
  2. `RolesGuard` (HTTP `403` on `@Roles(...)` mismatch; clean `WARDEN`↔`HOSTEL` equivalence)
  3. `PermissionsGuard` (HTTP `403` on `@Permissions(...)` mismatch; ignores wildcard `'*'` in DB arrays)
- **Centralized Policy Matrix ([rbac.ts](file:///d:/campus/backend/src/rbac/rbac.ts)):**
  - Standardized canonical `<domain>.<action>` permissions + backward-compatible `PERMISSION_ALIASES`.
  - Added missing **`SCHOLARSHIP`** role policy (all 22 Prisma roles now covered).
  - Removed automatic wildcard bypass for `SUPER_ADMIN`.
  - Restricted `ADMIN` (no `roles.manage`, `system.config`, or `system.backup`), `ACCOUNTS` (zero `marks.*`/`exam.*` writes), `FACULTY` (no `marks.approve`), and `SECURITY` (no `security.approve_pass`).
  - Made `checkScope()` **fail closed** (denies missing `department`, `hostelName`, or `ownerId`).
  - Added `canApproveMarksSubmission()` enforcing separation of duties.
- **Record-Level & High-Risk Controller Hardening:**
  - `admin.controller.ts` (82 routes): class-level `@Roles`, removed fabricated `SUPER_ADMIN` fallback in `getActor()`, restricted `role`/`backups`/`settings` to `SUPER_ADMIN` only, audited sensitive mutations.
  - `canteen.controller.ts` (29 routes): class-level `@Roles`, eliminated 23 unguarded routes and the `super_admin` default on `hostellers/fee-status`.
  - `chatbot.controller.ts` + `chatbot.service.ts`: `POST /chatbot/query` now requires JWT + `chatbot.query`, ignores `body.user`, removes hardcoded `'Student@2026'` disclosure & fake `'Ashish Mohapatra'` fallback.
  - `marks.controller.ts` + `marks.service.ts`: `@Roles`/`@Permissions` (blocks `ACCOUNTS`), allowlisted assessment fields (fixed arbitrary column injection), filtered student marks to **HOD-approved only**, separation of duties + audit logging.
  - `students.controller.ts`: fail-closed department scoping for `HOD`/`FACULTY`, `@Roles`/`@Permissions` on `create`/`delete`.
  - `fees.controller.ts`: `@Roles`/`@Permissions` on dashboard/verifications/approve/reject, forced student `payment-proof` to own identity, audited approve/reject.
  - `hod.controller.ts`: class-level `@Roles` + fail-closed department scope on `getDashboard`.
  - `document-workflow.controller.ts`: `@Roles`/`@Permissions`, fixed `@Param('id')`, blocked spoofing `ownerUserId`/`status`/`accessPolicy`.
  - `bonafide.controller.ts` + `bonafide.service.ts`: `@Public()` on verify, `@Roles` on `queue`, removed cross-student roll `'2401432265'` / `findFirst()` fallback.
  - `internship.controller.ts`: `@Public()` on verify, JWT + ownership check on `id-cards/:id/pdf`.
  - `hostel.controller.ts`: `@Roles` on `PUT mess-menu`.
  - `faculty.controller.ts`, `management.controller.ts`, `principal.controller.ts`, `reports.controller.ts`: class-level `@Roles` (+ `governance.read` / `reports.read`).
  - `app.controller.ts`, `admission.controller.ts`, `complaints.controller.ts`, `cms.controller.ts`, `notifications.controller.ts`: explicit `@Public()` allowlist.
- **Audit Logging ([audit-logger.service.ts](file:///d:/campus/backend/src/common/audit-logger.service.ts)):** Global `AuditLoggerService` (exported via `PrismaModule`) writes to existing `AuditLog` table with automatic redaction (`[REDACTED]`) for passwords, hashes, tokens, JWTs, secrets, API keys, Aadhaar, and PAN.
- **Frontend RBAC ([rbac.js](file:///d:/campus/frontend/src/utils/rbac.js), [AccessDeniedPage.jsx](file:///d:/campus/frontend/src/components/Common/AccessDeniedPage.jsx)):** Reusable `hasRole`, `hasPermission`, `hasAnyPermission`, `filterMenuByPermissions`; global HTTP `403` handler in `api.js` dispatching `apna-campus:forbidden` rendered via `AccessDeniedPage` in `App.jsx`.

---

## 4. Files Modified & Created

**Created:**
- [audit-logger.service.ts](file:///d:/campus/backend/src/common/audit-logger.service.ts)
- [test_rbac_phase02.ts](file:///d:/campus/backend/test_rbac_phase02.ts)
- [rbac.js](file:///d:/campus/frontend/src/utils/rbac.js)
- [AccessDeniedPage.jsx](file:///d:/campus/frontend/src/components/Common/AccessDeniedPage.jsx)
- [rbacPhase02.test.mjs](file:///d:/campus/frontend/tests/rbacPhase02.test.mjs)
- [PHASE_0_2_REPORT.md](file:///d:/campus/project-audit/PHASE_0_2_REPORT.md)
- [ROLE_PERMISSION_MATRIX.md](file:///d:/campus/project-audit/ROLE_PERMISSION_MATRIX.md)
- [ENDPOINT_AUTHORIZATION_COVERAGE.md](file:///d:/campus/project-audit/ENDPOINT_AUTHORIZATION_COVERAGE.md)
- [RBAC_TEST_RESULTS.md](file:///d:/campus/project-audit/RBAC_TEST_RESULTS.md)

**Modified:**
- Backend: `app.module.ts`, `app.controller.ts`, `prisma/prisma.module.ts`, `rbac/rbac.ts`, `auth/roles.guard.ts`, `auth/permissions.guard.ts`, `admin/admin.controller.ts`, `admission/admission.controller.ts`, `bonafide/bonafide.controller.ts`, `bonafide/bonafide.service.ts`, `canteen/canteen.controller.ts`, `chatbot/chatbot.controller.ts`, `chatbot/chatbot.service.ts`, `cms/cms.controller.ts`, `complaints/complaints.controller.ts`, `document-workflow/document-workflow.controller.ts`, `faculty/faculty.controller.ts`, `fees/fees.controller.ts`, `hod/hod.controller.ts`, `hostel/hostel.controller.ts`, `internship/internship.controller.ts`, `management/management.controller.ts`, `marks/marks.controller.ts`, `marks/marks.service.ts`, `notifications/notifications.controller.ts`, `principal/principal.controller.ts`, `reports/reports.controller.ts`, `students/students.controller.ts`
- Frontend: `src/services/api.js`, `src/App.jsx`, `src/config/menuConfig/menuConfig.security.js`, `tests/securityRoleAuthRoutingStep1.test.mjs`, `tests/authPhase01.test.mjs`

---

## 5. Build & Test Verification Summary

- `npx --prefix backend tsc -p backend/tsconfig.json --noEmit`: **PASS (0 errors)**
- `npx --prefix backend tsc -p backend/tsconfig.build.json`: **PASS (0 errors)**
- `backend/test_rbac_phase02.ts`: **16 / 16 PASS**
- `backend/test_auth_phase01.ts`: **17 / 17 PASS**
- `frontend/tests/` (4 suites): **41 / 41 PASS** (`securityRoleAuthRoutingStep1` 10/10, `authPhase01` 5/5, `rbacPhase02` 5/5, `faculty` 21/21)
- Frontend `esbuild.transformSync` (5 modified files): **PASS (0 errors)**
- Frontend `tsc --noEmit`: **99 pre-existing errors** (in `cctv/*`, `recordingService.ts`, `vlaserService.ts` — unchanged)
- Frontend `vite build`: **Unverified** (sandbox hang on `transforming...` — verify in local shell)

---

## 6. Remaining Authorization Gaps & Schema Changes Needed for Later Phases

1. **Schema additions for future DB migration phase** *(NOT applied to Neon DB)*:
   - `StaffProfile` model (with `assignedHostel`, `assignedDepartment`, `employeeId`, `userId` FK) for strict database-level hostel/unit isolation of wardens, guards, mess managers, and non-teaching staff.
   - `ApprovalQueue.submittedByUserId` column to enforce separation of duties directly against the DB submitter identity on marks approval.
   - Dedicated `CLASS_REP` role/flag on `Student` if GIFT Autonomous authorizes CRs to approve peer notes.
2. **Convert remaining inline role checks to declarative `@Roles`/`@Permissions`:** `enterprise` (74 routes), `hostel` (115 remaining routes), `transport` (73 routes), `timetables` (39 routes), `academics` (25 routes), `fees` (27 remaining routes), `exams` (16 routes), `notifications` (21 remaining routes).
3. **Chatbot PII redaction & Gemini prompt separation (`P0-5` remainder):** Strip student/faculty PII before sending context to external Google Gemini API and use `systemInstruction`.
4. **Apply `filterMenuByPermissions` across remaining portals' sidebars** incrementally as each portal migrates off `localStorage` data.
5. **Business permissions requiring GIFT Autonomous sign-off:** See [ROLE_PERMISSION_MATRIX.md](./ROLE_PERMISSION_MATRIX.md#4-business-permissions-requiring-gift-autonomous-institutional-approval).

*(Stopping cleanly after Phase 0.2 as requested — Phase 0.3 has NOT been started.)*

