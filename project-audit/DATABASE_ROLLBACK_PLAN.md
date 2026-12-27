# APNA CAMPUS — Database Rollback & Recovery Plan (Phase 0.4A)

**Target:** GIFT Autonomous College, Bhubaneswar (Neon PostgreSQL)

---

## 1. Pre-Change Mandatory Safety Gates
Before ANY schema change or migration runs in Phase 0.4B or later:
1. **Neon Branch Backup:** Create an immutable restore-point branch (`pre-migration-YYYYMMDD-HHMM`).
2. **Logical Off-Site Backup:** Run `pg_dump --format=custom --no-owner` stored encrypted off-Neon (e.g., S3/Cloudflare R2).
3. **Verify Row Counts Baseline:** Capture table row counts for all core tables (`User`, `Student`, `Faculty`, `Hod`, `Applicant`, `AssessmentMark`, `AttendanceRecord`, `FeeTransaction`, `WorkflowRequest`, `HostelComplaint`, `AuditLog`).
4. **Maintenance Window:** Pause write traffic (or display maintenance notice on frontend) during destructive or history-reconciling changes.

---

## 2. Rollback Scenarios

### Scenario A — Additive Migration Fails Mid-Execution
- PostgreSQL DDL is transactional inside single-transaction migrations.
- **Action:** Do NOT deploy new backend code; inspect `_prisma_migrations` for failed row; fix SQL; run `prisma migrate resolve --rolled-back <migration_name>`; re-test on staging branch before retrying.

### Scenario B — Application Error After Additive Schema Change
- Additive tables/columns (`NULL` or safe default) are backward-compatible with the previous backend build.
- **Action:** Roll back Render backend to previous deploy commit; keep new empty tables untouched (no data loss); diagnose and patch forward.

### Scenario C — Data Corruption or Unintended Schema Mutation
- **Action:**
  1. Immediately halt backend writes on Render.
  2. Restore Neon via **Point-in-Time Recovery (PITR)** to the timestamp immediately before the migration **OR** promote the pre-migration Neon branch backup.
  3. If PITR is unavailable (free tier), restore `pg_dump` into a **fresh Neon database** and verify row counts before switching `DATABASE_URL`/`DIRECT_URL`.
  4. Revert Render deployment to last known good commit.
  5. Document root cause and rerun full staging validation.

### Scenario D — `_prisma_migrations` History Mismatch
- **Action:** Never manually delete live rows blindly. Export `SELECT * FROM _prisma_migrations;` first, reconcile exact applied state on a staging branch, and use Prisma's sanctioned `prisma migrate resolve --applied / --rolled-back` commands only after human review.

