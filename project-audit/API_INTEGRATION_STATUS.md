# APNA CAMPUS — API & Frontend-Backend Integration Audit

**Audit Date:** 22 December 2026  
**Scale:** 30 active NestJS modules (+ `PrismaModule` + 1 dead `UsersModule`), 30 controllers, 37 services, 26 DTO files, **730 HTTP route decorators** (573 unique normalized paths).

---

## 1. Backend Bootstrap & Global Pipeline (`backend/src/main.ts`)

- **Global Prefix:** `/api` (excluding `''`, `'/'`, `'health'`, `'api'`, `'api/health'`). Duplicate raw Express fallbacks registered at lines 51–89.
- **Body Limits:** `json({ limit: '50mb' })`, `urlencoded({ limit: '50mb' })` — DoS risk.
- **ValidationPipe:** `{ whitelist: true, transform: true, forbidNonWhitelisted: false }` — bypassed by raw `@Body() body: any` across many controllers.
- **Global Filters:** `AllExceptionsFilter` (`common/filters/http-exception.filter.ts`) — leaks raw `exception.message` on non-Prisma errors.
- **Global Guards / Interceptors:** **NONE** (no `APP_GUARD`, no logging/transform/timeout interceptors).
- **CORS:** Allows no-origin requests and **any** `http://localhost:*` / `http://127.0.0.1:*` origin with `credentials: true` even in production.
- **Swagger:** Unconditionally exposed at `/api/docs`.

---

## 2. Complete NestJS Module & Endpoint Audit Matrix

| Module | Route Prefix | Routes | Class Guard | Unguarded Routes | `RolesGuard` | DTOs / `@Body(any)` | Primary Storage |
|---|---|---:|---|---:|---|---|---|
| `app` | `/` | 4 | None | 4 (health) | No | 0 | Static JSON |
| `academics` | `/academics` | 25 | No | **8** GETs | No | No DTOs / 12 (12 `any`) | Prisma |
| `admin` | `/admin` | 82 | `JwtAuthGuard` | 0 *(52 lack role check!)* | No | `dto/` (10) / 34 (8 `any`) | Prisma + in-memory fallbacks |
| `admission` | `/admission` | 11 | No | 3 (public) | No | `dto/` (5) / 5 (0 `any`) | Prisma |
| `auth` | `/auth` | 9 | No | 6 (public) | No | `dto/` (4) / 5 (0 `any`) | Prisma + JSON fallback + `DEMO_USERS` |
| `bonafide` | `/bonafide` | 13 | No | 1 (`verify/:token`) | No | `dto/` (1) / 5 (0 `any`) | Prisma + PDFKit |
| `calendar-notes` | `/calendar-notes`, `/calendar` | 7 | No | 0 | No | 1 DTO / 2 (0 `any`) | Prisma `as any` + JSON fallback |
| `canteen` | `/canteen` | 29 | No | **23** *(incl. writes!)* | No | No DTOs / 9 (2 `any`) | **JSON (`canteen_erp_store.json`)** + partial PG |
| `chatbot` | `/chatbot` | 2 | No | **2 (100% public!)** | No | Inline / 1 (0 `any`) | Prisma + Gemini API |
| `class-notes` | `/class-notes`, `/faculty/class-notes` | 5 | `JwtAuthGuard` | 0 | No | No DTOs / 2 (1 `any`) | Prisma |
| `cms` | `/cms` | 8 | No | **4** *(incl. `POST feedback`)* | No | No DTOs / 3 (3 `any`) | Prisma + mock biometric |
| `complaints` | `/complaints` | 10 | No | 3 (public) | No | No DTOs / 4 (2 `any`) | Prisma |
| `document-workflow` | `/documents` | 5 | `JwtAuthGuard` | 0 *(0 role checks!)* | No | No DTOs / 4 (4 `any`) | Prisma |
| `enterprise` | `/exam-cell`, `/library`, `/placement`, `/transport`, `/staff`, `/workflow`, `/system` | 74 | `JwtAuthGuard` | 0 | No | No DTOs / 42 (19 `any`) | Prisma |
| `exams` | `/exams` | 16 | No | 0 | No | No DTOs / 5 (3 `any`) | Prisma |
| `faculty` | `/faculty` | 15 | No | 0 | No | No DTOs / 5 (5 `any`) | Prisma + **in-memory `attendanceSessions`** |
| `fees` | `/fees` | 32 | No | **10** | No | No DTOs / 15 (12 `any`) | Prisma (`WorkflowRequest` workaround) |
| `hod` | `/hod` | 17 | No | 0 | No | No DTOs / 7 (3 `any`) | Prisma |
| `hostel` | `/hostel` | 116 | No | **9** *(incl. `PUT mess-menu`!)* | No | No DTOs / 63 (34 `any`) | Prisma + 5 static `*.data.ts` + in-memory map |
| `internship` | `/internship` | 13 | No | **2** (`id-cards/:id/pdf`!) | No | `dto/` (2) / 5 (0 `any`) | Prisma |
| `laboratory` | `/laboratories` | 18 | `JwtAuthGuard` | 0 | **YES (`@Roles` x18)** | 1 DTO / 9 (0 `any`) | Prisma |
| `management` | `/management` | 20 | `JwtAuthGuard` | 0 | No | Inline / 4 (1 `any`) | Prisma + hardcoded KPI maps |
| `marks` | `/marks` | 10 | No | 1 (`GET scheme`) | No | No DTOs / 6 (2 `any`) | Prisma |
| `notifications` | `/notifications` | 22 | No | 1 (`GET metadata`) | No | No DTOs / 7 (4 `any`) | Prisma |
| `principal` | `/principal` | 7 | `JwtAuthGuard` | 0 | No | Inline / 3 (1 `any`) | Prisma |
| `reports` | `/reports` | 7 | `JwtAuthGuard` | 0 | No | 1 DTO / 0 | Mostly delegated/hardcoded (2 Prisma calls) |
| `security` | `/security` | 33 | `JwtAuthGuard` | 0 | **YES (`@Roles` x31)** | 1 DTO / 20 (0 `any`) | Prisma |
| `students` | `/students` | 8 | No | 0 | No | No DTOs / 4 (2 `any`) | Prisma + hardcoded fallbacks |
| `timetables` | `/timetables` | 39 | No | **16** GETs | No | No DTOs / 14 (13 `any`) | Prisma + Python OR-Tools solver |
| `transport` | `/transport` | 73 | `JwtAuthGuard` | 0 *(header spoofable!)* | No | 1 DTO / 37 (10 `any`) | **JSON (`backend/backend/data/transport_store.json`)** |
| `users` | N/A | 0 | Dead | — | — | — | Hardcoded 3 mock users (unimported) |

---

## 3. CRITICAL Route Collisions (`EnterpriseModule` Shadows `TransportModule`)

Because `EnterpriseModule` is imported at `backend/src/app.module.ts:59` **before** `TransportModule` (line 74), Express dispatches these **13 colliding routes** to `EnterpriseController` (Prisma) instead of `TransportController` (JSON store):

1. `GET /api/transport/dashboard-stats`
2. `GET /api/transport/routes`
3. `POST /api/transport/routes`
4. `PATCH /api/transport/routes/:id/disruption`
5. `GET /api/transport/fleet`
6. `POST /api/transport/fleet`
7. `PATCH /api/transport/fleet/:id/status`
8. `GET /api/transport/drivers`
9. `POST /api/transport/drivers`
10. `GET /api/transport/passes`
11. `POST /api/transport/passes/allocate`
12. `GET /api/transport/trips`
13. `GET /api/transport/telemetry`

**Verb mismatch:** `EnterpriseController` uses `POST` for `passes/:id/action` and `trips/:id/action`, while `TransportController` uses `PATCH`. Meanwhile, non-overlapping routes (`DELETE`, `maintenance`, `fuel`, `fees`, etc.) hit the JSON-backed `TransportService` → **split-brain corruption**!

---

## 4. Disconnected APIs & Broken Frontend ↔ Backend Calls

### 4.1 Frontend Calls to Non-Existent Backend Routes (19 Broken Calls!)
- **`frontend/src/services/api.js` (7 missing NestJS routes):**
  - `/admission/applicants/:id/documents/:docId/verify`
  - `/admission/applicants/:id/fees/verify`
  - `/admission/applicants/:id/status`
  - `/admission/applicants/draft`
  - `/admission/rules`
  - `/hostel/complaints/:id/reassign`
  - `/hostel/complaints/triage`
- **`frontend/src/services/notesApi.js` (2 missing NestJS routes):**
  - `/class-notes/:id/report` (line 829)
  - `/class-notes/missed-classes` (line 863)
- **`frontend/src/services/campusConnectStore.js` (10 broken calls):**
  - All `/api/campus-connect/*` endpoints ONLY exist in legacy `d:\campus\server\routes\campusConnect.js` (in-memory arrays), NOT in NestJS!

### 4.2 Production Split-Origin Bug (Relative `fetch()`)
- **`frontend/src/services/labStaffStore.js`:** Makes **12 raw relative `fetch('/api/laboratories...')` calls** bypassing `api.js`'s `API_BASE_URL`! Works locally via Vite dev proxy, **fails completely in Vercel → Render production**!
- **`frontend/src/components/CampusConnect/SomeshChatInterface.jsx:41`:** Only inline `fetch()` outside `src/services/`.
- **`frontend/src/services/cctvService.ts:3`:** Hardcoded `http://127.0.0.1:7400` (no env var, no auth token header).

### 4.3 Backend Modules Never Called by `api.js`
- `/api/documents` (5 routes — `DocumentWorkflowModule`)
- `/api/system/settings` (2 routes — `EnterpriseModule`)
- `/api/laboratories` (18 routes — only via raw `fetch` in `labStaffStore.js`)

### 4.4 Backend Logic Bugs Found
1. **`auth/auth.controller.ts:25–68`:** `@Get('preferences')` sits between `@Get('me')` and `getPreferences()`. Calling `GET /api/auth/me` returns preferences instead of user profile; `getProfile()` (line 63) is unreachable/undecorated!
2. **`cms/cms.controller.ts:32`:** Passes `author` instead of `publisher` → `publisher` always defaults to `'Dean Office'`; `toggleLikeBlog` returns `data: null` instead of `404`.
3. **`marks/marks.service.ts:80`:** `updateCellMark()` constructs `{ [data.assessment]: Number(data.score) }` without column allowlist or DTO validation.
4. **`faculty/faculty.service.ts:825–925`:** `submitAttendanceSession()` never writes `prisma.attendanceRecord`.
5. **`class-notes/class-notes.service.ts:138`:** Creates peer-uploaded notes with `status: 'VERIFIED'` instead of `'PENDING'`.
6. **`document-workflow/document-workflow.controller.ts:49`:** Parameter typo `@Param('id') string: string`; raw `body: any` lets callers overwrite `ownerUserId`, `status`, `accessPolicy`.
7. **`bonafide/bonafide.service.ts:61–70`:** `resolveStudent()` falls back to hardcoded roll `'2401432265'` or `student.findFirst()` (can expose another student's certificate!).
8. **`admission/admission.service.ts:460`:** Sets `isActivated: true` while also generating an `activationToken`.
9. **Silent Error Swallowing:** Excessive `try/catch` masking DB failures into mocks/JSON (`hostel.service.ts` 83 catches, `transport.service.ts` 54, `admin.service.ts` 44, `security.service.ts` 39, `chatbot.service.ts` 16 with 0 logs).
10. **Raw HTTP Errors:** Zero `Logger` usage in controllers; `console.log`/`warn` used across 8 services.

---

## 5. Frontend `localStorage` Pseudo-Database Footprint

412 total `localStorage`/`sessionStorage` references exist across `frontend/src/`. Major pseudo-database stores bypassing or masking backend APIs:
- **`erpStore.js` (3,009 L):** `collegeflow_erp_enterprise_state_v1`
- **`AccountsPortal.jsx`:** 13 keys (`apna_accounts_*`)
- **`admissionsStore.js`:** 10 keys (`apna_admissions_*_v1`)
- **`ScholarshipPortal.jsx`:** 7 keys (`apna_scholarship_*`) + `apna_saved_scholarships`
- **`communicationStore.js`:** 7 keys (`apna_campus_comm_*_v2`)
- **`Hostel / Warden / Mess`:** 20+ keys (`bput_hostel_*`, `apna_campus_hostel_*`, `apna_hostel_wardens_*`, `apna_campus_mess_*`)
- **Pure Local Only:** `digitalEvaluationStore.js` (`gift_digital_evaluation_system_v1`), `campusOperationsStore.js` (`apna_campus_operations_v1`), `placementStore.js` (`apna_campus_placement_store_v1`), `examinationStore.js` (`apna_campus_coe_store_v1`), `FeedbackPage.jsx` (4 keys)
- **Bug:** `src/components/ErrorBoundary.jsx` reads/clears `token` / `user` instead of `collegeflow_token` / `collegeflow_user`.

---

## 6. Legacy `d:\campus\server\` & `attendance_model/server/` Status
- **`d:\campus\server\`:** Unused Express + Zod mock server. Only remaining caller is `frontend/src/services/campusConnectStore.js` (10 endpoints). Port those 10 routes to NestJS + Prisma and retire `server/`.
- **`d:\campus\attendance_model\server\`:** Separate FastAPI + SQLite + ONNX Runtime service (`detection`, `recognition`, `websocket`, `attendance`, `backup`, `cctv`, `vlaser`, `recordings`). Not synced with Neon PostgreSQL ERP. Frontend `cctvService.ts` hits hardcoded `http://127.0.0.1:7400` without auth header.

