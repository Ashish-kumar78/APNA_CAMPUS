# APNA CAMPUS — Migration Repair Plan (Phase 0.4A)

**Authoritative Schema:** `backend/prisma/schema.prisma` (134 models, 18 enums)  
**Prisma Version:** `5.22.0` (unchanged)  
**Historical Migrations Preserved:** Yes — **ZERO** historical migration files edited or deleted (preserves `_prisma_migrations` checksums on Neon PostgreSQL).

---

## 1. Root Cause Analysis of Existing 14 Migrations

| # | Migration Directory | Size (B) | Status / Defect |
|---|---|---:|---|
| 1 | `20261010000000_init` | 25,215 | OK (defines 16 `Role` values; omits `SCHOLARSHIP`, `SECURITY`, `MESS_MANAGER`) |
| 2 | `20261018000000_ai_complaint_assignment` | 1,565 | OK |
| 3 | `20261018120000_academic_admission_erp` | 9,663 | OK (adds `ADMISSIONS`, `MAINTENANCE`, `NON_TEACHING` to `Role`) |
| 4 | `20261026000000_internship_cell_id_cards` | 2,453 | OK |
| 5 | `20261026140000_bonafide_certificate_system` | 6,473 | OK |
| 6 | `20261027160000_hostel_complaint_workflow_escalation` | 1,948 | OK |
| 7 | `20261028180000_administration_enterprise_persistence` | 6,009 | OK — adds `AuditLog.{action, target, oldValue, newValue, ipAddress, status}` with `IF NOT EXISTS` + 6 admin tables |
| 8 | **`20261029140000_fix_audit_log_fields`** | 130 | **FATAL CRASH #1:** Re-adds `AuditLog.{action, target, oldValue, newValue}` **without `IF NOT EXISTS`** → fails with PostgreSQL `42701 duplicate_column` on any fresh DB immediately after migration #7! |
| 9 | `20261029210000_food_feedback_and_cleanliness_complaints` | 2,881 | OK |
| 10 | `20261031200000_student_learning_workflow` | 2,592 | OK |
| 11 | `20261031220000_notification_delivery` | 3,523 | OK |
| 12 | **`20261101090000_admission_sequence_and_student_email`** | 1,338 | **DUPLICATE TIMESTAMP** `20261101090000` (shares prefix with #13 — non-deterministic lexical ordering across filesystems) |
| 13 | **`20261101090000_warden_permission_settings`** | 403 | **DUPLICATE TIMESTAMP** `20261101090000` |
| 14 | **`20261105110000_add_calendar_note_times`** | 159 | **FATAL CRASH #2:** Runs `ALTER TABLE "calendar_notes" ADD COLUMN IF NOT EXISTS "start_time"/"end_time"` though **no migration ever creates `calendar_notes`** → fails with PostgreSQL `42P01 undefined_table`! |

### Additional Drift Discovered
- **62 of 134 models (46.3%)** have NO `CREATE TABLE` in any migration (`Transport*` x21, `Chat*`/`Message*` x8, `Timetable*`/`Room*` x8, `Security*`/`Gate*` x7, `Document*`/`Approval*` x5, `StudentComplaint*` x4, `Lab*` x4, `CalendarNote`, `FacultyNotification*` x2, `UserPreference`, `face_attendance_logs`).
- **13 of 18 enums have drift**: 12 entire enums missing from migrations + `Role` missing `SCHOLARSHIP`, `SECURITY`, `MESS_MANAGER`.
- **Duplicate/stale root schema:** `prisma/schema.prisma` (47.1 KB) is out of sync with active `backend/prisma/schema.prisma` (96.9 KB).

---

## 2. Generated Reviewable Repair Artifacts (Zero Live Execution!)

Stored inside `backend/prisma/migrations_review/`:
1. **`proposed_fresh_install_baseline.sql`** (`122,956` chars) — generated offline via `prisma migrate diff --from-empty --to-schema-datamodel backend/prisma/schema.prisma --script`.
   - Verified coverage: **134 / 134 tables (100%)**, **18 / 18 enums (100%)**, **65 foreign keys**, **228 indexes**!
2. **`proposed_idempotent_reconciliation.sql`** — additive, non-destructive `IF NOT EXISTS` + `duplicate_object` guarded version for reviewing/reconciling existing databases without dropping any tables or rows.
3. **`static_audit.json`**, **`model_inventory.json`**, **`baseline_verification.json`** — machine-verifiable JSON evidence.

---

## 3. Recommended Strategy (Dual-Path: Fresh DB + Existing Neon Upgrade)

### Path A — Fresh Database Installation (New Staging / Local / CI DBs)
1. *(After Phase 0.4B sign-off)* Archive the 14 legacy migrations into `backend/prisma/migrations_legacy_archive/` (outside Prisma's active path).
2. Create a single clean baseline migration folder `backend/prisma/migrations/20261222000000_baseline_v1/migration.sql` using `proposed_fresh_install_baseline.sql`.
3. Verify on a **disposable PostgreSQL database**: `prisma migrate deploy` → exit `0`, repeated `prisma migrate deploy` → `No pending migrations`, `prisma migrate diff --from-database --to-schema-datamodel` → empty diff!

### Path B — Existing Live Neon PostgreSQL Upgrade (Zero Data Loss!)
1. **Do NOT delete or reset Neon.** See [NEON_RECONCILIATION_PLAN.md](./NEON_RECONCILIATION_PLAN.md) for the exact step-by-step Neon branch test + `prisma migrate resolve --applied` sequence.
2. Run `prisma migrate diff --from-url "$NEON_BRANCH_URL" --to-schema-datamodel backend/prisma/schema.prisma --script` on a **disposable Neon branch** to capture the exact delta of missing tables/columns/enums on live Neon.
3. Apply ONLY reviewed additive SQL (`CREATE TYPE/TABLE/INDEX IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`) on the branch first, verify row counts & smoke tests, then schedule maintenance window for live Neon.
4. Baseline `_prisma_migrations` using `npx prisma migrate resolve --applied 20261222000000_baseline_v1` **ONLY AFTER** Neon matches `schema.prisma` identically.

---

## 4. Production Deployment Order (Updated `render.yaml`)
1. Back up live Neon (create Neon branch / PITR point + `pg_dump`).
2. Run `npx prisma migrate deploy` explicitly as a **controlled CI/CD release step** using unpooled **`DIRECT_URL`** (never swallowed with `|| true`).
3. Verify schema health check passes.
4. Deploy backend container (`npm run start:prod` — **never** runs migrations or seeds automatically on boot).
5. Verify `/api/health` and core smoke checks.
6. Deploy frontend on Vercel.

