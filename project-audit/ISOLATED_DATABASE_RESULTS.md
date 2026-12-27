# APNA CAMPUS — Isolated PostgreSQL 18.3 Verification Results (Phase 0.4A.1)

**Date:** 22 December 2026  
**Engine Used:** Local isolated **PostgreSQL 18.3 on x86_64-windows** (`C:\Program Files\PostgreSQL\18\bin`), bound strictly to `127.0.0.1:5439` with disposable credentials (`apna_test`).  
**Docker Status:** `docker.exe` & `docker-compose.exe` installed (`29.3.1` / `v5.1.1`), but **Docker Desktop daemon not running** (`npipe:////./pipe/docker_engine` unavailable).  
**Live Neon Safety Guarantee:** **100% UNTOUCHED.** Zero connections or writes to Neon PostgreSQL.

---

## 1. Environment Files Created (Task 2)

- [docker-compose.test.yml](file:///d:/campus/docker-compose.test.yml) — `postgres:16-alpine`, `127.0.0.1:5439`, named volume `apna_campus_test_pgdata`
- [.env.test.example](file:///d:/campus/.env.test.example) — template with `TEST_DATABASE_URL` (localhost only)
- [setup-test-db.ps1](file:///d:/campus/scripts/setup-test-db.ps1) — prefers Docker, falls back to local PostgreSQL 18; blocks `neon.tech`, `render.com`, `supabase.co`, `amazonaws.com`, non-localhost hosts, and `DATABASE_URL` equality
- [verify-test-db.ps1](file:///d:/campus/scripts/verify-test-db.ps1) — read-only metadata & readiness probe
- [cleanup-test-db.ps1](file:///d:/campus/scripts/cleanup-test-db.ps1) — stops/removes only disposable test data

---

## 2. Task 3 — Proposed Baseline Metadata Verification

Applied [proposed_fresh_install_baseline.sql](file:///d:/campus/backend/prisma/migrations_review/proposed_fresh_install_baseline.sql) to empty database `apna_baseline_test` via `psql -v ON_ERROR_STOP=1`:

| Object Type | Expected (Static Audit) | Actual PostgreSQL 18.3 Metadata | Match / Explanation |
|---|---:|---:|---|
| Base tables | **134** | **134** | Exact match |
| Enums | **18** | **18** | Exact match |
| Foreign keys | **65** | **65** | Exact match |
| Explicit indexes (unique + non-unique) | **228** | **228** (`89` unique + `139` non-unique) | Exact match |
| Primary key indexes (auto-created by PG) | *(not in `CREATE INDEX` count)* | **134** | Auto-created by `PRIMARY KEY` |
| **Total `pg_indexes` rows** | — | **362** | `228 explicit + 134 PK = 362` |
| Unique constraints (`table_constraints`) | — | **0** | Prisma emits `CREATE UNIQUE INDEX`, not `ADD CONSTRAINT ... UNIQUE` |
| `prisma migrate diff --from-url ... --to-schema-datamodel` | Empty | **`-- This is an empty migration.`** (`exit 0`) | **ZERO schema drift** |

---

## 3. Task 4 — Fresh `prisma migrate deploy` Workflow (CRITICAL BUG CAUGHT & FIXED)

- **Attempt 1 (before fix):** **FAILED (`P3018 / SQLSTATE 42601`)**:
  `ERROR: syntax error at or near "\u{feff}"` on line 1 (`﻿-- CreateEnum`).
  **Root cause:** `proposed_fresh_install_baseline.sql` had a **UTF-8 BOM (`0xEF 0xBB 0xBF`)** (`122,961` bytes). `psql` silently ignored it, but Prisma's Rust migration engine rejected it!
- **Fix:** Stripped the 3-byte BOM cleanly (`122,958` bytes).
- **Attempt 2 (after BOM removal):**
  - `prisma migrate deploy` Run #1 → **`exit 0`** (applied `20261222000000_baseline_v1`)
  - `prisma migrate deploy` Run #2 → **`exit 0`** (idempotent — no pending migrations)
  - `prisma migrate status` → **`exit 0`** (up to date)
  - Metadata on `apna_mig_deploy_test`: **`135` tables (`134` app + `1` `_prisma_migrations`), `18` enums, `65` FKs, `363` PG indexes (`228` explicit + `134` PK + `1` `_prisma_migrations_pkey`)**.

---

## 4. Legacy 14-Migration Replay (Exact PostgreSQL 18.3 Error Evidence)

Replayed all 14 existing migrations in `backend/prisma/migrations/` unmodified against empty DB `apna_legacy_test`:
- **12 / 14 succeeded (`exit 0`)**
- **2 / 14 failed (`exit 3`)**:
  1. `20261029140000_fix_audit_log_fields` → `ERROR: column "action" of relation "AuditLog" already exists` (line 5)
  2. `20261105110000_add_calendar_note_times` → `ERROR: relation "calendar_notes" does not exist` (line 2)

---

## 5. Task 6 — Complete 16-Point Database Integration Test Results

| # | Test Description | Status | Execution Evidence |
|---|---|---|---|
| 1 | Fresh DB `prisma migrate deploy` succeeds | **PASSED** *(after BOM fix)* | `d1=0` (`P3018` BOM bug fixed first) |
| 2 | All 134 expected tables exist | **PASSED** | `actual=134/134` (excl. `_prisma_migrations`) |
| 3 | Expected columns exist (`AuditLog` & `calendar_notes`) | **PASSED** | `AuditLog_cols=4/4`, `calendar_notes=1/1` |
| 4 | Foreign keys valid | **PASSED** | `actual=65/65` |
| 5 | Unique constraints enforced | **PASSED** | Duplicate `User.email` rejected (`User_email_key`) |
| 6 | Indexes exist | **PASSED** | `228` explicit + `134` PK = `362` total |
| 7 | `User–Student` relationship works | **PASSED** | `stu.cse.test@gift.edu.in->23CSE999` |
| 8 | `User–Faculty` relationship works | **PASSED** | `fac.cse.test@gift.edu.in->FAC-CSE-001` |
| 9 | `AttendanceRecord` persistence | **PASSED** *(DB layer)* | `rows=1` *(note: live `faculty.service.ts` session flow remains in-memory)* |
| 10 | `AssessmentMark` persistence | **PASSED** | `totalMarks=72` |
| 11 | `FeeTransaction` persistence | **PASSED** *(DB layer)* | `amount=45000` *(note: live app also writes `WorkflowRequest`)* |
| 12 | Invalid FK relationship rejected | **PASSED** | Rejected by `AttendanceRecord_studentId_fkey` |
| 13 | Repeated `prisma migrate deploy` idempotent | **PASSED** *(after BOM fix)* | `d2=0`, `status=0` |
| 14 | Schema & migrated DB consistent | **PASSED** | `prisma migrate diff`: `-- This is an empty migration.` |
| 15 | Existing synthetic records survive upgrade | **FAILED (naive recon SQL) / PASSED (`migrate diff` delta)** | See [DATA_PRESERVATION_REPORT.md](./DATA_PRESERVATION_REPORT.md) |
| 16 | Transaction rollback leaves zero leaked rows | **PASSED** | `rollback_exit=0`, `leaked_rows=0` |
| **Bonus** | Isolated Prisma Client `v5.22.0` live query | **PASSED** *(on delta-upgraded DB)* | `PRISMA_CLIENT_OK\|STUDENT\|23CSE999\|1\|1\|1` |

**Summary:** **15 / 16 PASSED**, **1 / 16 FAILED on naive `proposed_idempotent_reconciliation.sql`** (replaced in test with verified `prisma migrate diff` delta upgrade, which **PASSED** with zero drift & live Prisma Client CRUD!).

