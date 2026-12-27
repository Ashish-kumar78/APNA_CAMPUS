# APNA CAMPUS — Phase 0.4A Report: Prisma Migration Repair & Database Consistency Verification

**Date:** 22 December 2026  
**Target Institution:** GIFT Autonomous College, Bhubaneswar  
**Database:** Neon PostgreSQL | **ORM:** Prisma `5.22.0` (unchanged)  
**Live Neon Safety Guarantee:** **UNTOUCHED.** Zero writes, zero resets, zero `db push`, zero `migrate deploy`, zero seeds, zero `--accept-data-loss`, zero credential exposure.

---

## 1. Executive Metrics (Before vs. After Phase 0.4A Review Artifacts)

| Metric | Legacy Migrations (Before) | Proposed Baseline SQL (Review Artifact) |
|---|---:|---:|
| **Authoritative Schema** | `backend/prisma/schema.prisma` | `backend/prisma/schema.prisma` *(stale root `prisma/schema.prisma` flagged)* |
| **Total Prisma Models** | **134** | **134** |
| **Total Enums** | **18** *(13 with drift vs migrations)* | **18 (100% covered)** |
| **Total Expected Tables** | **134** | **134** |
| **Tables Covered in SQL** | **72 (53.7%)** | **134 (100.0%)** |
| **Missing Tables** | **62 (46.3%)** | **0 (in proposed baseline)** |
| **Broken / Conflicting Migrations** | **2 fatal crashes + 1 duplicate timestamp** *(all preserved unmodified to protect checksums)* | **0 in proposed clean baseline** *(ready for Phase 0.4B promotion)* |
| **Isolated Models (0 FK in/out)** | **77 (57.5%)** | Documented for normalization phase |
| **Models with NO `@@index`** | **73 (54.5%)** | Documented for indexing phase |
| **Models with `Float` money/metrics** | **22** | Documented for `Decimal(12,2)` migration |
| **Models with `String` date/time fields** | **107** | Documented for `DateTime`/`Date` migration |
| **Fresh DB Migration Execution** | **Would fail twice** | **UNVERIFIED (no isolated PostgreSQL / Docker daemon available)** |
| **Schema Drift vs Live Neon** | Unverified (live DB read-only rule) | Pending Neon staging branch delta in Phase 0.4B |

---

## 2. Files Created & Modified

**Created (Reviewable Migration Artifacts — NOT auto-applied):**
- [proposed_fresh_install_baseline.sql](file:///d:/campus/backend/prisma/migrations_review/proposed_fresh_install_baseline.sql) — `122,956` chars, offline `prisma migrate diff --from-empty` (`134/134` tables, `18/18` enums, `65` FKs, `228` indexes)
- [proposed_idempotent_reconciliation.sql](file:///d:/campus/backend/prisma/migrations_review/proposed_idempotent_reconciliation.sql) — additive `IF NOT EXISTS` + `duplicate_object`-guarded review script
- `backend/prisma/migrations_review/analyze_schema.cjs`, `build_reconciliation.cjs`, `generate_inventory_md.cjs`
- `backend/prisma/migrations_review/static_audit.json`, `model_inventory.json`, `baseline_verification.json`

**Created (7 Required Reports in `project-audit/`):**
- [PHASE_0_4A_REPORT.md](file:///d:/campus/project-audit/PHASE_0_4A_REPORT.md)
- [DATABASE_MODEL_INVENTORY.md](file:///d:/campus/project-audit/DATABASE_MODEL_INVENTORY.md) *(complete 134-row table)*
- [MIGRATION_REPAIR_PLAN.md](file:///d:/campus/project-audit/MIGRATION_REPAIR_PLAN.md)
- [DATABASE_RELATIONSHIP_REPORT.md](file:///d:/campus/project-audit/DATABASE_RELATIONSHIP_REPORT.md)
- [DATABASE_TEST_RESULTS.md](file:///d:/campus/project-audit/DATABASE_TEST_RESULTS.md)
- [NEON_RECONCILIATION_PLAN.md](file:///d:/campus/project-audit/NEON_RECONCILIATION_PLAN.md)
- [DATABASE_ROLLBACK_PLAN.md](file:///d:/campus/project-audit/DATABASE_ROLLBACK_PLAN.md)

**Modified:**
- [render.yaml](file:///d:/campus/render.yaml) — removed `npx prisma migrate deploy || true`; `startCommand` is now `npm run start:prod` only (migrations run explicitly in CI/CD release step); added `DIRECT_URL` (`sync: false`), `CHATBOT_GEMINI_ENABLED="false"`, `healthCheckPath: /api/health`; switched off free Render DB resource to external Neon config.
- [.env.example](file:///d:/campus/.env.example) & [backend/.env.example](file:///d:/campus/backend/.env.example) — documented `DATABASE_URL` (pooled Neon URL), `DIRECT_URL` (unpooled migration URL), and `TEST_DATABASE_URL` (isolated test DB).

---

## 3. Prisma Validation, Build & Regression Results

| Check | Result | Notes |
|---|---|---|
| `prisma -v` | **PASS** | Prisma `5.22.0` |
| `prisma validate --schema=backend/prisma/schema.prisma` | **PASS** | Valid schema |
| `prisma migrate diff --from-empty` (offline) | **PASS** | 134/134 tables, 18/18 enums, 65 FKs, 228 indexes |
| `prisma generate` | **BLOCKED (`EPERM`)** | Windows file lock on `query_engine-windows.dll.node` — left running user processes untouched |
| Backend `test_auth_phase01.ts` | **17 / 17 PASS** | No regressions |
| Backend `test_rbac_phase02.ts` | **16 / 16 PASS** | No regressions |
| Backend `test_chatbot_phase03.ts` | **20 / 20 PASS** | No regressions |
| Backend `tsc -p backend/tsconfig.json --noEmit` | **PASS (0 errors)** | Clean |
| Backend `tsc -p backend/tsconfig.build.json` | **PASS (0 errors)** | Clean |
| Frontend Vitest Suites (5 files: `authPhase01`, `rbacPhase02`, `chatbotPhase03`, `chatbot`, `securityRoleAuthRoutingStep1`) | **26 / 26 PASS** | All 5 test files passed |
| Isolated PostgreSQL Migration Execution | **UNVERIFIED** | `TEST_DATABASE_URL` unset, no local `psql`/`postgres`, Docker daemon stopped |

---

## 4. Remaining Risks, Approvals Needed & Exact Prerequisites for Phase 0.4B

### Remaining Risks
1. Legacy 14 migrations still sit in `backend/prisma/migrations/` until Phase 0.4B approval (do NOT run `prisma migrate deploy` on a fresh DB until baselined!).
2. Live Neon schema vs `backend/prisma/schema.prisma` exact diff has NOT been measured yet (read-only rule).
3. `backend/prisma/schema.prisma` still lacks `directUrl = env("DIRECT_URL")`, `StaffProfile` model, `HostelAllocation`, `AttendanceSession`/`StudentAttendance`, normalized `Assessment`/`Exam`/`Scholarship` tables, and `Decimal`/`DateTime` types.
4. Stale duplicate `prisma/schema.prisma` (47.1 KB) at repo root still exists.
5. `canteen_erp_store.json`, `transport_store.json`, `calendar_notes_store.json`, `user_preferences_store.json` still bypass PostgreSQL.

### Exact Prerequisites Before Executing Phase 0.4B
1. **Provision a disposable PostgreSQL test DB** (local Docker Postgres OR free disposable Neon branch) and set `TEST_DATABASE_URL` (never pointing to live Neon!).
2. **Create a Neon backup branch + encrypted off-site `pg_dump`** of live Neon PostgreSQL.
3. **Export read-only `_prisma_migrations` table** from live Neon to confirm which of the 14 legacy migrations were recorded.
4. **Configure `DIRECT_URL`** (unpooled Neon URL) in Render and local `backend/.env` before adding `directUrl = env("DIRECT_URL")` to `schema.prisma`.
5. **Written approval from GIFT Autonomous tech lead** for:
   - Archiving the 14 legacy migrations & baselining `20261222000000_baseline_v1`
   - Applying any additive `live_delta.sql` on a staging Neon branch first, then live Neon during a maintenance window
   - Removing stale root `prisma/schema.prisma`

*(Stopped strictly after Phase 0.4A — Phase 0.4B has NOT been started and live Neon has NOT been modified.)*
