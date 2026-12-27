# APNA CAMPUS — Phase 0.4B Report: Neon Read-Only Audit & Clean DB Initialization Prep

**Date:** 22 December 2026  
**Target Institution:** GIFT Autonomous College, Bhubaneswar  
**Strict Safety Guarantee:** **Zero writes** to any Neon database. No `DROP`, `DELETE`, `UPDATE`, `INSERT`, `ALTER`, reset, live `migrate deploy`, or production seeding executed. No credentials printed or committed.

---

## 1. Verified Phase 0.4A.1 Baseline Results (Step 1)

| Check | Actual Verified Result | Notes |
|---|---|---|
| Prisma default `generate` | **BLOCKED (`EBUSY` / `EPERM`)** | External process holds `query_engine-windows.dll.node` |
| Prisma isolated `generate` | **PASSED (`exit 0`, `1.70s`)** | `backend/.prisma-isolated-gen/client` (`v5.22.0`) |
| Docker Desktop / Compose | Installed (`29.3.1`), **daemon NOT running** | Used local isolated **PostgreSQL 18.3** on `127.0.0.1:5439` |
| Fresh `prisma migrate deploy` (×2) | **PASSED (`d1=0`, `d2=0`, `status=0`)** | After stripping UTF-8 BOM (`P3018 / 42601`) |
| 16-point DB integration tests | **15 / 16 PASSED**, 1 failed on naive recon SQL | Delta upgrade (`migrate diff`) **PASSED** |
| Schema drift (isolated baseline) | **ZERO drift** | `-- This is an empty migration.` |
| Data preservation (naive recon SQL) | **FAILED (`exit 3`)** | Missing `User.campusIdentity` & 3 `Role` enum values |
| Data preservation (`migrate diff` delta) | **PASSED (`exit 0`)** | All rows, PKs, password hashes, FKs, & Prisma Client OK |
| Frontend `tsc --noEmit` | **0 errors** (down from 99) | `strict: true` preserved |
| Frontend `npm run build` | **PASSED (`exit 0`)** | 2,952 modules, `18.12 MB` unminified (`2.84 MB` gzip) |
| Backend `tsc` + `tsconfig.build.json` | **PASSED (`exit 0`, 0 errors)** | Clean |

---

## 2. Phase 0.4B Execution Summary (Steps 2–6)

- **Step 2 (Neon Read-Only Audit):** Audited [neon-readonly-audit.sql](file:///d:/campus/scripts/neon-readonly-audit.sql) (100% pure `SELECT`, zero PII). Executed read-only probe against `backend/.env`'s configured Neon endpoint (`postgresql://`, `-pooler.`, `sslmode=require`) with `SET TRANSACTION READ ONLY`. **Result: UNREACHABLE** (`Can't reach database server` on port `5432`, and `Resolve-DnsName` returned empty for both pooled and direct hosts). See [NEON_DATABASE_AUDIT.md](./NEON_DATABASE_AUDIT.md).
- **Step 3 (Schema Comparison):** Built 134-row comparison table in [DATABASE_SCHEMA_COMPARISON.md](./DATABASE_SCHEMA_COMPARISON.md). Live Neon coverage is honestly marked **UNVERIFIED (unreachable)**; legacy 14-migration chain covers **72 / 134 (53.7%)**; staged clean baseline covers **134 / 134 (100.0%)**.
- **Step 4 (Isolated Clean Baseline):** Staged [backend/prisma/migrations_clean_baseline/](file:///d:/campus/backend/prisma/migrations_clean_baseline/20261222000000_baseline_v1/migration.sql) (`122,958` bytes, `hasBom: false`, **134 tables / 18 enums / 65 FKs / 228 explicit indexes**). Active `backend/prisma/migrations/` left untouched.
- **Step 5 (New DB Config):** Created [.env.dev.example](file:///d:/campus/.env.dev.example) for `apna_campus_dev` with `DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`, seed safety vars, and Phase 0.1–0.3 security flags.
- **Step 6 (Idempotent Dev Seed):** Created [seed.dev.ts](file:///d:/campus/backend/prisma/seed.dev.ts) covering **all 22 Prisma `Role` values**, linked `User ↔ Hod / Faculty / Student`, departments, programme, semester, subjects, enrollments, attendance, marks, fee transactions, hostel, and sample complaint. Zero hardcoded passwords, zero `'*'` wildcard permissions, refuses production execution, requires `ALLOW_DEV_SEED=true` + `DEV_SEED_PASSWORD`. Type-check passed (`SEED_TSC_EXIT=0`). **NOT executed** against Neon.

---

## 3. Deliverables Created

- [PHASE_0_4B_REPORT.md](file:///d:/campus/project-audit/PHASE_0_4B_REPORT.md)
- [NEON_DATABASE_AUDIT.md](file:///d:/campus/project-audit/NEON_DATABASE_AUDIT.md)
- [DATABASE_SCHEMA_COMPARISON.md](file:///d:/campus/project-audit/DATABASE_SCHEMA_COMPARISON.md) *(134 rows)*
- [CLEAN_INSTALLATION_PLAN.md](file:///d:/campus/project-audit/CLEAN_INSTALLATION_PLAN.md)
- [backend/prisma/migrations_clean_baseline/](file:///d:/campus/backend/prisma/migrations_clean_baseline/20261222000000_baseline_v1/migration.sql) + `migration_lock.toml`
- [.env.dev.example](file:///d:/campus/.env.dev.example)
- [backend/prisma/seed.dev.ts](file:///d:/campus/backend/prisma/seed.dev.ts)

---

## 4. Exact Next Action Required From You

1. Open the **Neon Console** (https://console.neon.tech) and confirm whether your old endpoint was deleted/suspended, then create the new empty database **`apna_campus_dev`** *(keeping any existing DB untouched)*.
2. Configure **both** pooled `DATABASE_URL` and unpooled `DIRECT_URL` for `apna_campus_dev` in your local `backend/.env.dev` (copied from `.env.dev.example`).
3. Confirm approval to execute [CLEAN_INSTALLATION_PLAN.md](./CLEAN_INSTALLATION_PLAN.md) (promote `migrations_clean_baseline/`, regenerate default Prisma Client after stopping the DLL-locking process, run `prisma migrate deploy`, and optionally run `seed.dev.ts` on `apna_campus_dev`).

*(Stopped cleanly before executing any database modification.)*

