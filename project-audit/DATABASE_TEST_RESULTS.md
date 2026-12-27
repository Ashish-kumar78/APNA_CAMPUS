# APNA CAMPUS — Database Verification & Test Results (Phase 0.4A)

**Date:** 22 December 2026  
**Live Neon DB Status:** **UNTOUCHED** (zero writes, zero migrations, zero seeds, zero resets).  
**Isolated PostgreSQL Availability:** `TEST_DATABASE_URL` = **Not Set** | `psql`/`postgres`/`pg_isready` = **Not Installed** | Docker Daemon = **Not Running**.

---

## 1. Non-Destructive Prisma CLI Checks

| Command | Result | Details |
|---|---|---|
| `prisma -v` | **PASS** | Prisma `5.22.0` / `@prisma/client` `5.22.0` (Node `v22.19.0`) |
| `prisma validate --schema=backend/prisma/schema.prisma` | **PASS** | `The schema at backend\prisma\schema.prisma is valid 🚀` |
| `prisma migrate diff --from-empty --to-schema-datamodel ... --script` | **PASS** | Generated `122,956`-char `proposed_fresh_install_baseline.sql` offline |
| `prisma generate --schema=backend/prisma/schema.prisma` | **BLOCKED (`EPERM`)** | Windows file lock on `query_engine-windows.dll.node` (another local process / sandbox lock prevented atomic rename — did NOT kill user processes) |

---

## 2. Static Baseline SQL Coverage Verification (`baseline_verification.json`)

| Check | Expected | Verified in `proposed_fresh_install_baseline.sql` | Status |
|---|---:|---:|---|
| Models / Tables | 134 | **134 (100.0%)** | **PASS (static)** |
| Enums | 18 | **18 (100.0%)** | **PASS (static)** |
| Foreign Keys | 65 | **65** | **PASS (static)** |
| Indexes (incl. unique) | 228 | **228** | **PASS (static)** |
| Missing tables | 0 | **0 (`[]`)** | **PASS (static)** |

---

## 3. 16-Point Isolated Database Test Checklist (Honest Reporting)

Because **no isolated local PostgreSQL instance or `TEST_DATABASE_URL` is available** (and live `DATABASE_URL` was strictly prohibited from substitution), **live PostgreSQL execution checks 1–16 are honestly marked `UNVERIFIED` pending an isolated PostgreSQL / Neon test branch in Phase 0.4B**:

| # | Verification Item | Status | Notes |
|---|---|---|---|
| 1 | Fresh DB migration succeeds | **UNVERIFIED (no isolated PG)** | Baseline SQL ready & static-verified (`134/134` tables) |
| 2 | All 134 expected tables exist | **PASS (static) / UNVERIFIED (live)** | Confirmed in `proposed_fresh_install_baseline.sql` |
| 3 | Expected columns exist | **UNVERIFIED (no isolated PG)** | `prisma validate` passed |
| 4 | Foreign keys valid | **PASS (static) / UNVERIFIED (live)** | `65` FKs present in baseline DDL |
| 5 | Unique constraints work | **UNVERIFIED (no isolated PG)** | Requires live PG test |
| 6 | Required indexes exist | **PASS (static) / UNVERIFIED (live)** | `228` indexes in baseline DDL; 73 models still lack `@@index` in schema |
| 7 | User–Student relationship works | **PASS (mocked) / UNVERIFIED (live)** | Verified in `test_auth_phase01.ts` |
| 8 | User–Faculty relationship works | **PASS (mocked) / UNVERIFIED (live)** | Verified in `test_chatbot_phase03.ts` |
| 9 | Attendance persistence | **UNSUPPORTED / BROKEN** | `faculty.service.ts` stores sessions in memory only (Phase 1 fix) |
| 10 | Marks persistence | **PASS (mocked) / UNVERIFIED (live)** | `marks.service.ts` allowlist & approval filter tested |
| 11 | Fee persistence | **PARTIAL (workaround)** | Live code uses `WorkflowRequest` rather than `FeeTransaction` |
| 12 | Invalid relationships rejected | **UNVERIFIED (no isolated PG)** | Requires live PG FK constraint test |
| 13 | Repeated `migrate deploy` idempotent | **UNVERIFIED (no isolated PG)** | Legacy chain fails on fresh DB; proposed baseline ready |
| 14 | Schema & migrated DB consistent | **UNVERIFIED (no live diff run)** | Legacy chain has 62 missing tables + 13 enum drifts |
| 15 | Existing synthetic records survive upgrade | **UNVERIFIED (no isolated PG)** | Must be tested on disposable Neon branch in Phase 0.4B |
| 16 | Transaction rollback works | **UNVERIFIED (no isolated PG)** | Requires live PG test |

---

## 4. Regression & Build Results

- **Backend `test_auth_phase01.ts`**: **17 / 17 PASS**
- **Backend `test_rbac_phase02.ts`**: **16 / 16 PASS**
- **Backend `test_chatbot_phase03.ts`**: **20 / 20 PASS**
- **Frontend Vitest (5 files)**: **26 / 26 PASS** (`authPhase01.test.mjs`, `rbacPhase02.test.mjs`, `chatbotPhase03.test.mjs`, `chatbot.test.js`, `securityRoleAuthRoutingStep1.test.mjs`)
- **Backend `tsc -p backend/tsconfig.json --noEmit`**: **PASS (0 errors)**
- **Backend `tsc -p backend/tsconfig.build.json`**: **PASS (0 errors)**
- **Pre-existing Frontend Notes**: Frontend `tsc` has 99 pre-existing errors in CCTV/video modules (`src/components/cctv/*`, `recordingService.ts`, `vlaserService.ts`); `vite build` hung inside the Windows sandbox and remains **UNVERIFIED**.

*(See [PHASE_0_4A_REPORT.md](./PHASE_0_4A_REPORT.md) for the full Phase 0.4A summary.)*
