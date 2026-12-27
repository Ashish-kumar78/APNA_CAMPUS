# APNA CAMPUS — Updated 33-Module Status Matrix (Post–Phase 0.6)

**Date:** 22 December 2026 | **Methodology:** Equal 20% weights (`FE`, `BE`, `INT`, `DB`, `SEC`).

| # | Module | FE | BE | INT | DB | SEC | Orig | Now | Key Remaining Persistence / Functional Gap |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---|
| 1 | Super Admin | 70 | 68 | 60 | 58 | 60 | 55% | **63%** | Real CLI backups done; still has memory fallbacks & responsive CSS gaps |
| 2 | Management | 82 | 46 | 60 | 25 | 52 | 50% | **53%** | `document.write` XSS fixed; `deptConfigMap` KPIs still hardcoded |
| 3 | Principal | 65 | 60 | 50 | 35 | 50 | 50% | **52%** | 10 `PrincipalModules/*` tabs mostly local/mock |
| 4 | Admin Office | 70 | 66 | 56 | 56 | 54 | 54% | **60%** | Still hybrid `erpStore`/`studentStore`; `StaffRoster` lacks `User` FK |
| 5 | Admission | 75 | 80 | 66 | 76 | 58 | 67% | **71%** | Align 5 missing routes in `api.js`; fix `isActivated` & default password |
| 6 | HOD | 75 | 70 | 66 | 62 | 58 | 62% | **66%** | Link `Department` → `Hod` FK; dept-scoped queries verified in RBAC tests |
| 7 | Faculty | 75 | 65 | 56 | 60 | 55 | 58% | **62%** | Attendance sessions still in memory; normalize `assignedSubjects` |
| 8 | Student | 75 | 70 | 62 | 66 | 58 | 61% | **66%** | Strip hardcoded personal/hostel defaults from `Student` schema |
| 9 | Attendance | 62 | 32 | 25 | 30 | 45 | 36% | **39%** | `faculty.service.ts` in-memory only; CCTV TS errors fixed (0 errors!) |
| 10 | Marks Management | 70 | 58 | 50 | 42 | 55 | 49% | **55%** | Allowlist & self-approval guard done; still flat `quiz1..6` cols |
| 11 | Examination | 50 | 45 | 25 | 30 | 42 | 38% | **38%** | `ExamCellPortal` calls `erpStore`; `ExaminationPage` has 0 API calls |
| 12 | Digital Evaluation | 40 | 0 | 0 | 0 | 15 | 10% | **11%** | Pure `localStorage` (`gift_digital_evaluation_system_v1`) |
| 13 | Timetable | 80 | 75 | 70 | 68 | 55 | 65% | **70%** | Clean baseline deployed; fix hardcoded ID & missing FKs |
| 14 | Assignment | 25 | 0 | 0 | 0 | 10 | 7% | **7%** | Missing backend controller/service/models |
| 15 | Notes Sharing | 65 | 45 | 35 | 50 | 45 | 46% | **48%** | Auto-sets `VERIFIED`; base64 files in PG; missing CR role |
| 16 | Library | 65 | 60 | 55 | 42 | 48 | 51% | **54%** | `LibraryBook`/`LibraryTransaction` isolated (0 FKs) |
| 17 | Placement | 40 | 50 | 15 | 35 | 40 | 35% | **36%** | `PlacementPortal` uses `placementStore.js` (0 API calls) |
| 18 | Accounts | 65 | 55 | 40 | 35 | 50 | 44% | **49%** | 13 `localStorage` keys; no payment-proof verify UI |
| 19 | Fees | 65 | 55 | 45 | 35 | 50 | 45% | **50%** | Still uses `WorkflowRequest`; `Float` money; mock fallbacks |
| 20 | Scholarship | 35 | 15 | 10 | 15 | 30 | 19% | **21%** | All 9 tabs disconnected from backend |
| 21 | Hostel | 70 | 65 | 55 | 52 | 48 | 54% | **58%** | Missing `HostelAllocation`; 15+ `localStorage` keys |
| 22 | Warden | 70 | 60 | 55 | 52 | 48 | 53% | **57%** | Hybrid API + LS sync; several non-Vitest script tests need runner fix |
| 23 | Transport | 65 | 35 | 30 | 28 | 42 | 35% | **40%** | JSON `transport_store.json` + shadowed routes |
| 24 | Canteen | 55 | 32 | 30 | 28 | 42 | 30% | **37%** | Auth/RBAC hardened; still depends on `canteen_erp_store.json` |
| 25 | Complaints | 75 | 70 | 65 | 60 | 55 | 62% | **65%** | 4 separate complaint tables; `inMemoryComplaints` fallback |
| 26 | Notifications | 72 | 70 | 65 | 56 | 55 | 60% | **64%** | XSS sanitized in Communication UI; `Communication/*` still local |
| 27 | AI Chatbot | 78 | 78 | 72 | 20 | 82 | 41% | **66%** | Phase 0.3 security/privacy/RBAC complete (no DB chat history model yet) |
| 28 | Campus Operations | 40 | 0 | 0 | 0 | 15 | 10% | **11%** | Pure `localStorage` (`campusOperationsStore.js`) |
| 29 | Bonafide Certificate | 85 | 80 | 75 | 82 | 68 | 72% | **78%** | `resolveStudent` fallback fixed; strongest end-to-end module |
| 30 | Security & Gate Pass | 75 | 80 | 65 | 58 | 68 | 64% | **69%** | Clean migrations deployed; `DYNAMIC_QR_SECRET` required env |
| 31 | Laboratory / Staff | 65 | 80 | 40 | 54 | 62 | 59% | **60%** | `labStaffStore.js` still uses relative `/api/laboratories` fetch |
| 32 | Internship / ID Cards | 50 | 70 | 35 | 65 | 52 | 52% | **54%** | `InternshipPage` uses mock `placementStore`; `IDCardPage` unlinked |
| 33 | Document Workflow | 0 | 45 | 0 | 48 | 50 | 19% | **29%** | Backend RBAC added; no frontend UI yet |

**Core 28-module average:** **`48.4%`** (was `44.5%`)  
**All 33-module average:** **`49.5%`** (was `45.8%`)

