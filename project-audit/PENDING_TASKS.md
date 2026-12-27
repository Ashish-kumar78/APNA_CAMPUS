# APNA CAMPUS — Prioritized Pending Tasks Backlog

**Audit Date:** 22 December 2026  
Every task below maps directly to verified findings in the companion audit documents.

---

## P0 — Critical Blockers (Must Fix Before ANY Real User Access)

| ID | Task | Exact Target File(s) | Dependencies |
|---|---|---|---|
| **P0-1** | Fix `JwtAuthGuard` to fail closed (throw `UnauthorizedException`, remove `x-demo-role`/`x-user-role` and URL-path role synthesis) | `backend/src/auth/jwt-auth.guard.ts` | None |
| **P0-2** | Unify JWT secret, remove all hardcoded JWT/QR fallback strings (fail fast on boot if missing), and make `JwtStrategy.validate()` reject missing/inactive DB users (remove `permissions: ['*']` fallback) | `backend/src/auth/jwt.strategy.ts`, `backend/src/config/env.ts`, `backend/src/chatbot/chatbot.controller.ts`, `backend/src/security/dynamic-qr.service.ts`, `.env.example`, `backend/.env.example`, `render.yaml` | None |
| **P0-3** | Register global `APP_GUARD` (JWT + `RolesGuard`) with explicit `@Public()` allowlist; enforce `@Roles` / ownership checks on all 26 unprotected controllers (prioritize `admin` [52], `canteen` [23 + remove `super_admin` default], `fees` [10], `hostel` [`PUT mess-menu` + 8], `document-workflow` [5], `timetables` [16], `internship` PDF, `bonafide` `resolveStudent()`) | `backend/src/app.module.ts`, `backend/src/**/*controller.ts`, `backend/src/bonafide/bonafide.service.ts` | P0-1, P0-2 |
| **P0-4** | Remove `x-user-role` / `x-demo-role` / `x-user-id` trust in backend and stop sending them from frontend; fix broken `GET /api/auth/me` stacked decorator | `backend/src/auth/auth.controller.ts`, `backend/src/transport/transport.controller.ts`, `backend/src/calendar-notes/calendar-notes.controller.ts`, `frontend/src/services/api.js` | P0-1 |
| **P0-5** | Secure AI Chatbot: add `JwtAuthGuard`, ignore `body.user`, enforce RBAC on DB lookups, remove hardcoded password disclosure, strip PII before Gemini calls, use `systemInstruction`, add fetch timeout, move key to header | `backend/src/chatbot/chatbot.controller.ts`, `backend/src/chatbot/chatbot.service.ts` | P0-1, P0-2 |
| **P0-6** | Remove hardcoded credentials, default passwords, Swagger example passwords, and client-side offline login bypass in `App.jsx`; force password change on first login (`mustChangePassword`) | `frontend/src/App.jsx`, `backend/src/admission/admission.service.ts`, `backend/src/admin/admin.service.ts`, `backend/prisma/seed.ts`, `backend/src/**/*.dto.ts`, `ForgotPasswordModal.jsx`, `AdminPortal.jsx`, `SuperAdminPortal.jsx`, `RegisterStudentWizard.jsx`, `AddNewWardenSection.jsx` | None |
| **P0-7** | Repair Prisma migration chain: guard duplicate columns in `20261029140000`, resolve duplicate `20261101090000` timestamp, add baseline migrations for 62 missing models + 3 `Role` enum values (`SCHOLARSHIP`, `SECURITY`, `MESS_MANAGER`) + `AccountStatus`/missing `User`/`HostelVisitor`/`SecurityIncident` columns, remove `\|\| true` from `render.yaml` | `backend/prisma/migrations/*`, `backend/prisma/schema.prisma`, `render.yaml` | Staging PG DB |
| **P0-8** | Add web security baseline: `helmet`, `@nestjs/throttler`, strict prod CORS, Swagger env gating, reduce body limit (50 MB → 2–5 MB), `forbidNonWhitelisted: true`, sanitize XSS sinks with DOMPurify, replace/upgrade `xlsx` | `backend/src/main.ts`, `frontend/vercel.json`, `vercel.json`, `DocumentStudioSection.jsx`, `MessageComposerModal.jsx`, `SentMessagesSection.jsx`, `ManagementPortal.jsx`, `package.json` | None |
| **P0-9** | Persist Faculty Attendance to PostgreSQL: add `AttendanceSession` + `StudentAttendance` models and write real records in `faculty.service.ts:submitAttendanceSession()` | `backend/prisma/schema.prisma`, `backend/src/faculty/faculty.service.ts`, `backend/src/students/students.service.ts` | P0-7 |
| **P0-10** | Fix Marks Integrity: allowlist `assessment` columns + DTO validation in `updateCellMark()`; filter `getStudentMarks()` by `approvalQueue.status === 'Approved'` | `backend/src/marks/marks.service.ts`, `backend/src/marks/marks.controller.ts` | None |
| **P0-11** | Resolve `EnterpriseModule` vs `TransportModule` 13-route collision & verb mismatch, and fix `backend/backend/data/` CWD path bug | `backend/src/app.module.ts`, `backend/src/enterprise/*`, `backend/src/transport/*`, `backend/src/auth/auth.service.ts` | P0-7 |
| **P0-12** | Implement real automated PostgreSQL backups (Neon PITR + scheduled `pg_dump` to encrypted S3/R2) and replace fake `triggerBackup`/`restoreBackup` stubs | `backend/src/admin/admin.service.ts`, `scripts/` | Infra setup |

---

## P1 — High Priority (Required for GIFT Autonomous Pilot Go-Live)

| ID | Task | Exact Target File(s) |
|---|---|---|
| **P1-1** | Wire Fee Payment Proof Verification UI in `AccountsPortal` / `AccountsModules/*`; remove `mockPaymentProofs` & stop auto-seeding 3 fake proofs in `fees.service.ts` | `frontend/src/components/AccountsPortal.jsx`, `frontend/src/components/AccountsModules/*`, `frontend/src/services/feesApi.js`, `backend/src/fees/fees.service.ts` |
| **P1-2** | Fix Notes Sharing workflow: change `class-notes.service.ts:138` default status `'VERIFIED'` → `'PENDING'`; implement CR role/approval flag or align policy; add missing `/report` & `/missed-classes` endpoints | `backend/src/class-notes/*`, `frontend/src/services/notesApi.js`, `frontend/src/pages/ClassNotesPage.jsx` |
| **P1-3** | Fix Examination Results workflow: build `ExamRegistration`, `HallTicket`, `ResultSheet`, `Transcript` models; wire `ExamCellPortal.jsx:347` to `examsApi.publishExamResults`; connect student `ExaminationPage.jsx` to backend | `backend/prisma/schema.prisma`, `backend/src/exams/*`, `frontend/src/components/ExamCellPortal.jsx`, `frontend/src/pages/ExaminationPage.jsx` |
| **P1-4** | Replace hardcoded KPIs (`deptConfigMap`, `feeDepartments`) in `management.service.ts` with real SQL/Prisma aggregations | `backend/src/management/management.service.ts` |
| **P1-5** | Migrate flat-file JSON stores (`canteen_erp_store.json`, `transport_store.json`, `calendar_notes_store.json`, `user_preferences_store.json`) into PostgreSQL and untrack JSON files from git | `backend/src/canteen/*`, `backend/src/transport/*`, `backend/src/calendar-notes/*`, `backend/src/auth/auth.service.ts` |
| **P1-6** | Fix `labStaffStore.js` 12 relative `fetch('/api/laboratories...')` calls to use `api.js` base URL (fixes Vercel→Render break) | `frontend/src/services/labStaffStore.js` |
| **P1-7** | Build/align 7 missing routes in `api.js` (`admission/*` x5, `hostel/complaints/reassign`, `hostel/complaints/triage`) | `backend/src/admission/*`, `backend/src/hostel/*`, `frontend/src/services/api.js` |
| **P1-8** | Fix 99 TypeScript errors in `frontend/src/components/cctv/*` (`tsconfig.json` `@/*` alias + missing store/type files); secure `attendance_model/server` (unconditional token, drop `?token=`, authenticated audit user, remove plaintext `RECOVERY_KEY.txt` beside data) | `frontend/tsconfig.json`, `frontend/src/components/cctv/*`, `frontend/src/services/cctvService.ts`, `attendance_model/server/*` |
| **P1-9** | Remove `Student` model hardcoded personal/hostel defaults; fix `seed.ts` (idempotent upserts, link `Student.userId`/`Faculty.userId`/`Hod.userId`, fix `Rakesh Das` girls hostel mismatch); remove `bonafide` hardcoded fallback | `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/seed-complaints.ts` |
| **P1-10** | Enable `minify: true` and `React.lazy()` route/portal code splitting in Vite (shrink 17.7 MB bundle → < 500 KB initial chunk!) | `frontend/vite.config.js`, `frontend/src/App.jsx` |
| **P1-11** | Wire real email/SMTP service for account activation & password reset (hash reset tokens in DB, enforce 8+ char password policy, remove `debugToken`, add token revocation/refresh) | `backend/src/auth/auth.service.ts` |
| **P1-12** | Fix `Timetable`: remove draft/canonical fallbacks and hardcoded `tt-cse-2026-autumn` / Windows Python path; replace `Date.now()+Math.random()` temp filenames with `fs.mkdtempSync` | `backend/src/timetables/*`, `frontend/src/components/PublicTimetable.jsx` |
| **P1-13** | Fix SSE `/api/notifications/stream` to avoid `?token=` query string; fix `cms.createNotice` `author`/`publisher` bug; switch `ErrorBoundary.jsx` keys to `collegeflow_token`/`collegeflow_user` | `backend/src/notifications/notifications.controller.ts`, `backend/src/cms/cms.controller.ts`, `frontend/src/components/ErrorBoundary.jsx` |
| **P1-14** | Add structured logging (`pino`/`winston`), APM/error tracking (`Sentry`), real DB-checking `/health` endpoint, and hide raw internal error messages in `AllExceptionsFilter` | `backend/src/common/filters/http-exception.filter.ts`, `backend/src/app.controller.ts`, `backend/src/main.ts` |

---

## P2 — Medium Priority (Full Campus Rollout & Data Integrity)

| ID | Task | Exact Target File(s) |
|---|---|---|
| **P2-1** | Replace `ScholarshipPortal` mock layer (all 9 tabs) with Prisma models + NestJS module + API integration | `backend/prisma/schema.prisma`, `frontend/src/components/ScholarshipPortal.jsx`, `ScholarshipModules/*` |
| **P2-2** | Connect `PlacementPortal` & `InternshipPage` to real backend APIs; add FK `PlacementApplication → PlacementDrive` & `Student` | `frontend/src/components/PlacementPortal.jsx`, `frontend/src/pages/InternshipPage.jsx`, `backend/prisma/schema.prisma` |
| **P2-3** | Build dedicated **Assignment Module** (create, attach, deadlines, student submit, faculty grade) | `backend/src/assignments/*`, `backend/prisma/schema.prisma`, `frontend/src/pages/AcademicsPage.jsx` |
| **P2-4** | Port 10 `/api/campus-connect/*` routes from legacy `server/` into NestJS + Prisma, then retire `d:\campus\server\` | `backend/src/campus-connect/*`, `frontend/src/services/campusConnectStore.js`, `server/` |
| **P2-5** | Add `StaffProfile` model linking all 18 non-teaching/admin roles to `User`; normalize `HostelAllocation` out of `Student`; add missing FKs across 77 isolated models | `backend/prisma/schema.prisma` |
| **P2-6** | Normalize string dates → `DateTime`, float money → `Decimal(12,2)`, add missing `@@index` on 73 models, remove duplicate `@unique`+`@@index` pairs | `backend/prisma/schema.prisma` |
| **P2-7** | Move binary/base64 uploads (`ClassNote.fileData`, `MessageAttachment.data`, complaint/notice images, PDFs) from PostgreSQL/JSON to S3/Cloudflare R2 with MIME/size validation | `backend/src/*`, storage service |
| **P2-8** | Replace `erpStore.js` (3,009 L) and `*Store.js` `localStorage` pseudo-databases with clean React Query / Zustand API caches | `frontend/src/services/*` |
| **P2-9** | Add DTO validation (`class-validator`) to replace all raw `@Body() body: any` handlers (especially `hostel` 34, `enterprise` 19, `timetables` 13, `academics` 12, `fees` 12, `transport` 10) | `backend/src/**/*.controller.ts` |
| **P2-10** | Consolidate 4 complaint tables & 3 notification systems; wire `PrincipalModules/*`, `Communication/*`, `NoticesPage`, `GrievanceRedressalPage`, `IDCardPage`, `FeedbackPage` | `backend/prisma/schema.prisma`, `frontend/src/*` |
| **P2-11** | Fix the 29 failing Vitest test files (configure `vitest.config.js` jsdom vs node scripts, update stale UI assertions); write real Jest `*.spec.ts` unit/e2e tests for NestJS auth, RBAC, marks, attendance, fees | `frontend/vitest.config.js`, `frontend/tests/*`, `backend/src/**/*.spec.ts` |
| **P2-12** | Make remaining 15 large CSS files responsive (`@media` queries) and replace 188 native `alert()` calls with toast/modal components | `frontend/src/**/*.css`, `frontend/src/**/*.jsx` |

---

## P3 — Low Priority (Advanced Modules & Technical Debt Cleanup)

| ID | Task | Exact Target File(s) |
|---|---|---|
| **P3-1** | Build **Digital Evaluation Module** (answer script upload, evaluator assignment, rubrics, annotations, moderation) | New module + `frontend/src/components/DigitalEvaluation/*` |
| **P3-2** | Build **Campus Operations Module** (facilities, non-lab maintenance, energy/waste, assets) | New module + `frontend/src/components/CampusOperations/*` |
| **P3-3** | Build full double-entry **Accounting, Payroll & Vendor Procurement** ledger tables | `backend/prisma/schema.prisma`, `backend/src/fees/*`, `AccountsModules/*` |
| **P3-4** | Add `AiChatSession`/`AiChatMessage`/`KnowledgeDocument` tables for RAG & auditability | `backend/prisma/schema.prisma`, `backend/src/chatbot/*` |
| **P3-5** | Delete stale/duplicate artifacts: root `prisma/schema.prisma`, `frontend/src_collegeflow/`, `index_collegeflow.html`, `vite.config.ts.bak`, `ApnaCampus_App_Firebase_Integrated.jsx`, dead `backend/src/users/`, unused frontend files, duplicate PNG/b64 assets in `frontend/public/` | Repo root, `frontend/`, `backend/` |
| **P3-6** | Fix circular `"apna-campus": "file:.."` self-dependency, remove server deps from `frontend/package.json`, deduplicate `backend/package.json` deps, decompose 4k–6k-line portal monoliths, remove unused `react-router-dom` | `backend/package.json`, `frontend/package.json`, `frontend/src/components/*Portal.jsx` |
| **P3-7** | Tighten `backend/tsconfig.json` (`noImplicitAny: true`) & align docs (`docs/API_CONTRACT.md`, `docs/architecture.md`) away from old "CollegeFlow" branding | `tsconfig.json`, `docs/` |
| **P3-8** | Build CI/CD pipeline (GitHub Actions: `tsc`, `eslint`, Jest, Vitest, `vite build`, `prisma migrate diff` check) | `.github/workflows/` |

