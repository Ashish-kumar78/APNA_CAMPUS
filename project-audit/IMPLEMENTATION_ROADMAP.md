# APNA CAMPUS — GIFT Autonomous Production Implementation Roadmap

**Audit Date:** 22 December 2026  
**Target:** Transform the BPUT Hackathon-winning prototype (currently **44.5%** production-ready) into a secure, audited, multi-portal College Management System for **GIFT Autonomous, Bhubaneswar**.  
**Approach:** Incremental hardening — **no rebuild from scratch, preserve existing UI/UX, keep React + NestJS + Neon PostgreSQL + Prisma stack.**

---

## Phased Rollout Timeline (Estimated ~16–20 Weeks w/ 2–3 Full-Stack Engineers)

```text
Phase 0 (Weeks 1–2):  Security Emergency & DB Migration Stabilization  [BLOCKS ALL LAUNCH]
Phase 1 (Weeks 3–5):  Core Academic & Finance Workflow Integrity       [PILOT READY]
Phase 2 (Weeks 6–9):  Eliminate JSON/localStorage & Split-Brain Data   [DEPT ROLLOUT]
Phase 3 (Weeks 10–14): Missing ERP Modules & AI/CCTV Hardening         [CAMPUS ROLLOUT]
Phase 4 (Weeks 15–18): Performance, Observability, Tests & Go-Live     [FULL PRODUCTION]
```

---

## Phase 0 — Security Emergency & Database Stabilization *(Weeks 1–2)*
**Goal:** Close every P0 authentication bypass, data leak, and migration crash before connecting any real GIFT student or faculty data.

- Fix `JwtAuthGuard` to **fail closed** (P0-1)
- Unify JWT/QR secrets, enforce env startup validation, stop `JwtStrategy` accepting inactive/missing users with `['*']` (P0-2)
- Register global `APP_GUARD` + `@Public()` + enforce `@Roles` across all 26 unprotected controllers (P0-3)
- Remove `x-user-role`/`x-demo-role`/`x-user-id` spoofing in backend & `api.js`; fix `/api/auth/me` (P0-4)
- Lock down `/api/chatbot/query` (auth, RBAC, remove password leak, strip PII, `systemInstruction`) (P0-5)
- Purge hardcoded credentials, offline demo login bypass, and default passwords (P0-6)
- Fix Prisma migrations (`20261029140000`, `20261101090000`, baseline for 62 missing tables + 3 `Role` enum values + missing cols), remove `|| true` from `render.yaml`, align Neon PG config (P0-7)
- Add `helmet`, `@nestjs/throttler`, strict prod CORS, Swagger gating, 2–5 MB body limit, DOMPurify XSS sanitization, replace `xlsx` (P0-8)
- Set up real automated Neon PostgreSQL backups & restore drill (P0-12)

**Exit Criteria:** Unauthenticated requests return `401`; wrong-role requests return `403`; fresh staging DB runs `prisma migrate deploy` with exit code `0` and matches `schema.prisma`; automated backup restore verified.

---

## Phase 1 — Core Academic & Finance Workflow Integrity *(Weeks 3–5)*
**Goal:** Make all core daily GIFT Autonomous workflows 100% reliable end-to-end against PostgreSQL (minimum viable pilot with 1 department, e.g. CSE).

- Persist **Attendance** sessions/records in PostgreSQL (`AttendanceSession` + `StudentAttendance`) (P0-9)
- Fix **Marks** arbitrary field injection & enforce HOD-approval filter on student view (P0-10)
- Resolve **`EnterpriseModule` vs `TransportModule` 13-route collision** & `backend/backend/data/` path bug (P0-11)
- Complete **Fee Proof Verification UI** in `AccountsPortal` & remove fake proof seeding (P1-1)
- Fix **Notes Sharing** (`'PENDING'` default + CR approval/policy + missing routes) (P1-2)
- Wire **Examination** publish/view end-to-end with real result/hall-ticket tables (P1-3)
- Replace hardcoded KPIs in **Management** with live DB queries (P1-4)
- Fix `labStaffStore.js` relative URLs for Vercel→Render compatibility (P1-6)
- Align **Admission** 5 missing routes & remove `isActivated: true` contradiction (P1-7)
- Strip hardcoded defaults from `Student` schema & fix idempotent `seed.ts` (P1-9)
- Wire real SMTP/email for activation & password reset (hash tokens, 8+ char password policy) (P1-11)

**Exit Criteria:** All 9 cross-portal workflows pass automated end-to-end tests on staging PostgreSQL with zero `localStorage` fallback required.

---

## Phase 2 — Eliminate Flat-File JSON, `localStorage` DBs & Add Normalization *(Weeks 6–9)*
**Goal:** Single source of truth in Neon PostgreSQL across all operational departments.

- Migrate `canteen_erp_store.json`, `transport_store.json`, `calendar_notes_store.json`, `user_preferences_store.json` → PostgreSQL; untrack from git (P1-5)
- Add `StaffProfile` model, `HostelAllocation` table, FKs on all 77 isolated models, and `@@index` on 73 unindexed models (P2-5, P2-6)
- Migrate string dates → `DateTime` and float money → `Decimal(12,2)` (P2-6)
- Move base64/`Bytes` uploads (`ClassNote`, `MessageAttachment`, complaints, notices) to S3 / Cloudflare R2 (P2-7)
- Port `/api/campus-connect/*` into NestJS and retire legacy `d:\campus\server\` (P2-4)
- Add DTO validation (`class-validator`) replacing raw `@Body() body: any` across controllers (P2-9)
- Refactor `erpStore.js` & `*Store.js` off `localStorage` pseudo-DBs to API-driven caching (P2-8)
- Fix `Timetable` hardcoded ID/Python path/draft fallbacks & SSE `?token=` leak & `ErrorBoundary` key mismatch (P1-12, P1-13)

**Exit Criteria:** Zero backend JSON persistence; zero `localStorage` business records (UI prefs & auth token only); strict foreign keys across core domains.

---

## Phase 3 — Complete Missing/Mock Modules & AI/CCTV Integration *(Weeks 10–14)*
**Goal:** Replace every remaining mock-only portal with full production modules.

- **Scholarship Module** (schemes, applications, disbursements, appeals) — wire all 9 tabs (P2-1)
- **Placement & Internship** — wire `PlacementPortal`, `InternshipPage`, `IDCardPage` to backend (P2-2)
- **Assignment Module** — full CRUD, submissions, grading (P2-3)
- **Fix `cctv/*` TypeScript errors (99 errors)** & harden `attendance_model/server` FastAPI service (token auth, loopback binding, audit user identity, sync recognized events cleanly to NestJS API) (P1-8)
- Consolidate **Complaints** (4 tables → unified model/adapter) & **Notifications** (3 systems); wire `Communication/*`, `PrincipalModules/*`, `NoticesPage`, `GrievanceRedressalPage`, `FeedbackPage` (P2-10)
- Build **Digital Evaluation** (P3-1), **Campus Operations** (P3-2), double-entry **Accounting/Payroll** (P3-3), and **AI Chatbot audit/RAG** tables (P3-4)

**Exit Criteria:** Zero `Mock data based` or `Frontend only` modules left in active navigation; `tsc --noEmit` passes with 0 errors in both `frontend` and `backend`.

---

## Phase 4 — Performance, Testing, Observability & Production Go-Live *(Weeks 15–18)*
**Goal:** Fast, resilient, monitored, maintainable system ready for campus-wide traffic (exam results day, admission rush).

- Enable `build.minify: true` and `React.lazy()` portal/page splitting (cut 17.7 MB bundle → < 500 KB initial JS), optimize `public/` images & remove duplicates (P1-10, P3-5)
- Fix all 29 failing Vitest files (`vitest.config.js` separation) + add Jest unit/e2e test suite for backend auth/RBAC/academics/finance (P2-11)
- Add structured logging (`pino`), error tracking (`Sentry`), real DB `/health` probe, Uptime monitoring (P1-14)
- Fix remaining 15 non-responsive CSS files & replace 188 native `alert()` calls with toast/modal UX (P2-12)
- Clean up repo debt (`prisma/schema.prisma`, `src_collegeflow/`, circular `"apna-campus": "file:.."`, split 4k–6k-line portals) (P3-5, P3-6, P3-7)
- Add GitHub Actions CI/CD pipeline (`tsc`, tests, build, migration drift check) (P3-8)
- Perform penetration test, load test (concurrent exam/attendance peak), UAT with GIFT Autonomous faculty/accounts/admin staff, and phased department cutover

---

## Recommended First Implementation Task

> **Start with `P0-1` + `P0-2` + `P0-4` (Authentication Core Lock-Down)** as a single focused, testable PR before touching any feature module:
> 1. `backend/src/auth/jwt-auth.guard.ts` — fail closed, remove header/path role fabrication.
> 2. `backend/src/auth/jwt.strategy.ts` & `backend/src/config/env.ts` — remove hardcoded JWT fallback secrets, reject missing/inactive DB users, remove `permissions: ['*']` fallback.
> 3. `backend/src/auth/auth.controller.ts` — fix `@Get('me')` stacked decorator bug & stop trusting `x-user-id`.
> 4. `frontend/src/services/api.js` — stop sending spoofable `x-user-role`/`x-demo-role` headers.
> 5. Add unit tests verifying: missing token → `401`, invalid token → `401`, deactivated user → `401`, spoofed `x-user-role: super_admin` → ignored.
>
> *Why first?* Every subsequent fix (RBAC, Chatbot, Attendance, Fees, Migrations) depends on a trustworthy server-side user identity. Until `JwtAuthGuard` fails closed, no other security or workflow guarantee holds.

