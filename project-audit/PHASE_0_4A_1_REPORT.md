# APNA CAMPUS — Phase 0.4A.1 Report: Isolated DB Verification & Dev Environment Recovery

**Date:** 22 December 2026  
**Target Institution:** GIFT Autonomous College, Bhubaneswar  
**Live Neon Safety Guarantee:** **UNTOUCHED.** Zero connections, writes, migrations, resets, seeds, or credential changes against live Neon.

---

## 1. Executive Summary

Phase 0.4A.1 verified the database schema and migration workflow on a **real, isolated, localhost-only PostgreSQL 18.3 instance (`127.0.0.1:5439`)**, resolved all **99 frontend TypeScript errors → 0**, confirmed the **frontend Vite production build succeeds (`exit 0`)**, generated an **isolated Prisma Client (`GEN_EXIT=0`)**, and caught **two critical real-world migration bugs** before Phase 0.4B:

1. **UTF-8 BOM (`0xEF 0xBB 0xBF`) in `proposed_fresh_install_baseline.sql`** caused `prisma migrate deploy` to fail with `P3018 / 42601` (fixed → both `migrate deploy` runs now exit `0`).
2. **`proposed_idempotent_reconciliation.sql` failed on real historical schema (`ERROR: column "campusIdentity" does not exist`)** because `CREATE TABLE IF NOT EXISTS` skips missing columns and enum values (`Role.{SCHOLARSHIP, SECURITY, MESS_MANAGER}`). Verified replacement: `prisma migrate diff`-generated delta upgrade ([historical_to_schema_delta_reference.sql](file:///d:/campus/backend/prisma/migrations_review/historical_to_schema_delta_reference.sql)), which upgraded the historical 72-table DB to **134 tables / 18 enums / 65 FKs / 362 indexes** with **zero drift** and **live Prisma Client success**.

---

## 2. Final Scorecard

| Area | Status | Evidence |
|---|---|---|
| Prisma default `generate` | **BLOCKED (`EBUSY` / `EPERM`)** | External process holds `query_engine-windows.dll.node` |
| Prisma isolated `generate` | **PASSED (`exit 0`, `1.70s`)** | `backend/.prisma-isolated-gen/client` |
| Isolated PostgreSQL env | **PASSED (Local PG 18.3)** | Docker daemon stopped; PG 18.3 run on `127.0.0.1:5439` |
| Baseline DDL (`proposed_fresh_install_baseline.sql`) | **PASSED (BOM stripped)** | **134** tables, **18** enums, **65** FKs, **228** explicit + **134** PK = **362** PG indexes |
| Fresh `prisma migrate deploy` (×2) + `status` | **PASSED (`d1=0`, `d2=0`, `status=0`)** | Zero drift (`-- This is an empty migration.`) |
| Legacy 14-migration replay | **REPRODUCED (12/14 ok, 2 fatal)** | `AuditLog.action` exists & `calendar_notes` missing |
| Data preservation (naive recon SQL) | **FAILED (`exit 3`)** | Missing `User.campusIdentity` & 3 `Role` enum values |
| Data preservation (`migrate diff` delta) | **PASSED (`exit 0`)** | All rows, PKs, password hashes, FKs, & Prisma Client OK |
| 16-point DB test suite | **15 / 16 PASSED** *(1 failed on naive recon SQL; passed via delta)* | [ISOLATED_DATABASE_RESULTS.md](./ISOLATED_DATABASE_RESULTS.md) |
| Backend Auth Phase 0.1 | **17 / 17 PASS** | No regressions |
| Backend RBAC Phase 0.2 | **16 / 16 PASS** | No regressions |
| Backend Chatbot Phase 0.3 | **20 / 20 PASS** | No regressions |
| Backend `tsc` + `tsconfig.build.json` | **PASS (0 errors)** | Clean |
| Frontend `tsc --noEmit` | **PASS (0 errors, down from 99)** | Strict mode preserved |
| Frontend `npm run build` | **PASS (`exit 0`)** | 2,952 modules, `18.12 MB` unminified (`2.84 MB` gzip) |
| Frontend Vitest (5 suites) | **26 / 26 PASS** | All 5 files passed |
| Neon read-only audit script | **READY (NOT executed)** | [neon-readonly-audit.sql](file:///d:/campus/scripts/neon-readonly-audit.sql) |

---

## 3. Deliverables Created

- [PHASE_0_4A_1_REPORT.md](file:///d:/campus/project-audit/PHASE_0_4A_1_REPORT.md)
- [ISOLATED_DATABASE_RESULTS.md](file:///d:/campus/project-audit/ISOLATED_DATABASE_RESULTS.md)
- [PRISMA_GENERATION_REPORT.md](file:///d:/campus/project-audit/PRISMA_GENERATION_REPORT.md)
- [DATA_PRESERVATION_REPORT.md](file:///d:/campus/project-audit/DATA_PRESERVATION_REPORT.md)
- [FRONTEND_BUILD_REPORT.md](file:///d:/campus/project-audit/FRONTEND_BUILD_REPORT.md)
- [docker-compose.test.yml](file:///d:/campus/docker-compose.test.yml), [.env.test.example](file:///d:/campus/.env.test.example)
- [setup-test-db.ps1](file:///d:/campus/scripts/setup-test-db.ps1), [verify-test-db.ps1](file:///d:/campus/scripts/verify-test-db.ps1), [cleanup-test-db.ps1](file:///d:/campus/scripts/cleanup-test-db.ps1)
- [neon-readonly-audit.sql](file:///d:/campus/scripts/neon-readonly-audit.sql) *(134 expected tables, zero PII)*
- [historical_to_schema_delta_reference.sql](file:///d:/campus/backend/prisma/migrations_review/historical_to_schema_delta_reference.sql)

---

## 4. Remaining Blockers & Phase 0.4B Readiness Recommendation

**Recommendation: `READY FOR PHASE 0.4B STAGING DRY-RUN` (NOT yet ready for live Neon writes).**

### Remaining Blockers Before Touching Live Neon:
1. Stop external process locking `backend/node_modules/.prisma/client/query_engine-windows.dll.node` and run default `npm run prisma:clean && npx prisma generate`.
2. Export live Neon read-only metadata using [neon-readonly-audit.sql](file:///d:/campus/scripts/neon-readonly-audit.sql) on a **Neon staging branch** and confirm which of the 14 legacy migrations are recorded in `_prisma_migrations`.
3. Generate the real **`live_neon_staging -> schema.prisma`** delta via `prisma migrate diff` (never apply `proposed_idempotent_reconciliation.sql` or `historical_to_schema_delta_reference.sql` blindly).
4. Take an encrypted `pg_dump` backup + Neon branch snapshot before any Phase 0.4B maintenance window.
5. Note separate app-layer persistence debt for Phase 1 (`faculty.service.ts` in-memory attendance sessions, `WorkflowRequest` fee workaround, JSON flat-file stores, and duplicate root `prisma/schema.prisma`).

*(Stopped strictly before making any changes to live Neon PostgreSQL.)*

