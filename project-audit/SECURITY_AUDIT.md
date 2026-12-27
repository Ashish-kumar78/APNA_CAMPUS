# APNA CAMPUS — Security, Authentication & AI Audit

**Audit Date:** 22 December 2026  
**Redaction Policy:** All secret values, API keys, JWT secrets, HMAC keys, and hardcoded passwords are **strictly redacted**. No `.env` file contents were read or printed.

> **Go-Live Verdict: NO-GO.** The system contains **5 Critical authentication/authorization/data-leak vulnerabilities** that allow complete unauthenticated takeover of privileged roles and exposure of student/faculty PII. Do **NOT** deploy to GIFT Autonomous real users until P0 security items are remediated.

---

## 1. Critical Vulnerabilities (P0 — Immediate Exploitation Risk)

### C-1: `JwtAuthGuard` Completely Fails Open (Authentication Bypass)
- **File:** `backend/src/auth/jwt-auth.guard.ts:7-67`
- **Finding:** `handleRequest()` **never throws `UnauthorizedException`**. When a JWT is missing, invalid, or expired (`if (err || !user)`), it synthesizes an authenticated user object:
  - Trusts client-controlled headers `req.headers['x-demo-role'] || req.headers['x-user-role']` (line 12).
  - If headers are absent, derives privileged roles from URL substrings (lines 14–48): `/admin`|`/wardens`|`/rooms`|`/rules` → `'admin'`, `/admission`|`/applicant` → `'admissions'`, `/security`|`/checkpoint` → `Role.SECURITY`, `/attendance`|`/gate-pass`|`/leave` → `'hostel'`, else `'student'`.
  - Combined with `frontend/src/services/api.js:24` sending `x-user-role`/`x-demo-role` from `localStorage`, **any unauthenticated caller can impersonate any role**.

### C-2: `JwtStrategy` Hardcoded Fallback Secret & Wildcard Acceptance
- **File:** `backend/src/auth/jwt.strategy.ts:13, 46-89`
- **Finding:**
  - Uses hardcoded fallback secret `process.env.JWT_SECRET || [REDACTED, ~57-char production-labeled string]` (differs from `backend/src/config/env.ts:22` `[REDACTED, 'dev...']`).
  - If DB lookup fails or `user.isActive === false`, `validate()` falls back to `DEMO_USERS` or synthesizes an active user with **`permissions: ['*']`** whenever `payload.sub && payload.role` are truthy. Disabling/deleting a user does **not** revoke access.

### C-3: Unauthenticated AI Chatbot — PII Leakage, Role Spoofing & Password Disclosure
- **Files:** `backend/src/chatbot/chatbot.controller.ts:24, 30` and `backend/src/chatbot/chatbot.service.ts:487-600, 1016, 1311-1476`
- **Findings:**
  - Controller has **zero `@UseGuards`**. Trusts client-supplied `body.user` (including spoofed `role`) when JWT is missing/invalid; also uses hardcoded fallback JWT secret (line 30).
  - `tryStudentSearch()` exposes full student/applicant PII without authentication or role checks.
  - `tryAdmissionsSearch()` (`line 1016`) literally discloses the hardcoded default initial student password `[REDACTED]` for any `APP-202x-xxxx` query!
  - `gatherLiveFactsForLLM()` runs unscoped Prisma lookups and forwards real student/faculty PII (name, roll, ID, dept, semester, attendance, CGPA, email, phone) to the external Google Gemini API (`gemini-1.5-flash`).
  - `callGemini()` concatenates `systemPrompt`, `liveFacts`, and untrusted user input into a single `user` role text part (prompt injection vulnerability; no `systemInstruction` separation; no timeout/AbortController; API key passed in URL query string).

### C-4: Hardcoded Fallback HMAC Key in `DynamicQrService`
- **File:** `backend/src/security/dynamic-qr.service.ts:55`
- **Finding:** `process.env.DYNAMIC_QR_SECRET || [REDACTED, ~53-char string]`. `DYNAMIC_QR_SECRET` is omitted from `.env.example`, `backend/.env.example`, and `render.yaml`, so production silently signs Smart Gate Dynamic QR passes with a source-code-embedded secret (forgable gate passes!).

### C-5: Missing Role-Based Access Control (26 of 28 Feature Controllers)
- **Files:** `backend/src/app.module.ts`, `backend/src/**/*controller.ts`
- **Findings:**
  - **Zero global `APP_GUARD`** registered in `AppModule`.
  - **`PermissionsGuard` / `@Permissions()` used 0 times** across the entire codebase.
  - **`RolesGuard` / `@Roles()` used on ONLY 2/28 feature controllers:** `laboratory.controller.ts` (18 routes) and `security.controller.ts` (33 routes) — and even those fail open via C-1!
  - `backend/src/auth/demo-users.ts` grants `permissions: ['*']` to nearly every non-student role (`FACULTY`, `STAFF`, `CANTEEN`, `TRANSPORT`, `ADMISSIONS`, `LIBRARY`, etc.).
  - Case mismatch: `JwtAuthGuard` fallback sets lowercase `'admin'`/`'student'`, while `RolesGuard` compares strictly against uppercase Prisma `Role` enum values.

---

## 2. High-Severity Vulnerabilities (P1)

### H-1: Unguarded Sensitive & Mutating Endpoints
- **`canteen/canteen.controller.ts`:** **23/29 routes unguarded** — including `POST biometric/register`, `PATCH biometric/status`, `POST meals/verify`, `POST food-consumption`, `POST inventory/transaction`, `GET hostellers/fee-status` (**defaults missing role to `'super_admin'`** at line 48!).
- **`admin/admin.controller.ts`:** **52/82 routes have no role check** (user create/status/password-reset, backups/restore, audit logs, staff, settings, incidents, sessions).
- **`fees/fees.controller.ts`:** **10/32 routes unguarded** (`payment-verifications`, `POST payment-proof`, `reports`, `vendors`, `chart-of-accounts`, `journal`).
- **`hostel/hostel.controller.ts`:** **9/116 routes unguarded**, including **`PUT mess-menu`** (line 647) and `GET attendance/student/:identifier`.
- **`timetables/timetables.controller.ts`:** **16/39 GETs unguarded** (exports, workload, room utilization, config, availability).
- **`document-workflow/document-workflow.controller.ts`:** **0 role checks** + raw `body: any` lets any student approve their own request or tamper with `ownerUserId`/`status`/`accessPolicy`.
- **`internship/internship.controller.ts:190`:** `GET id-cards/:id/pdf` unguarded.
- **`academics/academics.controller.ts`:** 8 unguarded GETs.
- **`cms/cms.controller.ts`:** 4 unguarded routes incl. `POST feedback`.
- **`bonafide/bonafide.service.ts:61–70`:** `resolveStudent()` falls back to hardcoded roll `'2401432265'` or `student.findFirst()` (cross-student data exposure!).

### H-2: Header-Based IDOR & Broken `/api/auth/me`
- `backend/src/transport/transport.controller.ts:53–63`: `extractUser()` prefers `x-user-role`/`x-user-id` over verified JWT.
- `backend/src/auth/auth.controller.ts:25–67`: Stacked `@Get('me')` and `@Get('preferences')` leave `getProfile()` unreachable; `preferences` reads `x-user-id` header before JWT `user.id`.
- `backend/src/calendar-notes/calendar-notes.controller.ts:29–30`: Reads `x-user-id`/`x-user-role` headers.

### H-3: Hardcoded Credentials & Client-Side Login Bypass (All Values Redacted)
- `frontend/src/App.jsx:502–560, 705–745`: `adminRoleCredentials` hardcodes identifiers/passwords `[REDACTED]` for `super_admin`, `admin`, `management`, `principal`, `security`, `mess_manager` + 1-click quick login + **silent offline client-side login bypass** (`setAccount(acc)` on backend failure if dev mode / empty / default password).
- Default passwords `[REDACTED]` embedded in: `backend/src/admission/admission.service.ts:254,460`, `backend/src/admin/admin.service.ts:1431`, `backend/prisma/seed.ts:9`, `backend/scripts/seed-bonafide-user.cjs:15`, `backend/scripts/create-test-superadmin.cjs:9`, `backend/src/users/users.service.ts:25,34,43`, `backend/src/chatbot/chatbot.service.ts:1016`, Swagger DTO examples (`create-applicant.dto.ts:90`, `approve-applicant.dto.ts:15`, `admin-user.dto.ts:30`), `ForgotPasswordModal.jsx:226`, `AdmissionLetterModal.jsx:490`, `ComprehensiveAdmissionApplicationModal.jsx:303,460,2115`, `AdminPortal.jsx:399,926,1431`, `SuperAdminPortal.jsx:284,579`, `RegisterStudentWizard.jsx:572`, `AddNewWardenSection.jsx:151`.

### H-4: Cross-Site Scripting (XSS) Sinks
- `frontend/src/components/Communication/DocumentStudioSection.jsx:246,267,286,315,675,678,711` (`dangerouslySetInnerHTML` + `innerHTML` with raw `contentHtml`)
- `frontend/src/components/Communication/MessageComposerModal.jsx:123,128,464,482` (`dangerouslySetInnerHTML` + `innerHTML` with raw `bodyHtml`)
- `frontend/src/components/Communication/SentMessagesSection.jsx:251` (`dangerouslySetInnerHTML` with `selectedMessage.body`)
- `frontend/src/components/ManagementPortal.jsx:97` (`win.document.write(...)`)

### H-5: Missing Web Hardening & Vulnerable Dependencies
- Zero `helmet`, zero `@nestjs/throttler` (rate limiting), zero CSRF protection (note fake header `'csrf_token_active'` in `SomeshChatInterface.jsx:297`).
- `50mb` JSON/urlencoded body limit in `backend/src/main.ts:38-39`; `forbidNonWhitelisted: false`.
- Production CORS allows `!origin` and **any** `localhost`/`127.0.0.1` port with `credentials: true`.
- Swagger `/api/docs` exposed unconditionally in production.
- `xlsx@^0.18.5` (prototype pollution & ReDoS CVEs) in both `backend` and `frontend`.
- Zero MIME/size/path validation for file uploads (`multer` installed but unused — base64 sent in 50 MB JSON).

### H-6: Simulated Disaster Recovery & Suppressed Migration Failures
- `backend/src/admin/admin.service.ts:1521–1595`: `triggerBackup()` writes fake `'15.1 MB'` + `Math.random()` checksum; `restoreBackup()` validates `'RESTORE-CONFIRM'` and does **nothing** to PostgreSQL.
- `render.yaml:9`: `npx prisma migrate deploy || true` hides broken schema rollouts.

---

## 3. Medium & Low Findings

### M-1: FastAPI AI Service (`attendance_model/server/`) Security
- `main.py:66-89` & `api/routes/websocket.py:32-49`: **Fail open** when `FACENOX_API_TOKEN` is unset or `ENVIRONMENT=development` (no loopback IP restriction).
- Accepts auth via `?token=` query string (log leakage risk); same issue on NestJS SSE `/api/notifications/stream` (`notifications.controller.ts:162-164`).
- `api/routes/recordings.py:114`: Audit field `accessed_by` trusts client-supplied `X-Faculty-Id` / `?user=`.
- `core/cipher.py:326`: Strong AES-256-GCM + PBKDF2 (480k iters) + OS keyring, **but** writes `RECOVERY_KEY.txt` in plaintext inside `data_dir`.
- *(Positive)* Uses `hmac.compare_digest` and `target.relative_to(root)` anti-path-traversal protection.

### M-2: Session, Password & Token Hygiene
- Minimum password length is only `6` chars (`auth.service.ts:302,456`), no complexity check.
- `bcrypt` salt rounds `10` (recommend `12+`).
- `POST /api/auth/logout` is a no-op (no token revocation / `tokenVersion` check); no refresh token rotation.
- `forgotPassword()` stores reset token plaintext in DB (hash with SHA-256), returns `debugToken` in non-prod, and has **no email delivery wired**.
- `resetPassword()` silently swallows DB errors (`auth.service.ts:469,487`).

### M-3: Deployment, Observability & Repo Hygiene
- `frontend/vite.config.js`: `build.minify: false` exposes readable source/credentials in production bundle; `server.host: '0.0.0.0'` exposes dev server on LAN.
- `vercel.json` / `frontend/vercel.json`: Zero security headers (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`).
- Zero APM/error tracking (`Sentry`/OpenTelemetry) or structured logging (`pino`/`winston`).
- `AllExceptionsFilter` leaks raw `exception.message`.
- `backend/data/calendar_notes_store.json` & `backend/data/user_preferences_store.json` tracked in git.
- `backend/src/hostel/ai-assignment.service.ts:39-118`: Calls unauthenticated `http://localhost:8000` (not present in repo).
- `backend/src/timetables/timetables.solver.service.ts:167`: Hardcoded Windows Python path `C:\Users\bishn\...` and predictable temp filenames.
- `d:\campus\server\`: Legacy Express server still retains fallback JWT secret.
- *(Positive)* Zero `$queryRawUnsafe`/`$executeRawUnsafe` in `backend/src/`; no `.env` files tracked in git; `spawn()` uses safe argument array without shell interpolation.

