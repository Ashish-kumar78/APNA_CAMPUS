# APNA CAMPUS — Clean Database Initialization Plan (`apna_campus_dev`)

**Date:** 22 December 2026  
**Target Database Name:** `apna_campus_dev` *(new empty Neon database — existing database remains untouched temporarily)*  
**Status:** **Prepared & Staged — NOT Executed**

---

## 1. Staged Clean Baseline Verification

An isolated clean migration directory has been staged **without modifying `backend/prisma/migrations/`**:

- [backend/prisma/migrations_clean_baseline/migration_lock.toml](file:///d:/campus/backend/prisma/migrations_clean_baseline/migration_lock.toml) (`provider = "postgresql"`)
- [backend/prisma/migrations_clean_baseline/20261222000000_baseline_v1/migration.sql](file:///d:/campus/backend/prisma/migrations_clean_baseline/20261222000000_baseline_v1/migration.sql)
  - Size: **`122,958` bytes** | UTF-8 BOM: **`false`**
  - `CREATE TABLE`: **134**
  - `CREATE TYPE` (enums): **18** (incl. all 22 `Role` values)
  - `FOREIGN KEY`: **65**
  - `CREATE INDEX`: **228** (`89` unique + `139` non-unique; `362` total `pg_indexes` incl. 134 PK indexes)
  - Verified on isolated **PostgreSQL 18.3** in Phase 0.4A.1: `prisma migrate deploy` Run #1 (`exit 0`), Run #2 (`exit 0`), `migrate status` (`exit 0`), `migrate diff` (`-- This is an empty migration.`).

---

## 2. Manual Setup Instructions for Neon (`apna_campus_dev`)

1. Sign in to **Neon Console** (https://console.neon.tech) → open your active project (or create a new free-tier project in the nearest region, e.g., Singapore / US-East).
2. In **Databases**, create a new database named **`apna_campus_dev`** *(leave your old database intact temporarily until cutover is verified)*.
3. Copy **both** connection strings for `apna_campus_dev`:
   - **Pooled URL** (hostname includes `-pooler.`) → set as `DATABASE_URL`
   - **Direct / Unpooled URL** (hostname without `-pooler.`) → set as `DIRECT_URL`
4. Copy [.env.dev.example](file:///d:/campus/.env.dev.example) to `backend/.env.dev` (gitignored) and fill in `DATABASE_URL`, `DIRECT_URL`, `TEST_DATABASE_URL`, `JWT_SECRET`, and `DYNAMIC_QR_SECRET`.
5. Keep `CHATBOT_GEMINI_ENABLED="false"` until institutional approval.

---

## 3. Exact Clean Initialization Sequence (Run Only After Approving Cutover)

1. *(Optional archival)* Move old `backend/prisma/migrations/` → `backend/prisma/migrations_legacy_archive/` and promote `backend/prisma/migrations_clean_baseline/` → `backend/prisma/migrations/`.
2. Add `directUrl = env("DIRECT_URL")` to `datasource db` in [backend/prisma/schema.prisma](file:///d:/campus/backend/prisma/schema.prisma) *(only after `DIRECT_URL` is configured in Render & local `.env`)*.
3. Stop any running process locking `query_engine-windows.dll.node`, then run:
   ```powershell
   cd d:\campus\backend
   npm run prisma:clean
   npx prisma generate --schema=prisma/schema.prisma
   ```
4. Deploy baseline to the **new empty `apna_campus_dev` database** (using unpooled `DIRECT_URL`):
   ```powershell
   $env:DATABASE_URL = $env:DIRECT_URL
   npx prisma migrate deploy --schema=prisma/schema.prisma
   npx prisma migrate status --schema=prisma/schema.prisma
   ```
5. Seed realistic synthetic development records using the new Phase 0.4B idempotent seed script [seed.dev.ts](file:///d:/campus/backend/prisma/seed.dev.ts) (compiles cleanly: `SEED_TSC_EXIT=0`, covers **all 22 Prisma roles**, zero wildcard `'*'` permissions, zero hardcoded passwords):
   ```powershell
   $env:ALLOW_DEV_SEED = "true"
   $env:DEV_SEED_PASSWORD = "<strong-dev-password>"
   npx ts-node prisma/seed.dev.ts
   ```
6. Re-verify `prisma migrate diff --from-url $env:DIRECT_URL --to-schema-datamodel prisma/schema.prisma --script` outputs `-- This is an empty migration.`.
7. Smoke-test login, RBAC, and chatbot endpoints before pointing Render / frontend to `apna_campus_dev`.

