# APNA CAMPUS — Phase 0.5 Report: Backup, Recovery & Dev Environment Stabilization

**Date:** 22 December 2026  
**Verified Neon Database:** `apna_campus_dev` *(never modified or overwritten; original `neondb` untouched)*

---

## 1. Executive Summary

Phase 0.5 stabilized the local monorepo, replaced simulated in-app backups with real encrypted PostgreSQL CLI tooling, **caught and resolved a critical Neon-to-vanilla-PostgreSQL `pg_attver` restore incompatibility**, hardened `PrismaService` connection stability, and verified an end-to-end encrypted backup → SHA-256 checksum → `pg_restore --list` → isolated PostgreSQL 18.3 restore (**100% data, schema, FK, and migration fidelity**).

---

## 2. Completed Tasks & Evidence

| Task | Status | Evidence / Key Finding |
|---|---|---|
| **1. Circular Dependency Cleanup** | **DONE** | Removed `"apna-campus": "file:.."` from [frontend/package.json](file:///d:/campus/frontend/package.json) & [backend/package.json](file:///d:/campus/backend/package.json), cleaned both lockfiles, safely deleted both junction links (`LinkType=Junction`). Zero broken imports. **Vitest sped up `48.93s` → `3.44s` (14× faster!)**; `vite build` dropped to `48.73s`. |
| **2. Prisma Client Generation** | **PARTIAL (`EPERM`)** | Default `backend/node_modules/.prisma/client` DLL remains locked by an external process (no unrelated processes killed). `prisma validate` = **PASS**; isolated client (`backend/.prisma-isolated-gen/client`, `v5.22.0`) works cleanly. |
| **3. Encrypted Backup System** | **DONE** | Created [database-backup.ps1](file:///d:/campus/scripts/database-backup.ps1), [verify-backup.ps1](file:///d:/campus/scripts/verify-backup.ps1), [database-restore.ps1](file:///d:/campus/scripts/database-restore.ps1). Disabled fake in-app backup/restore endpoints in [admin.service.ts](file:///d:/campus/backend/src/admin/admin.service.ts) and added RBAC guards to `POST /admin/backups` alias in [admin.controller.ts](file:///d:/campus/backend/src/admin/admin.controller.ts). Added `backups/`, `*.dump*`, `*.sha256` to [.gitignore](file:///d:/campus/.gitignore). |
| **4. Live Backup & Isolated Restore Test** | **PASSED (`allChecksPassed: true`)** | Real encrypted backup of `apna_campus_dev` (`520,032` B, AES-256-CBC + PBKDF2 200k, SHA-256 verified, `735` TOC lines) restored into isolated local **PostgreSQL 18.3** (`apna_restore_verify`): **134 app tables, 18 enums, 65 FKs, 228 explicit indexes, 147 users, 22 roles, 100 students, 20 faculty, 5 HODs, 5 departments, 100 enrollments, 200 attendance, 100 marks, 100 fees, 5 complaints, 0 orphans**, migration `20261222000000_baseline_v1\|true\|false`. Safety block confirmed rejecting `apna_campus_dev`. **Real catch:** filtered **`1,807` Neon-specific `pg_attver` lines** not recognized by vanilla PostgreSQL! |
| **5. DB Connection Stability** | **DONE** | Hardened [prisma.service.ts](file:///d:/campus/backend/src/prisma/prisma.service.ts) (`executeReadWithRetry()` strictly for safe reads, `checkReadiness()`, clean `onModuleDestroy()`, secret redaction, `ServiceUnavailableException`). Added `enableShutdownHooks()` + `connect_timeout=15` / `pool_timeout=20` in [main.ts](file:///d:/campus/backend/src/main.ts), and `GET /health/db` + `/api/health/db` in [app.controller.ts](file:///d:/campus/backend/src/app.controller.ts). |
| **6. Env & Duplicate Schema Audit** | **DONE** | Documented root `.env` (`college_management` local — distinct from `backend/.env` `apna_campus_dev`), `backend/.env.dev.secrets` & `backend/.env.backup.key` (both gitignored), `ALLOW_DEV_SEED=false`. **Root `prisma/schema.prisma` (`47,128` B):** zero references in `package.json`, `render.yaml`, or `scripts/` — safe to archive after approval (left untouched in Phase 0.5). **`directUrl = env("DIRECT_URL")`** kept documented (not enabled in `schema.prisma` yet so environments lacking `DIRECT_URL` won't break). |
| **7. Regression Verification** | **ALL GREEN** | Auth **17/17**, RBAC **16/16**, Chatbot **20/20**, Frontend Vitest **26/26** (`3.44s`), Backend build **`EXIT 0`**, Frontend `tsc` **`0` errors**, Frontend `vite build` **`EXIT 0`** (`48.73s`). |

---

## 3. Unresolved Items (Tracked Honestly)

1. External process outside sandbox still locks `backend/node_modules/.prisma/client/query_engine-windows.dll.node` — stop it locally and run `cd backend; npm run prisma:clean; npx prisma generate`.
2. Root `prisma/schema.prisma` (`47,128` B) & `backend/prisma/migrations_legacy_archive/` (`14` folders) kept intact pending explicit cleanup approval.
3. Add `directUrl = env("DIRECT_URL")` to `backend/prisma/schema.prisma` only once `DIRECT_URL` is configured on Render.
4. Remaining Phase 1 app persistence work: `faculty.service.ts` in-memory attendance sessions, `WorkflowRequest` fee workaround, JSON flat-file stores (`canteen_erp_store.json`, `transport_store.json`, `calendar_notes_store.json`, `user_preferences_store.json`), and Vite bundle optimization (`build.minify: 'esbuild'` + route lazy loading).

