# APNA CAMPUS — Comprehensive Production Readiness Audit

**Institution Target:** GIFT Autonomous, Bhubaneswar  
**Audit Date:** 22 December 2026  
**Audit Mode:** Strictly read-only (no application code modified, no database mutations, no migrations/seeds executed, no credentials exposed, no push/deploy)  
**Active Stack:** React 18 + Vite | NestJS 10 + TypeScript | Neon PostgreSQL + Prisma 5.22 | JWT Auth | Python FastAPI (separate `attendance_model/server`) + Google Gemini (`gemini-1.5-flash`) | Vercel (Frontend) + Render (Backend)

---

## 1. Executive Summary

Apna Campus has an **impressive hackathon UI prototype** spanning **20 role portals**, **30 active NestJS feature modules**, **730 HTTP route decorators**, **134 Prisma models**, and a standalone **FastAPI face-recognition service**. However, converting it into a **production-ready ERP for real students, faculty, and finances at GIFT Autonomous** reveals systemic gaps across **authentication/RBAC security**, **database migration integrity**, **cross-portal data persistence**, and **mock/`localStorage` fallbacks**.

### Overall Production Readiness Score: **44.5%** *(Core 28 Modules)* | **45.8%** *(All 33 Modules incl. 5 Extra)*

| Audit Dimension (Weight: 20% each) | Average Score | Key Reason |
|---|---:|---|
| **Frontend UI & Flows** | **63.0%** | Rich multi-portal UI exists, but 188 `alert()` calls, 15 large CSS files without `@media`, 412 `localStorage` refs, and 5 local-only portals/tabs |
| **Backend API & Business Logic** | **49.6%** | 30 NestJS modules exist, but raw `@Body() any` widespread, silent mock/JSON fallbacks, 13 shadowed transport routes, and dead code |
| **End-to-End Integration** | **42.9%** | 3 of 9 critical cross-portal workflows broken or mocked (Attendance persistence, Fee verification UI, Exam results publish/view; Notes CR approval) |
| **Database Schema & Persistence** | **38.6%** | 62/134 models missing from migrations, 2 broken migration SQL files, 77/134 isolated models (no FKs), 4 flat-file JSON stores |
| **Security & Production Readiness** | **28.6%** | **Fail-open `JwtAuthGuard`**, hardcoded fallback JWT/QR secrets, unauthenticated chatbot leaking PII & default password, only 2/28 feature controllers enforce `@Roles`, simulated backups |
| **Overall Composite Score** | **44.5%** | *(Mean of the 5 equally weighted dimensions across 28 requested modules)* |

> **Scoring Methodology:** Each of the 28 requested ERP modules is scored `0–100` on each of the 5 equally weighted dimensions (20% each): **Frontend**, **Backend**, **Database**, **Integration**, and **Security/Production Readiness**. A module is only classified **Completed and verified** if it scores ≥ 85% with verified live FE→BE→DB→RBAC flow and zero critical security/mock gaps. See [MODULE_STATUS.md](./MODULE_STATUS.md) for the complete scored matrix.

---

## 2. Project Structure Analysis

```text
d:\campus\
├── backend/                     # ACTIVE NestJS 10 + TypeScript + Prisma 5.22 API
│   ├── src/                     # 32 *.module.ts (30 imported + PrismaModule + 1 dead UsersModule)
│   │   ├── config/, common/     # env.ts, AllExceptionsFilter (no Helmet/Throttler/Interceptors)
│   │   └── <30 feature dirs>/   # 30 controllers, 37 services, 26 DTO files, 730 route decorators
│   ├── prisma/                  # ACTIVE schema.prisma (134 models, 96.9 KB), 13 migrations, seed.ts
│   ├── data/                    # Flat-file JSON stores (calendar_notes, canteen_erp, user_preferences)
│   ├── backend/data/            # BUG: Double-nested transport_store.json from CWD path bug
│   ├── scripts/                 # seed-bonafide-user.cjs, create-test-superadmin.cjs, migrate-notifications.ts
│   └── test_*.cjs / .ts         # 5 ad-hoc backend scripts (0 *.spec.ts unit/e2e tests in src/)
├── frontend/                    # ACTIVE React 18 + Vite 6 application
│   ├── src/                     # 20 portals, 23 student pages, 49 services, 360+ component files
│   │   ├── components/          # Portal components + cctv/ (copied from attendance_model, TS errors)
│   │   ├── pages/               # Student-facing pages
│   │   ├── services/            # api.js (2,918 L), erpStore.js (3,009 L), ~30 localStorage *Store.js
│   │   ├── marks/               # MarksManagementModule + 848-line marksData.js
│   │   ├── config/menuConfig/   # 19 role-based sidebar configs
│   │   └── data/collegeData.js  # 904-line (64.4 KB) client-side seed database
│   ├── src_collegeflow/         # LEGACY/UNUSED duplicate React-TS app (14 files + index_collegeflow.html)
│   ├── tests/                   # 114 Vitest / Node test files
│   └── dist/                    # Prebuilt artifacts (17.7 MB unminified JS bundle!)
├── attendance_model/            # UNTRACKED cloned repo (Facenox Electron app + FastAPI server)
│   ├── app/                     # Electron + Vite frontend (no node_modules installed)
│   └── server/                  # FastAPI + SQLAlchemy/SQLite + ONNX Runtime (45 pytest files)
├── server/                      # LEGACY/UNUSED Express + Zod mock server (still referenced by campusConnectStore.js)
├── prisma/schema.prisma         # STALE/DUPLICATE Prisma schema (47.1 KB — half the active schema!)
├── docs/                        # Architecture & API docs (partially stale — references CollegeFlow)
├── scripts/                     # setup-dev.ps1, generate-architecture-pdf.mjs
├── render.yaml                  # Render deploy config (provisions Render PG, ignores migration errors)
└── vercel.json / frontend/vercel.json  # SPA rewrites only (no security headers)
```

### Active vs. Unused / Duplicate Artifacts

| Artifact | Status | Issue / Recommendation |
|---|---|---|
| `backend/` | **Active** | Primary NestJS API server |
| `frontend/src/` | **Active** | Primary React + Vite application |
| `server/` | **Unused (Legacy)** | Express mock server with in-memory arrays & weak fallback JWT secret; **HOWEVER**, `frontend/src/services/campusConnectStore.js` still calls 10 `/api/campus-connect/*` routes that ONLY exist here! |
| `prisma/schema.prisma` | **Duplicate / Stale** | 47,128 bytes vs active `backend/prisma/schema.prisma` (96,929 bytes); missing ~60+ newer models |
| `frontend/src_collegeflow/` + `index_collegeflow.html` | **Unused (Legacy)** | 14-file prototype using `react-router-dom` with only 2 roles (`student`, `college_admin`) |
| `frontend/vite.config.ts.bak` | **Stale backup** | Safe to remove during cleanup phase |
| `frontend/src/ApnaCampus_App_Firebase_Integrated.jsx` | **Unused** | Dead legacy Firebase copy |
| `backend/src/users/` | **Dead module** | `UsersModule` (3 hardcoded mock users) is never imported in `AppModule` |
| `backend/backend/data/transport_store.json` | **Bug artifact** | Caused by `path.resolve(process.cwd(), 'backend', 'data', ...)` when running inside `backend/` |
| `attendance_model/` | **Untracked sub-repo** | Cloned external repo (`app/` has no `node_modules`); `frontend/src/components/cctv/*` imports missing modules/paths |
| Duplicate basenames in `frontend/src/` | **Duplicate** | `ApnaCampusLogo.jsx` (2 paths), `ErrorBoundary.jsx` (2 paths — root one reads wrong `localStorage` keys `token`/`user`!), `ReportsAnalyticsTab.jsx` (2 modules) |
| Likely unused frontend files | **Dead code** | `MyAdmissionPage.jsx`, `ScholarshipApplyPage.jsx`, `ReopenComplaintModal.jsx`, `StudentComplaintFeedbackModal.jsx`, `FontScaleSelector.jsx`, `officialHolidays2026.js`, `Dashboard()`/`getOverview()` in `App.jsx:1323-1430` |

### Dependency & Monorepo Hygiene Issues
1. **Circular self-dependency:** Both `backend/package.json` and `frontend/package.json` list `"apna-campus": "file:.."` (causes recursive `node_modules/apna-campus/...` traversal).
2. **Backend packages leaking into frontend:** `frontend/package.json` contains `bcryptjs`, `express`, `jsonwebtoken`, `dotenv`, `cors`, `prisma`, `@prisma/client`, and a broken `"dev:server": "node --watch server/index.js"` script (wrong path).
3. **Duplicate deps in `backend/package.json`:** `@nestjs/cli`, `prisma`, `ts-node`, and `typescript` appear in both `dependencies` and `devDependencies`.
4. **Vulnerable package:** `xlsx@^0.18.5` in both `backend` and `frontend` (known prototype pollution & ReDoS CVEs).
5. **Unused dependency:** `react-router-dom` in `frontend/package.json` is never used by the active `src/App.jsx` (only by unused `src_collegeflow/`).
6. **Tracked runtime JSON:** `backend/data/calendar_notes_store.json` and `backend/data/user_preferences_store.json` are still tracked in git despite `.gitignore`.

---

## 3. Build, Lint, TypeCheck & Test Verification Results

All checks below were executed safely in read-only mode (no DB modifications, no migrations, no code edits):

| Check | Command | Result | Details |
|---|---|---|---|
| **Backend TypeScript** | `npx --prefix backend tsc -p backend/tsconfig.json --noEmit` | **PASS (0 errors)** | Note: `tsconfig.json` relaxes `noImplicitAny: false` and `strictBindCallApply: false` |
| **Frontend TypeScript** | `npx --prefix frontend tsc -p frontend/tsconfig.json --noEmit` | **FAIL (99 errors)** | All errors stem from `frontend/src/components/cctv/*`, `recordingService.ts`, `vlaserService.ts` missing `@/*` path alias in `tsconfig.json` and missing `@/components/main/stores`, `@/types/vlaser`, `@/types/recordings` modules. Also `allowJs: false` skips checking all `.jsx`/`.js` files |
| **Frontend Unit/Integration Tests** | `npm --prefix frontend run test` | **FAIL (29/114 files failed)** | **85 passed, 29 failed** test files (**676 passed, 15 failed** assertions; 21 standalone `.mjs` Node script tests had `0 test` in Vitest and threw `ReferenceError: localStorage is not defined` inside `erpStore.js:898` and `canteenStore.js:1386`). Several UI source-text tests also failed (`fixedSidebarSuite`, `hostelComplexAndRoster`, `roomDeleteSync`, `overnightLeavesAndDashboardStats`, `securityRoleAuthRoutingStep1`, `admissions_and_erp`, `messNoticesStep6`, `messReportsStep7`) |
| **Frontend Production Build** | Inspect existing `frontend/dist/` *(live `vite build` hung in sandbox)* | **UNVERIFIED (Live) / Severe bloat observed** | Prebuilt `dist/assets/index-NhXuj3cz.js` is **17,715.5 KB (17.7 MB!)**, `index-F-2bpI29.css` is **1,746.5 KB (1.75 MB!)** because `frontend/vite.config.js:28` sets **`minify: false`** and there is **zero code splitting / lazy loading** |
| **Backend Unit/E2E Tests** | Code inspection | **MISSING** | Zero `*.spec.ts` files in `backend/src/`. Only 5 ad-hoc `*.cjs`/`.ts` integration scripts at `backend/` root |
| **AI Service Tests** | Code inspection | **UNVERIFIED** | 45 pytest files exist in `attendance_model/server/tests/` (not executed — separate Python environment) |
| **Live Database / Migrations** | Read-only static audit | **BLOCKED / NOT EXECUTED** | Prohibited by audit rules. Static SQL analysis proves a fresh `prisma migrate deploy` will crash twice |

---

## 4. Performance & Deployment Readiness Audit

### 4.1 Frontend Bundle & Asset Bloat
From `frontend/dist/`:
- `assets/index-NhXuj3cz.js`: **17,715.5 KB (17.7 MB)** — single unminified monolith chunk (`build.minify: false` in `frontend/vite.config.js:28`, zero `React.lazy()` route/portal splitting!).
- `assets/index-F-2bpI29.css`: **1,746.5 KB (1.75 MB)**
- `assets/index.es-DtQH9qA2.js`: **352.7 KB** | `html2canvas.esm-C17pzFXx.js`: **341.1 KB** | `purify.es-DIKDJ5k3.js`: **62.1 KB**
- Public folder bloat: `campus_background.jpg` (**931.8 KB**), `candidate_photo_b64.txt` (**749.5 KB** base64 text), `gift_logo.svg` (**683.9 KB**), duplicate 562.1 KB PNGs (`candidate_photo_apna.png` & `candidate_photo_bishnu.png`), duplicate 512.8 KB PNGs (`apna_campus_logo.png` & `logo.png`).
- **Maintainability:** Extreme monolith components (`AdminPortal.jsx` 6,002 L, `HostelPortal.jsx` 5,729 L, `HodPortal.jsx` 4,754 L, `FacultyPortal.jsx` 4,437 L, `MessManagerPortal.jsx` 4,255 L, `SecurityPortal.jsx` 4,254 L, `PlacementPortal.jsx` 4,101 L, `SuperAdminPortal.jsx` 4,091 L, `ExamCellPortal.jsx` 4,007 L).

### 4.2 Database & API Efficiency
- **73 of 134 Prisma models lack any `@@index`** (e.g., `AttendanceRecord`, `BiometricLog`, `CanteenOrder`, `FeeTransaction`, `LibraryTransaction`, `PlacementApplication`, `HostelRoom`, `LabEquipment`).
- **Large base64/`Bytes` payloads stored inside PostgreSQL** (`MessageAttachment.data`, `ClassNote.fileData`, `HostelComplaint.attachmentUrl`, `Notification.attachmentUrl`, QR code data URLs) plus `50mb` JSON request limit.
- **Unnecessary/duplicate frontend calls & fallback storms:** `App.jsx` / portals simultaneously hydrate from `api.js` and huge `localStorage` stores (`erpStore.js` 3,009 L); `SmartComplaintModal` writes localStorage first and syncs asynchronously; `cctvService.ts` polls hardcoded `http://127.0.0.1:7400`.
- **Responsive Design Gaps:** 15 large CSS files (>200 lines) contain **0 `@media` queries**, including `SuperAdminPortal.css` (1,302 L), `RegisterStudentWizard.css` (652 L), `AdmissionsModules.css` (621 L), `WardenManagement.css` (602 L), `FeedbackPage.css` (496 L), `FacultyComplaintsModule.css` (486 L), `LibraryPage.css` (485 L), `OnlineExamPage.css` (446 L), `ClassNotesPage.css` (355 L), `FeesPage.css` (334 L).

### 4.3 Deployment Configuration Gaps
- **`render.yaml`:**
  - `startCommand: npx prisma migrate deploy || true && npm run start:prod` — **silently swallows migration failures!**
  - Provisions Render Postgres `apna-campus-db` (`plan: free`) despite project targeting **Neon PostgreSQL**.
  - Omits `DYNAMIC_QR_SECRET` (causing silent fallback to hardcoded HMAC secret).
  - Uses `plan: free` (cold starts, no guaranteed PITR/backups).
- **`vercel.json` & `frontend/vercel.json`:** SPA rewrites only — **no HTTP security headers** (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
- **Logging, Monitoring & Backups:** No structured logger (`pino`/`winston`), no APM/error tracking (`Sentry`/OpenTelemetry), health endpoints return static 200 without checking DB connectivity, and `AdminService.triggerBackup()`/`restoreBackup()` are **simulated placeholders**.

---

## 5. Companion Audit Reports

1. [MODULE_STATUS.md](./MODULE_STATUS.md) — Complete 28 + 5 module scoring matrix, evidence, and 9 cross-portal workflows
2. [DATABASE_AUDIT.md](./DATABASE_AUDIT.md) — Prisma schema, migrations, drift, defaults, normalization, JSON stores
3. [API_INTEGRATION_STATUS.md](./API_INTEGRATION_STATUS.md) — 30 NestJS modules, 730 routes, collisions, missing/disconnected APIs
4. [SECURITY_AUDIT.md](./SECURITY_AUDIT.md) — Auth/RBAC bypasses, hardcoded secret locations, chatbot/AI, XSS, deployment security
5. [PENDING_TASKS.md](./PENDING_TASKS.md) — Prioritized P0–P3 engineering backlog with exact file paths
6. [IMPLEMENTATION_ROADMAP.md](./IMPLEMENTATION_ROADMAP.md) — Phased roadmap to GIFT Autonomous production launch + First Task

