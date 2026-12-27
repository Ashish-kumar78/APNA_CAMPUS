# APNA CAMPUS — Full Regression Results (Phase 0.6)

**Date:** 22 December 2026  
**Honest Reporting:** Passed, failed, non-Vitest script files, and unverified items are separated explicitly.

---

## 1. Backend Security & Compilation Results

| Suite / Check | Status | Passed | Failed | Notes |
|---|---|---:|---:|---|
| `test_auth_phase01.ts` | **PASS** | **17** | **0** | Phase 0.1 Auth Core Hardening |
| `test_rbac_phase02.ts` | **PASS** | **16** | **0** | Phase 0.2 Centralized RBAC & Record Scoping |
| `test_chatbot_phase03.ts` | **PASS** | **20** | **0** | Phase 0.3 AI Chatbot Privacy & RBAC |
| `test_security_phase06.ts` | **PASS** | **10** | **0** | Phase 0.6 Headers, Rate Limit, Upload Policy, Exception Filter |
| `tsc -p backend/tsconfig.build.json` | **PASS** | — | **0 errors** | Clean production build |
| `prisma validate --schema=backend/prisma/schema.prisma` | **PASS** | — | — | Valid `5.22.0` schema |
| `prisma generate` (default path) | **BLOCKED (`EPERM`)** | — | — | External process locks `query_engine-windows.dll.node`; isolated client OK |

**Backend Automated Tests Total:** **`63 / 63 PASS`** (`0` failed).

---

## 2. Full Frontend Vitest Suite (`npx vitest run` — All 117 Files)

| Metric | Count |
|---|---:|
| Total test files discovered | **117** |
| Files **passed** | **84** |
| Files **failed** | **33** |
| — *Category A: `node:test` / standalone scripts (no Vitest `describe`/`it` suite)* | **16** |
| — *Category B: Assertion or runtime/path failures* | **17** |
| Total Vitest test cases executed | **694** |
| Test cases **passed** | **676** |
| Test cases **failed** | **18** |
| Test cases skipped / pending | **0** |

### Category A — 16 Non-Vitest Script Files (`No test suite found` — run via `node --test`, not Vitest)
1. `calendarCompleteIntegration.test.mjs`
2. `canteenFullIntegration.test.mjs`
3. `hostelAdminIntegration.test.mjs`
4. `hostelAttendanceAdminEditAndWardenSync.test.mjs`
5. `hostelAttendanceStudentDateSync.test.mjs`
6. `hostelBackendSyncAndWardenReassign.test.mjs`
7. `hostelBuildingsBlocksActionsSync.test.mjs`
8. `hostelStaffRosterWardenSync.test.mjs`
9. `transportFullIntegration.test.mjs`
10. `wardenCurfewPolicyPermission.test.mjs`
11. `wardenDocumentsPdfIntegration.test.mjs`
12. `wardenDutyLeaveIntegration.test.mjs`
13. `wardenDynamicDropdownAndLeaveUI.test.mjs`
14. `wardenPendingTasksIntegration.test.mjs`
15. `wardenPhotoAndGenderSync.test.mjs`
16. `wardenTakeAttendanceFlow.test.mjs`

### Category B — 17 Assertion / Runtime Failure Files (All Pre-Existing — Zero Regressions from Phase 0.6)
- **Outdated relative paths after folder/migration moves (5):**
  - `calendarNotesAndReminders.test.mjs` (missing compiled `backend/dist/src/...`)
  - `calendarNoteTimeFields.test.mjs` (looks for moved migration path in `frontend/prisma/...`)
  - `complaintSupportingDocCrossRoleSync.test.mjs` (doubled `frontend/frontend/src/...` path)
  - `headerLanguageThemePreferences.test.mjs` (missing `backend/dist/src/...`)
  - `hostelIndentWardenUiSync.test.mjs` (missing `HostelInventorySection.jsx`)
- **Obsolete demo/old-RBAC expectations (4):**
  - `messMenuStep2.test.mjs` (expects old `demo accounts` wiring removed in Phase 0.1)
  - `securityAcceptanceStep9.test.mjs` (expects old RBAC policy text)
  - `securityRoleStep1.test.mjs` (expects old RBAC policy text)
  - `staffLabRoleAuthRoutingStep1.test.mjs` (expects old `RolesGuard` wording)
- **Pre-existing UI/store assertions (8):**
  - `admissions_and_erp.test.js`, `fixedSidebarSuite.test.mjs`, `hostelComplexAndRoster.test.js`, `messNoticesStep6.test.mjs`, `messReportsStep7.test.mjs`, `overnightLeavesAndDashboardStats.test.js`, `residentLeaveCrossRoleSync.test.mjs`, `roomDeleteSync.test.js`

---

## 3. Frontend Build & TypeScript Verification

| Check | Result | Output |
|---|---|---|
| `frontend npx tsc --noEmit` | **PASS (`EXIT 0`)** | **0 errors** (`strict: true`) |
| `npm --prefix frontend run build` | **PASS (`EXIT 0`)** | `2,953` modules transformed in `1m` (`18,124.50 kB` unminified / `2,844.40 kB` gzip) |

---

## 4. Prior Verified Foundation Checks (Not Re-Run in Phase 0.6)

- **Neon `apna_campus_dev` clean baseline & seed (Phase 0.4C):** `134` app tables, `18` enums, `65` FKs, `228` explicit indexes, `147` users / `22` roles, `0` drift, `22/22` live DB logins (incl. 3 hotspot retries), restart persistence `persisted: true`.
- **Encrypted backup & isolated PG 18.3 restore (Phase 0.5):** `520,032` B AES-256-CBC archive, SHA-256 passed, `735` TOC lines, `1,807` Neon `pg_attver` lines filtered, full row/FK/migration fidelity (`allChecksPassed: true`).
- **Unverified:** Live end-to-end browser UI clicks across all 22 portals (manual smoke check recommended once user starts local dev servers).

