PHASE 1.1 — COMPLETE STUDENT ADMISSION AND
ACCOUNT LIFECYCLE IMPLEMENTATION

Project: APNA CAMPUS
Institution: GIFT Autonomous College, Bhubaneswar

We have completed Phase 0 foundation development.

Current stack:
- React + Vite
- NestJS + TypeScript
- Prisma 5.22.0
- Neon PostgreSQL
- JWT authentication
- Centralized RBAC

Current database:
- 134 application tables
- 147 development users
- 100 students
- 20 faculty
- 5 departments
- 22 roles

OBJECTIVE:

Complete the existing admission and student account
lifecycle from admission registration through
authenticated student dashboard access.

This must be a fully connected end-to-end workflow.

Preserve the existing UI design, architecture,
authentication and security implementations.

Do not redesign unrelated modules.

====================================================
TASK 0 — DEVELOPMENT BASELINE
====================================================

- Read UPDATED_MODULE_STATUS.md.
- Read PHASE_1_IMPLEMENTATION_PLAN.md.
- Read FULL_REGRESSION_RESULTS.md.
- Review existing admission implementation.
- Review student management implementation.
- Review Prisma models and relationships.
- Review student account activation implementation.
- Review applicable RBAC policies.

Separate standalone node:test scripts from Vitest
and execute them through their intended test runner.

Resolve obsolete demo-login test expectations.

Investigate the Prisma DLL lock safely.

Do not remove legitimate tests or weaken assertions.

====================================================
TASK 1 — EXISTING ADMISSION MODULE
====================================================

Inspect and complete the existing admission portal.

Preserve existing pages, forms, styling, navigation
and available functionality.

Ensure supported admission operations include:

- New admission
- Save draft
- Edit application
- Submit application
- Search applications
- Filter applications
- View application details
- Verify documents
- Request corrections
- Approve admission
- Reject admission with reason
- Track admission status
- Export authorized admission records

Connect all implemented actions to backend APIs
and Neon PostgreSQL.

Remove business-data dependencies on localStorage,
hardcoded student records and JSON persistence.

====================================================
TASK 2 — STUDENT REGISTRATION FORM
====================================================

Organize the registration form into logical steps.

A. Personal Information

- Full name
- Date of birth
- Gender
- Blood group where required
- Email
- Mobile number
- Photograph
- Other institution-approved fields

B. Academic Information

- Admission year
- Academic session
- Programme
- Department
- Branch
- Semester
- Section
- Admission type
- Previous academic qualifications

C. Guardian Information

- Guardian name
- Relationship
- Contact number
- Email, if applicable

D. Address Information

- Permanent address
- Correspondence address
- District
- State
- PIN code

E. Additional Services

- Hostel requirement
- Transport requirement
- Scholarship application interest

Collect only institution-required information.

Use existing database models wherever possible.

Implement frontend and backend validation.

Do not hardcode department, programme, semester
or section dropdown options.

Retrieve them from authorized database APIs.

====================================================
TASK 3 — DOCUMENT MANAGEMENT
====================================================

Support institution-approved documents such as:

- Student photograph
- Class 10 marksheet
- Class 12 marksheet
- Transfer certificate
- Migration certificate
- Category certificate when applicable
- Other required admission documents

Implement:

- Secure upload
- File validation
- Authorized preview
- Replace document
- Verification status
- Rejection reason
- Resubmission
- Upload progress

Use existing upload security policies.

Store document metadata in PostgreSQL.

Use a private storage abstraction for actual files.

A protected local development storage directory is
acceptable during development.

Do not publicly expose student documents.

Do not upload real documents to external services.

====================================================
TASK 4 — ADMISSION WORKFLOW
====================================================

Implement a consistent admission state machine using
existing statuses where possible.

Required logical states:

DRAFT
SUBMITTED
UNDER_REVIEW
CORRECTION_REQUIRED
VERIFIED
APPROVED
REJECTED
ENROLLED

Define authorized transitions.

Prevent invalid transitions and duplicate approvals.

Maintain status history with:

- Previous status
- New status
- Authorized actor
- Timestamp
- Reason where applicable

Use existing institutional permissions.

Document any approval hierarchy that requires
confirmation from the college.

====================================================
TASK 5 — STUDENT IDENTIFIER GENERATION
====================================================

Implement configurable unique:

- Application number
- Internal student ID
- Admission number
- Roll number, where applicable

Example internal ID format:

26CSE0001
26CSE0002
26AIML0001

These are illustrative formats only.

Do not assume these are official GIFT or BPUT formats.

Keep university registration numbers separate from
internal college identifiers.

Allow authorized staff to enter the official
university registration number when issued.

Ensure:

- Database-level uniqueness
- Concurrency-safe generation
- No duplicate identifiers
- No identifiers generated using record count alone
- No unnecessary ID changes after admission

====================================================
TASK 6 — AUTOMATIC ACCOUNT CREATION
====================================================

When an authorized admission approval is completed:

Use a Prisma transaction to create or link:

1. Student record
2. User account
3. STUDENT role
4. Department relationship
5. Programme relationship
6. Academic enrollment
7. Guardian information
8. Address information
9. Document relationships
10. Account activation record

Use a single consistent admission workflow.

If a required database operation fails, roll back
the transaction.

Prevent duplicate accounts during repeated requests.

Keep admission approval and account activation
as separate states where appropriate.

Do not create universal or predictable passwords.

====================================================
TASK 7 — STUDENT ACCOUNT ACTIVATION
====================================================

Implement a secure account activation workflow.

Upon successful enrollment:

- Generate a secure single-use activation token.
- Store its protected representation.
- Apply configurable expiration.
- Send an activation link through the configured
  email service.
- Allow the student to create their own password.
- Hash the password using the existing bcrypt setup.
- Activate the account after successful verification.
- Invalidate the used activation token.

Implement:

- Resend activation link
- Expired link handling
- Already activated account handling
- Delivery failure handling
- Restricted activation attempts

Use an email provider abstraction.

If SMTP credentials are unavailable, implement a
development-only local mailbox or test transport.

Do not expose activation tokens in normal logs.
Do not claim real email delivery without testing it.

====================================================
TASK 8 — ADMIN STUDENT MANAGEMENT
====================================================

Complete the authorized student management page.

Include:

- Total students
- Active students
- Pending admissions
- Pending activation
- Inactive students
- Department-wise counts
- Semester-wise counts
- Recently admitted students

Implement:

- Search
- Pagination
- Department filtering
- Semester filtering
- Section filtering
- Student profile view
- Authorized information updates
- Account activation status
- Resend activation
- Authorized account deactivation
- CSV export

Retrieve all statistics from PostgreSQL.

Do not display fabricated counts or placeholder
student records.

Avoid permanent deletion of academic records.

====================================================
TASK 9 — STUDENT PORTAL INTEGRATION
====================================================

After account activation, the student must log in
using their existing account identifier and password.

The student dashboard must display information
belonging to the authenticated student.

Connect:

- Student name
- Student photograph
- Internal student ID
- Registration number when available
- Department
- Programme
- Semester
- Section
- Academic year
- Enrollment status
- Guardian information
- Address
- Approved document information

For incomplete modules such as marks, attendance,
fees and examinations, display genuine available data
or an appropriate empty state.

Do not fabricate:

- CGPA
- Attendance percentages
- Marks
- Fee balances
- Examination results
- Hostel allocations

Remove mock student fallbacks and shared student
profile state.

====================================================
TASK 10 — CROSS-PORTAL INTEGRATION
====================================================

Verify that a newly enrolled student becomes visible
in the appropriate authorized portals.

Admission Portal:
- Enrollment completed

Admin Portal:
- New student record

HOD Portal:
- Student appears in the assigned department

Faculty Portal:
- Student appears in authorized assigned classes
  after academic enrollment

Student Portal:
- Personal account and profile become available
  following activation

Management Portal:
- Aggregate student count updates

Use centralized database records.

Do not create duplicate copies of student data for
different portals.

====================================================
TASK 11 — DATABASE SAFETY
====================================================

Use the existing apna_campus_dev database.

Preserve all existing 147 development accounts.

Preserve the existing 134 application tables
and historical migration archive.

If additional schema changes are necessary:

- Explain why existing models are insufficient.
- Generate a reviewed additive migration.
- Test it against an isolated database.
- Verify existing data preservation.
- Document rollback steps.

Do not execute destructive migrations.

Do not reset or reseed the existing database.

Do not modify neondb.

====================================================
TASK 12 — AUTOMATED AND BROWSER TESTING
====================================================

Create and execute integration tests covering:

1. Admission draft creation.
2. Valid application submission.
3. Invalid form validation.
4. Duplicate application prevention.
5. Duplicate email prevention.
6. Duplicate student ID prevention.
7. Concurrent admission approval.
8. Document upload.
9. Document rejection and resubmission.
10. Admission approval.
11. Unauthorized approval rejection.
12. Student account creation.
13. Enrollment transaction rollback.
14. Activation link generation.
15. Expired activation token.
16. Single-use activation token.
17. Student password creation.
18. Student login.
19. Correct student profile retrieval.
20. Student profile isolation.
21. Department-specific HOD access.
22. Faculty assignment restrictions.
23. Student record persistence after server restart.
24. Dashboard count updates.
25. Logout and login using different accounts.

Use synthetic test students only.

Perform actual browser-based end-to-end testing
where available.

Test the following complete scenario:

Admin logs in
→ Creates a new admission
→ Submits student details
→ Verifies documents
→ Approves admission
→ Student account is created
→ Student activates account
→ Student logs in
→ Correct student dashboard appears
→ Admin and HOD can see the enrolled student
→ Backend restarts
→ Student information remains available

Use a dedicated test fixture and prevent pollution
of normal development records.

====================================================
TASK 13 — REGRESSION AND BUILD TESTS
====================================================

Execute:

- Backend TypeScript checks
- Frontend TypeScript checks
- Backend production build
- Frontend production build
- Authentication tests
- RBAC tests
- Chatbot tests
- Application security tests
- Admission integration tests
- Full frontend test suite
- Relevant standalone node:test suites

Report passed, failed, skipped and unverified
tests separately.

====================================================
TASK 14 — FINAL REPORT
====================================================

Create:

project-audit/PHASE_1_1_REPORT.md
project-audit/ADMISSION_WORKFLOW.md
project-audit/STUDENT_LIFECYCLE.md
project-audit/ADMISSION_API_CONTRACT.md
project-audit/ADMISSION_TEST_RESULTS.md

Return the following directly in chat:

- Previous admission completion percentage
- Updated admission completion percentage
- Previous student module completion percentage
- Updated student module completion percentage
- Files modified
- Database changes
- APIs implemented
- Mock data removed
- End-to-end workflow results
- Browser test results
- Successful tests
- Failed tests
- Remaining limitations
- Required manual configuration

IMPORTANT RULES:

- Implement actual functionality.
- Do not stop after generating a plan.
- Preserve existing UI and branding.
- Do not create duplicate portals.
- Do not introduce another framework.
- Do not use mock production responses.
- Do not hide test failures.
- Do not weaken authentication.
- Do not expose credentials.
- Do not deploy publicly.
- Do not push to GitHub.
- Do not start Phase 1.2 automatically.

Complete Phase 1.1 in manageable implementation
batches and verify each batch.# APNA CAMPUS — RBAC & Security Test Results (Phase 0.2)

**Date:** 22 December 2026  
**Execution Mode:** Isolated mocked Prisma records (zero live Neon PostgreSQL writes)

---

## 1. Backend RBAC Suite (`backend/test_rbac_phase02.ts`)
**Result: 16 passed, 0 failed (exit code 0)**

| # | Test Case | Expected | Actual |
|---|---|---|---|
| 1 | All 22 Prisma `Role` enum values present in `rolePolicies` (incl. `SCHOLARSHIP`) & zero `'*'` | All 22 present, no wildcards | **PASS** |
| 2 | Least-privilege matrix (`ADMIN` lacks `roles.manage`/`system.config`; `ACCOUNTS` lacks `marks.*`; `FACULTY` lacks `marks.approve`; `SECURITY` lacks `security.approve_pass`) | Exact least-privilege flags | **PASS** |
| 3 | `PermissionsGuard` ignores wildcard `'*'` in DB `user.permissions` | HTTP `403 ForbiddenException` | **PASS** |
| 4 | `STUDENT` sees only own **HOD-approved** marks; blocked (`403`) on other students' roll numbers | Unapproved filtered; cross-student `403` | **PASS** |
| 5 | `MarksService.updateCellMark` blocks arbitrary column injection (`totalMarks`) & invalid score (`150`) | `BadRequestException` | **PASS** |
| 6 | Separation of duties (`canApproveMarksSubmission`) blocks faculty & self-approving HOD | `false` for self / faculty; `true` for HOD on faculty work | **PASS** |
| 7 | Fail-closed department scoping (`HOD`/`FACULTY` cross-dept or missing `department`) | HTTP `403 ForbiddenException` | **PASS** |
| 8 | `WARDEN` hostel isolation (`checkScope` mismatched or missing `hostelName`) | `false` (denied) | **PASS** |
| 9 | `ACCOUNTS` attempting `MarksController.updateCell` | HTTP `403` on both `RolesGuard` & `PermissionsGuard` | **PASS** |
| 10 | Restricted exports (`ReportsController`) deny `STUDENT`, `SECURITY`, `CANTEEN` | HTTP `403`; `HOD` allowed | **PASS** |
| 11 | Unauthenticated calls to `JwtAuthGuard`, `RolesGuard`, `PermissionsGuard` | HTTP `401 UnauthorizedException` | **PASS** |
| 12 | `BonafideService.resolveStudent` with unlinked user (cross-student fallback removed) | HTTP `403 ForbiddenException` | **PASS** |
| 13 | `Canteen`, `Fees`, `DocumentWorkflow`, `Chatbot` enforce explicit decorators | Metadata & `403` verified | **PASS** |
| 14 | `AdminController.getActor` with missing `req.user` (no fake `SUPER_ADMIN`) | HTTP `401 UnauthorizedException` | **PASS** |
| 15 | `AuditLoggerService` redacts `password`, `passwordHash`, `resetToken`, `apiKey`, `jwt`, `secret` | `[REDACTED]` stored in `newValue` | **PASS** |
| 16 | `AppModule` registers `JwtAuthGuard`, `RolesGuard`, `PermissionsGuard` globally via `APP_GUARD` | All 3 registered | **PASS** |

---

## 2. Backend Phase 0.1 Auth Regression Suite (`backend/test_auth_phase01.ts`)
**Result: 17 passed, 0 failed (exit code 0)**  
All 17 auth core hardening tests (valid/invalid/expired JWT, disabled/deleted/missing DB user, uniform errors, header-spoofing rejection, secret enforcement, password reset single-use, 9-role login compatibility) continue to pass cleanly.

---

## 3. Frontend Test Suites (Vitest)
**Result: 41 passed, 0 failed across 4 test files**

| Test File | Passed | Failed | Notes |
|---|---:|---:|---|
| `frontend/tests/securityRoleAuthRoutingStep1.test.mjs` | **10** | 0 | **Both Phase 0.1 failures resolved** (`menuConfig.security.js` updated with existing `overview`/`profile` tabs; obsolete hardcoded `'SEC-101'` assertion updated to assert removal!) |
| `frontend/tests/authPhase01.test.mjs` | **5** | 0 | Fixed `path.resolve(__dirname, ...)` test path |
| `frontend/tests/rbacPhase02.test.mjs` | **5** | 0 | Verifies 22-role matrix, no wildcards, least-privilege, sidebar filtering, HTTP `403` event, `AccessDeniedPage` wiring |
| `frontend/tests/faculty.test.js` | **21** | 0 | No regressions |

---

## 4. Build & TypeCheck Verification
- **Backend Production Build (`tsc -p backend/tsconfig.build.json`):** **PASS (0 errors)**
- **Frontend Syntax Transform (`esbuild.transformSync` on all 5 edited files):** **PASS (0 errors)**
- **Backend `tsc --noEmit` & Frontend `vite build`:** See [PHASE_0_2_REPORT.md](./PHASE_0_2_REPORT.md) for final status of background check & sandbox behavior.
- **Pre-existing Frontend TS Errors:** **99 errors** — all isolated in `src/components/cctv/*`, `recordingService.ts`, `vlaserService.ts` (unchanged from baseline audit; 0 errors in Phase 0.2 files).

