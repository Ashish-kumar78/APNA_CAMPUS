# APNA CAMPUS — Phase 1.1 Admission & Regression Test Results

**Date:** 23 December 2026

## 1. Automated Backend Test Suites (**75 / 75 PASS**)

| Suite | Passed | Failed | Result |
|---|---:|---:|---|
| [test_admission_phase11.ts](file:///d:/campus/backend/test_admission_phase11.ts) | **12** | **0** | **PASS** |
| [test_auth_phase01.ts](file:///d:/campus/backend/test_auth_phase01.ts) | **17** | **0** | **PASS** |
| [test_rbac_phase02.ts](file:///d:/campus/backend/test_rbac_phase02.ts) | **16** | **0** | **PASS** |
| [test_chatbot_phase03.ts](file:///d:/campus/backend/test_chatbot_phase03.ts) | **20** | **0** | **PASS** |
| [test_security_phase06.ts](file:///d:/campus/backend/test_security_phase06.ts) | **10** | **0** | **PASS** |

### Key Verified Scenarios in `test_admission_phase11.ts`
1. Save draft & submit via state machine (`APP-YYYY-XXXX`).
2. Reject invalid transition (`SUBMITTED -> ENROLLED`).
3. Reject duplicate `(email, academicYear)` application (`409`).
4. Upload valid PDF to private storage & reject disguised PE (`MZ`) executable.
5. Reject document → `CORRECTION_REQUIRED`, resubmit & verify.
6. Approve admission creates `Student` + unactivated `User` (`isActivated: false`) with **64-char SHA-256 hashed** single-use token & zero hardcoded password; zero fabricated `attendance`/`walletBalance`/`hostelName`.
7. Block duplicate approval on already-`ENROLLED` applicant (`409`).
8. Single-use activation sets bcrypt password (`12` rounds), clears token, rejects reuse.
9. Student profile returns zero fabricated CGPA/attendance/fees/hostel/subjects.
10. Block cross-student access (`403`) & enforce HOD department scoping (`403`).
11. Return DB-backed form options (zero hardcoded fallback programmes).
12. CSV export formats cleanly with formula-injection protection.

## 2. Build, TypeScript & Frontend Test Checks

| Check | Result | Output |
|---|---|---|
| `npx prisma generate --schema=prisma/schema.prisma` | **PASS** | `Generated Prisma Client (v5.22.0)` in **`1.31s`** (`EPERM` lock cleared!) |
| `tsc -p backend/tsconfig.build.json` | **PASS** | **`0` errors** |
| `frontend npx tsc --noEmit` | **PASS** | **`0` errors** |
| Frontend Vitest security suites (5 files) | **PASS** | **`26 / 26` tests (`5.60s`)** |
| `npm --prefix frontend run test:scripts` | **Added** | Wired 16 standalone `node:test` scripts to `node --test` |
| Live Browser E2E click-through | **UNVERIFIED** | Requires interactive browser session against running backend/frontend |
| Real SMTP email delivery | **UNVERIFIED** | SMTP credentials not configured (local `.dev-mailbox/` transport verified) |

