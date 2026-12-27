# APNA CAMPUS — Admission Browser & Live E2E Verification Results (Phase 1.1B)

**Date:** 23 December 2026

## 1. Execution Environment Findings

| Check | Result | Notes |
|---|---|---|
| Outbound DNS / Internet | **OFFLINE (`ENOTFOUND`)** | `console.neon.tech`, pooled `DATABASE_URL`, and direct `DIRECT_URL` all returned `ENOTFOUND` |
| Live `apna_campus_dev` HTTP E2E script (`phase11b_live_e2e.cjs`) | **BLOCKED (offline)** | Backend could not complete startup connection to Neon `apna_campus_dev` |
| Playwright browser automation | **NOT INSTALLED** | Neither `frontend/node_modules/playwright` nor root `node_modules/playwright` present |
| Automated offline backend lifecycle tests | **PASS (`12 / 12`)** | Full workflow verified in [test_admission_phase11.ts](file:///d:/campus/backend/test_admission_phase11.ts) |
| Standalone `node:test` scripts | **PASS (`16 / 16` files, `20 / 20` tests)** | Run via `npm --prefix frontend run test:scripts` |

---

## 2. Exact Manual Browser Verification Steps (Once Internet / Hotspot Is Reconnected)

```powershell
# Terminal 1 — Start backend (uses apna_campus_dev)
cd d:\campus\backend
npm run start:prod

# Terminal 2 — Start frontend
cd d:\campus\frontend
npm run dev
```

Or execute the automated 13-step live API E2E suite (cleans up its own synthetic fixture afterward):
```powershell
node "C:\Users\ASHISH\.gemini\antigravity\brain\5bed409b-79ee-45d6-9f88-7b3d531bac51\scratch\phase11b_live_e2e.cjs"
```

Manual browser checks at `http://localhost:5173`:
1. Sign in as Admissions Officer (`ADMS-DEV-001`; password in gitignored `backend/.env.dev.secrets`).
2. Create a fictional student application, upload a synthetic PDF, verify it, and approve enrollment.
3. Open the newly generated file inside `backend/.dev-mailbox/`, copy the `/activate?token=...` link, set a strong password, and confirm reusing the link fails.
4. Log in as the new student — confirm profile displays real fields and clean empty states (no fake CGPA, attendance, fees, or hostel).
5. Log in as Admin (`ADM-DEV-001`) and CSE HOD (`HOD-CSE-DEV`) — confirm student appears; confirm ECE HOD (`HOD-ECE-DEV`) cannot access the student (`403`).
6. Restart the backend and verify persistence.
7. Log in as a different student (`23CSE001`) — confirm zero data leakage between accounts.

