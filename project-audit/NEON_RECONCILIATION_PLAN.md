# APNA CAMPUS — Neon PostgreSQL Reconciliation Plan (Phase 0.4B Prep)

**Live Neon Database:** **NOT MODIFIED in Phase 0.4A.**  
**Purpose:** Safe, zero-data-loss procedure to reconcile live Neon PostgreSQL with `backend/prisma/schema.prisma` once approved.

---

## 1. Neon Configuration Review

| Setting | Current State | Recommended Production Standard |
|---|---|---|
| **`DATABASE_URL` (pooled)** | Used by `prisma.service.ts` | Use Neon **pooled** endpoint (`-pooler`) with `?sslmode=require&pgbouncer=true&connection_limit=10` |
| **`DIRECT_URL` (unpooled)** | **Missing from `schema.prisma`** (documented in `.env.example` & `render.yaml`) | Add `directUrl = env("DIRECT_URL")` in `backend/prisma/schema.prisma` during Phase 0.4B so `prisma migrate deploy` runs over unpooled direct connection (prevents PgBouncer prepared-statement/advisory-lock issues) |
| **SSL Mode** | `main.ts` appends `sslmode=require` dynamically | Explicitly include `?sslmode=require` in both `DATABASE_URL` and `DIRECT_URL` |
| **Connection Lifecycle** | `prisma.service.ts` has 8-attempt backoff retry + `executeWithRetry()` | Keep retry logic; upgrade `/api/health` in Phase 1/4 to run `SELECT 1` (`503` if DB unreachable) |
| **Environment Separation** | Single `DATABASE_URL` | Separate Neon projects/branches: **dev**, **staging**, **production** + disposable `TEST_DATABASE_URL` for CI |
| **Startup Behavior** | `render.yaml` previously ran `prisma migrate deploy \|\| true` | **Fixed in Phase 0.4A:** `render.yaml` now runs `npm run start:prod` only; migrations run as an explicit pre-deploy release step |

---

## 2. Step-by-Step Reconciliation Procedure (Execute ONLY in Phase 0.4B After Approval)

1. **Snapshot Live Neon:** Create a named Neon branch `backup-pre-0-4b-YYYYMMDD` **AND** export an encrypted `pg_dump --format=custom` off-platform.
2. **Create Disposable Staging Branch:** Fork Neon `staging-reconcile-0-4b` from production (contains exact live schema + row counts).
3. **Compute Exact Live Delta (Read-Only):**
   ```bash
   npx prisma migrate diff \
     --from-url "$NEON_STAGING_DIRECT_URL" \
     --to-schema-datamodel backend/prisma/schema.prisma \
     --script > live_delta.sql
   ```
4. **Inspect `live_delta.sql` Line by Line:**
   - Reject ANY `DROP TABLE`, `DROP COLUMN`, `ALTER COLUMN ... TYPE` that risks truncation/loss.
   - Verify all missing enums (`SCHOLARSHIP`, `SECURITY`, `MESS_MANAGER`, `AccountStatus`, etc.) and missing tables/columns are purely additive (`IF NOT EXISTS`).
5. **Apply Additive Delta to Staging Branch & Verify:**
   - Compare row counts before/after across critical tables (`User`, `Student`, `Faculty`, `AssessmentMark`, `AttendanceRecord`, `FeeTransaction`, `WorkflowRequest`, `Applicant`, `HostelComplaint`, `AuditLog`).
   - Run `prisma migrate diff --from-url "$NEON_STAGING_DIRECT_URL" --to-schema-datamodel backend/prisma/schema.prisma` → must return **empty diff**.
   - Run backend smoke tests against staging branch (login, `/auth/me`, marks, attendance, fees, complaints, chatbot, bonafide).
6. **Baseline Migration History (ONLY after staging passes 100%):**
   - Archive legacy 14 migrations to `backend/prisma/migrations_legacy_archive/`.
   - Promote `proposed_fresh_install_baseline.sql` into `backend/prisma/migrations/20261222000000_baseline_v1/migration.sql`.
   - Test **fresh empty DB**: `prisma migrate deploy` exits `0` + repeated run shows `No pending migrations`.
   - On live Neon (during scheduled maintenance window, after fresh backup + delta apply):
     ```bash
     npx prisma migrate resolve --applied 20261222000000_baseline_v1
     npx prisma migrate status
     ```
7. **Post-Cutover Verification:** Verify row counts unchanged, API `/api/health` green, monitor error logs for 48 hours.

