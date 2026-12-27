# APNA CAMPUS — Phase 0.3 Report: AI Chatbot Security, Privacy & Role-Based Data Access

**Date:** 22 December 2026  
**Target Institution:** GIFT Autonomous College, Bhubaneswar  
**Phase 0.1 & 0.2 Preservation:** All authentication & RBAC fixes intact (**17/17** Auth + **16/16** RBAC regression tests passing).  
**Safety Guarantee:** Zero live Neon DB mutations, zero migrations/seeds, zero real student data sent to Gemini, zero pushes/deploys.

---

## 1. Phase 0.2 Remaining Items Review (Step 1)

From [PHASE_0_2_REPORT.md](./PHASE_0_2_REPORT.md) and [ENDPOINT_AUTHORIZATION_COVERAGE.md](./ENDPOINT_AUTHORIZATION_COVERAGE.md):
- **Total registered controllers / endpoints:** **30 controllers / 731 endpoints**
- **Globally JWT-protected endpoints (`401` if unauthenticated):** **706** (100% of non-public)
- **Explicit `@Public()` endpoints:** **25**
- **Declarative `@Roles` / `@Permissions`:** **243 `@Roles`** / **49 `@Permissions`**
- **Endpoints with incomplete declarative authorization (inline checks only):** `enterprise` (74), `hostel` (115 remaining), `transport` (73), `timetables` (39), `academics` (25), `fees` (27 remaining), `exams` (16), `notifications` (21 remaining)
- **Record-level gaps still pending DB schema phase:** `StaffProfile` model (`assignedHostel`, `assignedDepartment`, `userId` FK) and `ApprovalQueue.submittedByUserId` DB column
- **Pending GIFT Autonomous approvals:** See [ROLE_PERMISSION_MATRIX.md](./ROLE_PERMISSION_MATRIX.md#4-business-permissions-requiring-gift-autonomous-institutional-approval)

*(Phase 0.3 does not claim full ERP-wide RBAC completion — those items remain tracked.)*

---

## 2. Issues Resolved in Phase 0.3

| # | Previous Vulnerability / Flaw | Fix Implemented |
|---|---|---|
| 1 | Chatbot accepted unauthenticated / spoofed `body.user.role` | Protected `POST /api/chatbot/query` via global `APP_GUARD` + `@Permissions('chatbot.query')`; `ChatbotQueryDto` accepts no `user`/`role` field; `api.askChatbot()` no longer transmits `user` or student records. |
| 2 | Chatbot leaked hardcoded password (`Student@2026`), fake `Ashish Mohapatra`, fake counts (`540`), fake CGPA (`8.42`), fake driver phone numbers, fake canteen menu | Rewrote [chatbot.service.ts](file:///d:/campus/backend/src/chatbot/chatbot.service.ts) and [ApnaAIChatbot.jsx](file:///d:/campus/frontend/src/components/Chatbot/ApnaAIChatbot.jsx) with **zero fabricated fallbacks**. Returns honest `data-unavailable` when DB records are absent or unreachable. |
| 3 | Raw student/faculty PII sent to external Google Gemini API in URL query string with no prompt separation | **Gemini disabled by default** (`CHATBOT_GEMINI_ENABLED=false`). When opted in, used **ONLY** for non-sensitive general questions — **zero DB records, zero PII** sent; API key moved to `x-goog-api-key` header; `systemInstruction` separated; `AbortController` timeout enforced. |
| 4 | Cross-student lookup, unapproved marks disclosure, prompt injection, SQL/secret probing | Added prompt-injection & sensitive-request guards, explicit Prisma `select` projections, approved-only marks filtering, department-scoped `HOD`/`FACULTY` checks, hostel-scoped `WARDEN` summaries, and aggregate-only `PRINCIPAL`/`MANAGEMENT` metrics. |
| 5 | No input bounds or request throttling | Added [chatbot-query.dto.ts](file:///d:/campus/backend/src/chatbot/dto/chatbot-query.dto.ts) (`CHATBOT_MAX_MESSAGE_LENGTH=600`, max 10 history items) and per-user sliding-window [chatbot-rate-limiter.service.ts](file:///d:/campus/backend/src/chatbot/chatbot-rate-limiter.service.ts) (HTTP `429`). |
| 6 | Shared `localStorage` chat history leaked across accounts & persisted on logout | Changed key to `apna_ai_chat_v2_${account.id}`, reloads on user switch, caps retention at 20 messages, strips `access-denied` entries, clears all `apna_ai_chat_*` keys on `api.logout()` / HTTP `401`. |
| 7 | Missing retry, session-expired, rate-limit, and unavailable-data UX | Added explicit handling for `400`/`401`/`403`/`429`/offline errors, `Data unavailable` badge, and `Retry last question` button in `ApnaAIChatbot.jsx` while preserving the existing UI design. |
| 8 | Incorrect Prisma field names (`periodNumber`, `ExamSchedule.subjectCode/date/time`, `Notice.category`) | Corrected to exact schema fields: `TimetableEntry.periodIndex`, `ExamSchedule.{examCode,title,session,startDate,endDate,status}`, `Notice.tag`. |

---

## 3. Files Modified & Created

**Created:**
- [chatbot-query.dto.ts](file:///d:/campus/backend/src/chatbot/dto/chatbot-query.dto.ts)
- [chatbot-rate-limiter.service.ts](file:///d:/campus/backend/src/chatbot/chatbot-rate-limiter.service.ts)
- [test_chatbot_phase03.ts](file:///d:/campus/backend/test_chatbot_phase03.ts)
- [chatbotPhase03.test.mjs](file:///d:/campus/frontend/tests/chatbotPhase03.test.mjs)
- [PHASE_0_3_REPORT.md](file:///d:/campus/project-audit/PHASE_0_3_REPORT.md)
- [CHATBOT_PRIVACY_POLICY.md](file:///d:/campus/project-audit/CHATBOT_PRIVACY_POLICY.md)
- [CHATBOT_ROLE_ACCESS_MATRIX.md](file:///d:/campus/project-audit/CHATBOT_ROLE_ACCESS_MATRIX.md)
- [CHATBOT_TEST_RESULTS.md](file:///d:/campus/project-audit/CHATBOT_TEST_RESULTS.md)

**Modified:**
- [chatbot.module.ts](file:///d:/campus/backend/src/chatbot/chatbot.module.ts)
- [chatbot.controller.ts](file:///d:/campus/backend/src/chatbot/chatbot.controller.ts)
- [chatbot.service.ts](file:///d:/campus/backend/src/chatbot/chatbot.service.ts)
- [api.js](file:///d:/campus/frontend/src/services/api.js)
- [ApnaAIChatbot.jsx](file:///d:/campus/frontend/src/components/Chatbot/ApnaAIChatbot.jsx)
- [chatbot.test.js](file:///d:/campus/frontend/tests/chatbot.test.js)
- [.env.example](file:///d:/campus/.env.example)
- [backend/.env.example](file:///d:/campus/backend/.env.example)

---

## 4. Gemini Integration Status

- **Current Default:** **DISABLED** (`CHATBOT_GEMINI_ENABLED=false`)
- **Opt-In Requirement:** Requires BOTH `CHATBOT_GEMINI_ENABLED=true` AND a backend-only `GEMINI_API_KEY`.
- **Data Boundary:** Private academic, financial, identity, attendance, marks, hostel, complaint, and admission queries **NEVER** leave the backend or touch Gemini.
- **Fallback:** On timeout (`CHATBOT_GEMINI_TIMEOUT_MS`, default `5000ms`), HTTP error, or network outage, returns a safe deterministic campus response with no internal error details leaked.

---

## 5. Required Environment Variable Names (No Values Shown)

| Variable | Default | Purpose |
|---|---|---|
| `CHATBOT_GEMINI_ENABLED` | `false` | Master opt-in switch for external Gemini API calls |
| `GEMINI_API_KEY` | *(empty)* | Backend-only Google Gemini API key (never exposed to `VITE_*`) |
| `CHATBOT_GEMINI_TIMEOUT_MS` | `5000` | `AbortController` timeout for Gemini requests |
| `CHATBOT_MAX_MESSAGE_LENGTH` | `600` | Maximum allowed user message character length |
| `CHATBOT_RATE_LIMIT_MAX` | `20` | Max chatbot queries per user per window |
| `CHATBOT_RATE_LIMIT_WINDOW_MS` | `60000` | Sliding rate-limit window duration in milliseconds |

---

## 6. Build & Test Verification Summary

- **Backend `test_chatbot_phase03.ts`:** **20 / 20 PASS**
- **Backend `test_rbac_phase02.ts` (regression):** **16 / 16 PASS**
- **Backend `test_auth_phase01.ts` (regression):** **17 / 17 PASS**
- **Frontend `chatbotPhase03.test.mjs`:** **3 / 3 PASS**
- **Frontend `chatbot.test.js`:** **3 / 3 PASS**
- **Backend `tsc --noEmit` & `tsc -p backend/tsconfig.build.json`:** **PASS (0 errors)**
- **Frontend `esbuild.transformSync` (`ApnaAIChatbot.jsx`, `api.js`):** **PASS (0 errors)**
- **Frontend `vite build`:** **Unverified** — pre-existing sandbox stall on `transforming...`; run `npm --prefix frontend run build` locally to confirm final bundle output.

---

## 7. Remaining Limitations & Pending Institutional Approval Decisions

1. **In-memory rate limiter:** Resets on server restart and is single-instance; migrate to Redis if running multiple backend replicas on Render.
2. **Client-side history only:** Chat transcripts are scoped per `account.id` in browser `localStorage` (capped at 20, cleared on logout/`401`). No server-side `AiChatSession`/`AiChatMessage` DB table exists yet.
3. **Institutional approvals needed:**
   - Formal sign-off before enabling `CHATBOT_GEMINI_ENABLED=true` in production (external data processing policy).
   - Server-side chat audit/retention duration policy (if GIFT Autonomous requires retaining AI queries for compliance).
   - Faculty class-assignment granularity vs department-level low-attendance visibility.
   - Multi-hostel `assignedHostel` schema column (`StaffProfile`) for strict warden-to-block database scoping.

*(Stopped cleanly after Phase 0.3 — Phase 0.4 has NOT been started.)*

