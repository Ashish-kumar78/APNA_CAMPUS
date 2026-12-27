# APNA CAMPUS — Local Development Guide (Windows PowerShell)

---

## 1. Environment Files

| File | Purpose | Tracked in Git? |
|---|---|---|
| `backend/.env` | Active backend DB URLs (`DATABASE_URL` pooled, `DIRECT_URL` unpooled → **`apna_campus_dev`**), `JWT_SECRET`, `DYNAMIC_QR_SECRET`, `ALLOW_DEV_SEED=false` | **No** (gitignored) |
| `backend/.env.dev.secrets` | Local generated `DEV_SEED_PASSWORD` for the 147 seeded dev accounts | **No** (gitignored) |
| `backend/.env.backup.key` | Local `BACKUP_ENCRYPTION_KEY` for `scripts/database-backup.ps1` | **No** (gitignored) |
| `DEV_LOGIN_GUIDE.local.md` | All 22 role test identifiers & expected dashboards | **No** (gitignored) |
| Root `.env` | Legacy local `college_management` URL (unused by `backend/` — avoid running backend Prisma commands from repo root!) | **No** (gitignored) |

---

## 2. Start Backend & Frontend

```powershell
# Terminal 1 — Backend (http://localhost:4000/api, Swagger: /api/docs)
cd d:\campus\backend
npm run start:prod     # or: npm run start:dev

# Terminal 2 — Frontend (http://localhost:5173)
cd d:\campus\frontend
npm run dev
```

Health & readiness probes:
- `GET http://localhost:4000/api/health` — fast liveness check (`200`)
- `GET http://localhost:4000/api/health/db` — live PostgreSQL readiness (`200` ready / `503` unavailable)

---

## 3. Troubleshooting Common Windows Issues

### Prisma `EPERM` on `query_engine-windows.dll.node`
Stop any running NestJS dev server, Prisma Studio, or IDE Prisma extension holding the DLL, then:
```powershell
cd d:\campus\backend
npm run prisma:clean
npx prisma generate --schema=prisma/schema.prisma
```

### Transient `P1001` / `ENOTFOUND` on Neon
- If your Wi-Fi router DNS returns `ENOTFOUND` for `*.neon.tech`, set Windows IPv4 DNS to `8.8.8.8` / `1.1.1.1` (or switch to a mobile hotspot) and run `ipconfig /flushdns`.
- Run Prisma CLI migrations with unpooled `DIRECT_URL`:
  ```powershell
  cd d:\campus\backend
  $env:DATABASE_URL = ((Get-Content .env | Where-Object { $_ -match '^DIRECT_URL=' }) -replace '^DIRECT_URL=','').Trim('"')
  npx prisma migrate status --schema=prisma/schema.prisma
  ```

---

## 4. Verification Commands

```powershell
# Backend build & security regressions
cd d:\campus\backend
npx tsc -p tsconfig.build.json
npx ts-node --project tsconfig.json --transpile-only test_auth_phase01.ts
npx ts-node --project tsconfig.json --transpile-only test_rbac_phase02.ts
npx ts-node --project tsconfig.json --transpile-only test_chatbot_phase03.ts

# Frontend checks, tests & build
cd d:\campus\frontend
npx tsc --noEmit
npm test
npm run build
```

