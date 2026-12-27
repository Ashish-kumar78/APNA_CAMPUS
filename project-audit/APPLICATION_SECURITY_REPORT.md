# APNA CAMPUS — Application Security Report (Phase 0.6)

**Date:** 22 December 2026  
**Scope:** Tasks 1–9 of Phase 0.6 (HTTP, Rate Limiting, Validation, XSS, File Uploads, Sessions, Audit Logs, Error Handling, Dev Environment)

---

## 1. HTTP Security Configuration (Task 1)

Implemented in [security-headers.middleware.ts](file:///d:/campus/backend/src/common/middleware/security-headers.middleware.ts) and [main.ts](file:///d:/campus/backend/src/main.ts):

| Control | Implementation | Verification |
|---|---|---|
| `X-Powered-By` | Disabled (`expressApp.disable('x-powered-by')` + `removeHeader`) | Verified |
| `X-Content-Type-Options` | `nosniff` | Unit test #1 PASS |
| `X-Frame-Options` | `DENY` | Unit test #1 PASS |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Unit test #1 PASS |
| `X-XSS-Protection` | `0` (modern standard alongside CSP) | Unit test #1 PASS |
| `Permissions-Policy` | `camera=(self), microphone=(), geolocation=()` | Unit test #1 PASS |
| `Cross-Origin-Opener-Policy` | `same-origin` | Unit test #1 PASS |
| `Content-Security-Policy` | API: `default-src 'none'; frame-ancestors 'none'; base-uri 'none'`; `/api/docs`: Swagger-compatible CSP with `frame-ancestors 'none'` | Unit tests #1 & #2 PASS |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` when `NODE_ENV=production` or HTTPS (`x-forwarded-proto: https`) | Unit test #1 PASS |
| `X-Request-Id` | Reuses valid incoming ID or generates UUID v4; echoed on responses & error logs | Unit test #1 & #9 PASS |
| CORS Allowlist | Strictly `CLIENT_URL` entries in production (localhost allowed **only** outside production; wildcard `*` rejected) | Code verified |
| Request Body Size Limit | Reduced from `50mb` → configurable `BODY_SIZE_LIMIT` (default **`10mb`**) | Code verified |

---

## 2. Rate Limiting (Task 2)

Implemented in [rate-limit.middleware.ts](file:///d:/campus/backend/src/common/middleware/rate-limit.middleware.ts):

- **Shared College Wi-Fi Protection:** `/auth/login` keys by **`IP + identifier`**, preventing one student with mistyped passwords from locking out hundreds of peers behind a single campus NAT IP.
- **Health probes exempt:** `/health`, `/api/health`, `/health/db`, `/api/health/db` bypass throttling.
- **Configurable defaults:**
  - `RATE_LIMIT_LOGIN_MAX=30` / 15 min
  - `RATE_LIMIT_RESET_MAX=15` / 15 min
  - `RATE_LIMIT_ACTIVATE_MAX=20` / 15 min
  - `RATE_LIMIT_CHATBOT_MAX=60` / 1 min *(paired with per-user `ChatbotRateLimiterService`)*
  - `RATE_LIMIT_UPLOAD_MAX=40` / 15 min
  - `RATE_LIMIT_ADMIN_MAX=120` / 1 min
  - `RATE_LIMIT_GENERAL_MAX=600` / 1 min
- Returns HTTP **`429`** with `Retry-After`, `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `requestId`. Verified by unit tests #3 & #4.

---

## 3. Input Validation & Error Handling (Tasks 3 & 8)

- Global `ValidationPipe` in [main.ts](file:///d:/campus/backend/src/main.ts) enforces `whitelist: true` and `transform: true`.
  - **Note for Phase 1:** `forbidNonWhitelisted` remains `false` during legacy frontend migration to avoid breaking existing forms sending extra display fields; flip to `true` per DTO once frontend payloads are cleaned.
- [http-exception.filter.ts](file:///d:/campus/backend/src/common/filters/http-exception.filter.ts) now:
  - Maps Prisma `P2002` → `409 Conflict`, `P2025` → `404 Not Found`, `P2003` → `400 Bad Request`, `P1001`/`P1002`/`P1017` → `503 Service Unavailable`.
  - Masks all unhandled `500` errors as `"Internal server error."` (never leaks raw DB messages, connection strings, or stack traces).
  - Removed obsolete `"Please use demo mode"` hint.
  - Emits structured JSON log line with `event`, `requestId`, `method`, `path`, `status`, `code`, and secret-redacted `detail`.
  - Public `/api/health` and `/api/health/db` expose only `{ status, database, latencyMs, timestamp }` — zero infrastructure secrets.

---

## 4. Frontend Data Safety / XSS Remediation (Task 4)

Recursive scan across `frontend/src/**/*.{js,jsx,ts,tsx}` located **all raw HTML sinks** (4 files). Created allowlist DOM sanitizer [sanitizeHtml.js](file:///d:/campus/frontend/src/utils/sanitizeHtml.js) and applied it to every sink:

| File | Previous Sink | Remediation Applied |
|---|---|---|
| [ManagementPortal.jsx](file:///d:/campus/frontend/src/components/ManagementPortal.jsx) | Unescaped `title`, `htmlBody` in `win.document.write(...)` | `escapeHtml(title)`, `escapeHtml(date)`, `sanitizeHtml(htmlBody)`, `noopener,noreferrer` |
| [SentMessagesSection.jsx](file:///d:/campus/frontend/src/components/Communication/SentMessagesSection.jsx) | Raw `dangerouslySetInnerHTML={{ __html: selectedMessage.body }}` | Wrapped in `sanitizeHtml()` |
| [MessageComposerModal.jsx](file:///d:/campus/frontend/src/components/Communication/MessageComposerModal.jsx) | Two raw `dangerouslySetInnerHTML` sinks (`bodyHtml`) | Wrapped both in `sanitizeHtml()` |
| [DocumentStudioSection.jsx](file:///d:/campus/frontend/src/components/Communication/DocumentStudioSection.jsx) | Two raw `dangerouslySetInnerHTML` sinks (`contentHtml`) | Wrapped both in `sanitizeHtml()` |

---

## 5. File Upload Security (Task 5)

Repository scan confirmed **zero** Multer `FileInterceptor` / `diskStorage` handlers currently exist (uploads are primarily base64 JSON strings in `ClassNote`/`Document`). Created centralized enforcement policy [upload-policy.ts](file:///d:/campus/backend/src/common/security/upload-policy.ts):

- Module allowlists (`student_document`, `assignment`, `study_notes`, `complaint_image`, `payment_proof`).
- Configurable size limits via `UPLOAD_MAX_*_MB`.
- Rejects double extensions (`shell.php.pdf`), dangerous executable extensions, empty payloads, Windows PE (`MZ`), Linux ELF, shebang (`#!`), and active `<script>`/`<svg>`/`<html>` content.
- Generates safe UUID v4 filenames (`<uuid>.<ext>`).
- **Phase 1 work:** Wire `validateUploadBuffer()` into `class-notes.service.ts`, `fees.service.ts`, `students.service.ts`, and `hostel.service.ts`, and migrate base64 storage out of PostgreSQL into private object storage (S3/R2).

---

## 6. Session, Account Management & Audit Logging (Tasks 6 & 7)

- **Auth/Session verified (Phase 0.1 + 0.6):** Configurable `JWT_EXPIRES_IN` (default `8h`), fail-closed `JwtAuthGuard`, DB-backed `JwtStrategy` rejecting deleted/disabled users, single-use activation & reset tokens with expiry, frontend clears token/session & chatbot state on logout and HTTP `401`.
- **Schema change documented (NOT executed):** Persistent token revocation / server-side logout (`UserSession.revokedAt` / token `jti` claim) requires a non-destructive additive migration in Phase 1.
- **Audit logging verified (Phase 0.2 + 0.5):** `AuditLoggerService` writes sensitive actions (roles, approvals, blocked backup/restore, admin mutations) while redacting passwords, JWTs, secrets, and unnecessary PII.

---

## 7. Dev Environment & Key Separation (Task 9)

- Default `prisma generate` still hits Windows `EPERM` DLL lock from an external process; isolated client (`backend/.prisma-isolated-gen/client`) works cleanly.
- `backend/prisma/migrations_legacy_archive/` (`14` folders) and root `prisma/schema.prisma` (`47,128` B) preserved intact.
- `directUrl = env("DIRECT_URL")` deferred until Render has `DIRECT_URL` configured.
- `backend/.env.backup.key` is gitignored — **copy it to an external password manager / offline vault separate from `backups/`**.

