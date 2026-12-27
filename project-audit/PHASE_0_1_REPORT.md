# APNA CAMPUS — Phase 0.1 Report: Authentication Core Hardening

**Date:** 22 December 2026  
**Scope:** `P0-1` (Strict `JwtAuthGuard`), `P0-2` (JWT/QR Secrets & Strict `JwtStrategy`), `P0-4` (Auth Controller Bug, Header-Spoofing Removal, Frontend Auth Hardening)  
**Target Institution:** GIFT Autonomous, Bhubaneswar  
**Database Safety:** Zero live Neon PostgreSQL mutations, zero migrations, zero seeds, zero resets.  
**Git / Deploy Safety:** Zero pushes to GitHub, zero deployments.

---

## 1. Issues Resolved

| ID | Issue Fixed | Resolution |
|---|---|---|
| **P0-1** | `JwtAuthGuard` completely failed open (never threw `401`; trusted `x-demo-role`/`x-user-role` headers or derived `'admin'`/`'admissions'`/`'hostel'`/`Role.SECURITY` from URL path) | Rewrote `JwtAuthGuard` to strictly enforce Passport JWT, reject missing/invalid/expired tokens with HTTP `401`, remove all header/URL role fabrication, and respect explicit `@Public()` metadata only. |
| **P0-2a** | Hardcoded fallback JWT secrets in `jwt.strategy.ts`, `env.ts`, and `chatbot.controller.ts` | Centralized secret loading into `getRequiredJwtSecret()` & `getJwtExpiresIn()` in `backend/src/config/env.ts`; throws immediately if `JWT_SECRET` is missing (or `< 32` chars in production). `validateAuthConfig()` runs at startup in `main.ts`. |
| **P0-2b** | Hardcoded fallback HMAC secret in `DynamicQrService` | Replaced fallback string with `getRequiredDynamicQrSecret()`, validated on startup in production and on every token call. |
| **P0-2c** | `JwtStrategy.validate()` accepted deleted, missing, and inactive DB users via `DEMO_USERS` fallback and synthetic `permissions: ['*']` | Rewrote `JwtStrategy.validate()` to load users strictly from PostgreSQL with explicit `select` (never fetching `passwordHash`), reject missing/deleted/disabled/unactivated-staff users with `401`, preserve `student`/`faculty`/`hod` relations, and return authoritative DB roles/permissions with zero wildcard auto-grant. |
| **P0-4a** | Stacked `@Get('me')` and `@Get('preferences')` decorators broke `GET /api/auth/me` and left `getProfile()` unreachable | Separated `@Get('me')` (`getProfile`) and `@Get('preferences')` (`getPreferences`); explicitly marked public endpoints with `@Public()`. |
| **P0-4b** | Client-supplied `x-user-id`, `x-user-role`, `x-demo-role` trusted in `auth.controller.ts`, `transport.controller.ts`, `calendar-notes.controller.ts`, and sent by `api.js` | Removed all header-based identity/role extraction on backend controllers (strictly use verified JWT `@CurrentUser()`), and removed `x-user-role`/`x-demo-role` from `frontend/src/services/api.js`. |
| **Auth Service** | `DEMO_USERS` fallback in `validateUserById()`, generic role alias login (`"admin"`, `"student"`), inconsistent login error messages, silent `catch {}` in `resetPassword()`, double-nested `backend/backend/data/` preferences fallback path, bcrypt cost `10` | Removed `DEMO_USERS` import/fallback and `roleAliases`, unified invalid-credential message to prevent enumeration, enforced `isActive` on login/activation/reset, made `resetPassword()` atomic & single-use in `$transaction`, upgraded new hashes to `bcrypt` cost `12`, fixed preferences fallback path, and removed `'gift123'` Swagger example from `login.dto.ts`. |
| **Frontend Auth** | Hardcoded `accounts` map, `adminRoleCredentials` (`'gift123'`), 1-click `handleQuickLogin`, offline demo bypass (`demo-resilient-token-*`), `Student@2026` password box in `ForgotPasswordModal.jsx`, no central HTTP `401` logout/redirect | Removed all hardcoded accounts, passwords, and offline demo fallbacks from `App.jsx` & `ForgotPasswordModal.jsx` while **preserving the exact login page design**. Session restore now verifies JWT via `GET /api/auth/me` before rendering a portal. Added global `401` interceptor in `api.js` firing `apna-campus:unauthorized` to clear session and return to login. |

---

## 2. Files Modified

### Backend
- [jwt-auth.guard.ts](file:///d:/campus/backend/src/auth/jwt-auth.guard.ts)
- [jwt.strategy.ts](file:///d:/campus/backend/src/auth/jwt.strategy.ts)
- [auth.controller.ts](file:///d:/campus/backend/src/auth/auth.controller.ts)
- [auth.service.ts](file:///d:/campus/backend/src/auth/auth.service.ts)
- [login.dto.ts](file:///d:/campus/backend/src/auth/dto/login.dto.ts)
- [env.ts](file:///d:/campus/backend/src/config/env.ts)
- [main.ts](file:///d:/campus/backend/src/main.ts)
- [chatbot.controller.ts](file:///d:/campus/backend/src/chatbot/chatbot.controller.ts) *(secret fallback removed only — full chatbot RBAC hardening is next task)*
- [dynamic-qr.service.ts](file:///d:/campus/backend/src/security/dynamic-qr.service.ts) *(secret fallback removed)*
- [transport.controller.ts](file:///d:/campus/backend/src/transport/transport.controller.ts) *(`x-user-id`/`x-user-role` trust removed)*
- [calendar-notes.controller.ts](file:///d:/campus/backend/src/calendar-notes/calendar-notes.controller.ts) *(`x-user-id`/`x-user-role` trust removed)*

### Frontend
- [api.js](file:///d:/campus/frontend/src/services/api.js)
- [App.jsx](file:///d:/campus/frontend/src/App.jsx)
- [ForgotPasswordModal.jsx](file:///d:/campus/frontend/src/components/ForgotPasswordModal.jsx)

### Configuration
- [.env.example](file:///d:/campus/.env.example)
- [backend/.env.example](file:///d:/campus/backend/.env.example)
- [render.yaml](file:///d:/campus/render.yaml)

---

## 3. Files Created

- [public.decorator.ts](file:///d:/campus/backend/src/auth/public.decorator.ts) — `@Public()` metadata decorator & `IS_PUBLIC_KEY`
- [test_auth_phase01.ts](file:///d:/campus/backend/test_auth_phase01.ts) — 17-case isolated backend authentication hardening test suite
- [authPhase01.test.mjs](file:///d:/campus/frontend/tests/authPhase01.test.mjs) — 5-case frontend auth/API client test suite
- [PHASE_0_1_REPORT.md](file:///d:/campus/project-audit/PHASE_0_1_REPORT.md) — This report

---

## 4. Authentication Architecture After Changes

```text
User (Login Form)
   │  POST /api/auth/login { identifier, password }
   ▼
AuthController (@Public) ──► AuthService.login()
   │  - Lookup by exact/case-insensitive identifier, email, or linked Student record
   │  - bcrypt.compare(password, user.passwordHash)  [NO alias/demo bypass]
   │  - Reject !isActive or (!isActivated && role !== 'STUDENT')
   │  - Sign JWT using env JWT_SECRET (required, >=32 chars in prod) + JWT_EXPIRES_IN
   ▼
Frontend (api.js) stores ONLY `collegeflow_token` & `collegeflow_user`
   │  Protected request: Authorization: Bearer <JWT>  [NO x-user-role / x-demo-role]
   ▼
JwtAuthGuard ──► @Public()? allow : Passport 'jwt' (fail-closed -> HTTP 401)
   ▼
JwtStrategy.validate(payload)
   │  - Verify signature & expiry with getRequiredJwtSecret()
   │  - Query PostgreSQL User (explicit safe select, NO passwordHash)
   │  - Reject missing/deleted/disabled/unactivated-staff -> HTTP 401
   │  - Attach authoritative DB role (enum), permissions (no '*'), student/faculty/hod
   ▼
Controllers (@CurrentUser() only — client identity headers completely ignored)
   │
   └─ On HTTP 401 from any protected API:
      api.js clears localStorage auth keys & dispatches `apna-campus:unauthorized`
      App.jsx clears `account` state & displays login screen with session-expired message.
```

---

## 5. Required Environment Variables

| Variable | Where | Required | Notes |
|---|---|---|---|
| `DATABASE_URL` | Backend (Render / Neon) | **Yes** | Existing Neon PostgreSQL connection string (unchanged) |
| `JWT_SECRET` | Backend (Render) | **Yes** | Random secret, **min 32 chars in production** (`generateValue: true` in `render.yaml`) |
| `JWT_EXPIRES_IN` | Backend (Render) | Optional | Defaults to `8h` (e.g., `8h`, `12h`, `1d`) |
| `DYNAMIC_QR_SECRET` | Backend (Render) | **Yes in prod** | Separate random secret, **min 32 chars in production** (`generateValue: true` added to `render.yaml`) |
| `CLIENT_URL` | Backend (Render) | **Yes in prod** | Exact Vercel frontend origin(s), comma-separated |
| `VITE_API_URL` | Frontend (Vercel) | **Yes** | Backend API URL ending in `/api` (no secrets ever placed in `VITE_*` vars) |

**Secret Generation Command (run locally, never commit output):**
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> **Note:** Never commit `.env` files. Add `DYNAMIC_QR_SECRET` to your Render dashboard and local `backend/.env` before generating Smart Gate Dynamic QR tokens in production.

---

## 6. Automated Test Results

### Backend Suite (`backend/test_auth_phase01.ts` — Isolated Mock DB)
**Result: 17 passed, 0 failed (exit code 0)**

| # | Scenario | Result |
|---|---|---|
| 1 | Valid login returns signed JWT & sanitized profile (no `passwordHash`) | **PASS** |
| 2 | Incorrect password rejected with `401` (uniform message matching user-not-found) | **PASS** |
| 2b | Generic role aliases (`"admin"`, `"student"`) rejected | **PASS** |
| 3 | Missing JWT rejected with `401` by `JwtAuthGuard` | **PASS** |
| 4 | Invalid JWT rejected with `401` by `JwtAuthGuard` | **PASS** |
| 5 | Expired JWT rejected with `401` & expiration message | **PASS** |
| 6 | Disabled user rejected at login and `JwtStrategy.validate()` | **PASS** |
| 7 | Deleted user rejected at `JwtStrategy.validate()` (no wildcard fallback) | **PASS** |
| 8 | Missing DB user, unactivated staff, and empty `sub` rejected | **PASS** |
| 9 | `GET /auth/me` separated from `/auth/preferences` & rejects unauthenticated | **PASS** |
| 10 | Preferences require authenticated user & ignore spoofed `x-user-id` | **PASS** |
| 11 | `x-demo-role`/`x-user-role`/`x-user-id` ignored by `JwtAuthGuard`, `TransportController`, `CalendarNotesController` | **PASS** |
| 12 | Authoritative DB role/permissions returned (forged JWT role claim ignored, no `'*'`, no hash) | **PASS** |
| 13 | Password reset rejects disabled users & invalidates token after single atomic use | **PASS** |
| 14 | Missing `JWT_SECRET` / `DYNAMIC_QR_SECRET` & short prod secrets throw immediately | **PASS** |
| 15 | Public auth endpoints explicitly marked `@Public()` | **PASS** |
| 16 | All 9 major legitimate roles (`SUPER_ADMIN`, `ADMIN`, `HOD`, `FACULTY`, `STUDENT`, `SECURITY`, `HOSTEL`, `ACCOUNTS`, `EXAM_CELL`) authenticate cleanly | **PASS** |

### Frontend Suite (`frontend/tests/authPhase01.test.mjs` — Vitest)
**Result: 5 passed, 0 failed (exit code 0)**
- Sends ONLY `Authorization: Bearer <token>` (never `x-user-role`, `x-demo-role`, `x-user-id`) — **PASS**
- Clears auth session keys & dispatches `apna-campus:unauthorized` on HTTP `401` — **PASS**
- Does NOT fabricate a session when backend is unavailable during login — **PASS**
- Clears all auth keys on logout — **PASS**
- Confirms `App.jsx` & `ForgotPasswordModal.jsx` contain no `demo-resilient-token`, `adminRoleCredentials`, `handleQuickLogin`, `gift123`, `const accounts = {`, or `Student@2026` — **PASS**

### Regression Tests Run
- `frontend/tests/faculty.test.js`: **21 / 21 PASSED**
- `frontend/tests/securityRoleAuthRoutingStep1.test.mjs`: **8 / 10 PASSED**
  - Test #6 (`menuConfig` length ≥ 4): **pre-existing** failure (identical before Phase 0.1).
  - Test #5 (`App.jsx` contains hardcoded `'SEC-101'` & `'Dillip Kumar Pradhan'`): **expected break** caused by intentionally removing the hardcoded `accounts` demo map from `App.jsx`. Left un-suppressed per audit rules.

---

## 7. Frontend & Backend Build Results

| Check | Result | Notes |
|---|---|---|
| Backend `tsc -p backend/tsconfig.json --noEmit` | **PASS (0 errors)** | No new or existing errors |
| Backend `tsc -p backend/tsconfig.build.json` | **PASS (0 errors)** | Clean NestJS compilation to `backend/dist/` |
| Frontend `esbuild.transformSync` (`App.jsx`, `api.js`, `ForgotPasswordModal.jsx`) | **PASS (0 errors)** | All modified JSX/JS parses cleanly |
| Frontend `tsc -p frontend/tsconfig.json --noEmit` | **99 pre-existing errors** | All in `src/components/cctv/*`, `recordingService.ts`, `vlaserService.ts` (unchanged from baseline audit; 0 errors in Phase 0.1 files) |
| Frontend `npm --prefix frontend run build` (`vite build`) | **UNVERIFIED (sandbox hang)** | Vite stalled on `transforming...` inside the Windows sandbox (same pre-existing behavior seen before Phase 0.1). Run `npm --prefix frontend run build` in a normal terminal to confirm the final bundle output. |

---

## 8. Remaining Authentication & Security Issues (Not in Phase 0.1 Scope)

1. **Global `APP_GUARD` + `@Roles` enforcement (`P0-3`):** 26 of 28 feature controllers still lack `RolesGuard`/`@Roles()`, and several routes (e.g., 23/29 in `canteen`, 10/32 in `fees`, `PUT /hostel/mess-menu`, 16 GETs in `timetables`) have no `@UseGuards(JwtAuthGuard)` at all!
2. **AI Chatbot security (`P0-5`):** `POST /api/chatbot/query` is still unauthenticated, trusts `body.user.role`, forwards PII to Gemini, and discloses a default password string in `chatbot.service.ts:1016`.
3. **Hardcoded default passwords outside auth core (`P0-6`):** Remaining default password literals exist in `admission.service.ts`, `admin.service.ts`, `seed.ts`, Swagger DTO examples, `AdminPortal.jsx`, `SuperAdminPortal.jsx`, `RegisterStudentWizard.jsx`, `AdmissionLetterModal.jsx`, and `AddNewWardenSection.jsx`.
4. **Unused `demo-users.ts` file:** Still exists on disk in `backend/src/auth/demo-users.ts` (no longer imported by `auth.service.ts` or `jwt.strategy.ts`).
5. **Token revocation & refresh tokens:** `POST /api/auth/logout` clears client storage only (server-side `tokenVersion` revocation and refresh-token rotation remain future work).
6. **Password reset email delivery & token hashing:** `forgotPassword()` still stores plaintext `resetToken` in DB and has no SMTP integration wired.
7. **HTTP hardening (`P0-8`):** `helmet`, `@nestjs/throttler` rate limiting, strict production CORS, Swagger gating, 50 MB body limit reduction, and XSS sanitization remain pending.
8. **Password complexity:** Minimum length is still `6` characters to avoid breaking existing accounts; recommend raising to `8+` with complexity checks in `P1-11`.
9. **SSE `?token=` query string:** `notifications.controller.ts:162-164` still accepts JWT via query parameter for SSE.
10. **Live Neon DB login verification:** Not executed against live Neon PostgreSQL per read-only DB restriction; run manual smoke test with a real DB user once `DYNAMIC_QR_SECRET` is configured.

---

## 9. Breaking Changes & Compatibility Considerations

- **Unauthenticated calls to guarded APIs now return HTTP `401`:** Any client script or frontend screen that previously relied on `JwtAuthGuard`'s fail-open fallback (missing/expired token, `x-demo-role`, or URL-based fake user) will now properly be denied access.
- **1-click demo login & offline demo login removed:** Clicking roles in "Explore by Role" now focuses the ID input and asks for real credentials instead of auto-signing in with hardcoded passwords.
- **`onSwitchRole` prop removed from portals:** Portals that conditionally render a "Switch Role" button (`AdminPortal`, `SuperAdminPortal`, etc.) cleanly hide it because unauthenticated role-switching was a privilege-escalation bypass.
- **Generic role aliases (`"admin"`, `"student"`, etc.) removed:** Users must sign in using their real College ID, Student ID, Roll Number, or Email.
- **`GET /api/auth/me` now returns the user profile** (`{ success: true, user }`) instead of preferences. Preferences remain at `GET/PATCH /api/auth/preferences` (scoped strictly to `user.id`).
- **Backend fails fast without `JWT_SECRET`:** Ensure `JWT_SECRET` is set in `backend/.env` and Render env vars before starting the server. `DYNAMIC_QR_SECRET` is required in production.
- **Legacy `securityRoleAuthRoutingStep1.test.mjs` test #5** fails because it asserted the presence of hardcoded `'SEC-101'` / `'Dillip Kumar Pradhan'` credentials inside `App.jsx`.

---

## 10. Recommended Next Implementation Task

**Phase 0.2 — `P0-3` + `P0-5`: Global RBAC Enforcement & Chatbot Security Lock-Down**
1. Register global `APP_GUARD` (`JwtAuthGuard` + `RolesGuard`) in `backend/src/app.module.ts` with explicit `@Public()` allowlist for genuinely public endpoints (`health`, `auth/login`, `admission/apply`, `admission/track/:no`, `complaints/track/:id`, `bonafide/verify/:token`, `internship/id-cards/verify/:token`).
2. Add `@Roles(...)` and ownership checks to the high-risk controllers first: `admin` (52 missing), `canteen` (23 unguarded + remove `super_admin` default), `fees` (10 unguarded), `hostel` (`PUT mess-menu` + 8), `document-workflow` (5), `timetables` (16), `internship` PDF, and remove `bonafide.service.ts` `resolveStudent()` fallback.
3. Secure `POST /api/chatbot/query`: require `JwtAuthGuard`, ignore `body.user`, enforce RBAC in DB searches, remove the default password disclosure at `chatbot.service.ts:1016`, and strip PII before Gemini calls.

