# APNA CAMPUS — Prisma Generation & EPERM Recovery Report (Phase 0.4A.1)

**Date:** 22 December 2026  
**Prisma Version:** `5.22.0` / `@prisma/client` `5.22.0` (Node `v22.19.0`)

---

## 1. Root Cause of `EPERM` on `query_engine-windows.dll.node`

When running `npx prisma generate --schema=prisma/schema.prisma` from `d:\campus\backend`:

```text
Error:
EPERM: operation not permitted, rename
'D:\campus\backend\node_modules\.prisma\client\query_engine-windows.dll.node.tmp26356'
-> 'D:\campus\backend\node_modules\.prisma\client\query_engine-windows.dll.node'
```

Direct file-lock probe result:
```text
OPEN_RW_ERR EBUSY: resource busy or locked, open 'd:\campus\backend\node_modules\.prisma\client\query_engine-windows.dll.node'
```

- **Cause:** An active external process (such as a running NestJS dev server or IDE Prisma language server outside the sandbox) holds an open Windows file handle on `query_engine-windows.dll.node`. Note that `icacls` confirmed full Modify/FullControl permissions for `Authenticated Users` / `Administrators` / `SYSTEM` — this is a **process lock**, NOT a filesystem permission failure.
- **Process Safety:** Unrelated user processes were **NOT** terminated.
- **Stale temp files observed:** `query_engine-windows.dll.node.tmp9240` (Oct 2026) and `query_engine-windows.dll.node.tmp26356` (Dec 2026). Note `backend/package.json` already ships a `prisma:clean` script for stale `.tmp`/`.old` files.

---

## 2. Duplicate Prisma Client Installations Found

Three separate `.prisma` / `@prisma/client` installations exist in the workspace:

| Location | Source Schema | Status |
|---|---|---|
| `d:\campus\backend\node_modules\.prisma\client` | `backend/prisma/schema.prisma` (96.9 KB, 134 models) | **Authoritative** — `index.d.ts` updated Dec 22, 2026; DLL locked (`EBUSY`) |
| `d:\campus\node_modules\.prisma\client` | Stale root `prisma/schema.prisma` (47.1 KB) | Duplicate / stale (Nov 13, 2026) — do NOT delete until Phase 0.4B approval |
| `d:\campus\frontend\node_modules\.prisma\client` | Unused in frontend bundle | Duplicate — `frontend/package.json` lists `prisma` & `@prisma/client` in `devDependencies` |

---

## 3. Isolated Prisma Client Generation Verification

Because the default backend DLL remained locked (`EBUSY`), an **isolated working copy** was generated inside `d:\campus\backend\.prisma-isolated-gen\client` (same package ancestor, avoiding Prisma auto-install network calls):

```text
Environment variables loaded from .env
Prisma schema loaded from .prisma-isolated-gen\schema.prisma
✔ Generated Prisma Client (v5.22.0) to .\.prisma-isolated-gen\client in 1.70s
GEN_EXIT=0
```

- **Generated artifacts verified:** `index.js` (`674,900` B), `index.d.ts` (`8,354,390` B), `edge.js`, `wasm.js`, `query_engine-windows.dll.node` (`19,261,952` B), `schema.prisma` (`94,387` B).
- **Live PostgreSQL 18.3 runtime query verified:**
  - Against historical 72-table DB upgraded via `historical_to_schema_delta_reference.sql`:
    `PRISMA_CLIENT_OK|STUDENT|23CSE999|1|1|1` (exit `0`).
- **Backend compilation verified:**
  - `npx --prefix backend tsc -p backend/tsconfig.json --noEmit` → **`EXIT 0`** (0 errors)
  - `npx --prefix backend tsc -p backend/tsconfig.build.json` → **`EXIT 0`** (0 errors)

---

## 4. Exact Step to Regenerate the Default Client Locally

Once you stop any running NestJS backend / Prisma Studio / IDE process holding the DLL:

```powershell
cd d:\campus\backend
npm run prisma:clean
npx prisma generate --schema=prisma/schema.prisma
```

