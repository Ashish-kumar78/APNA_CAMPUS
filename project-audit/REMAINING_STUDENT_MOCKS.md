# APNA CAMPUS — Remaining Student & Admission Mocks Audit (Phase 1.1B)

**Date:** 23 December 2026

## 1. Prisma Schema Defaults Still Present on `model Student` (`backend/prisma/schema.prisma`)

*(Note: `AdmissionService.approveAndEnroll()` explicitly overrides all of these with `null`/`0` for newly enrolled students, so no new enrollment receives fake data. Altering the schema defaults requires an additive/reviewed migration in a future schema-cleanup phase.)*

| Field | Current Schema `@default` | Recommended Fix |
|---|---|---|
| `gender` | `@default("Female")` | Remove default (nullable) |
| `dob` | `@default("15-03-2005")` | Remove default (nullable) |
| `bloodGroup` | `@default("O+")` | Remove default (nullable) |
| `category` | `@default("General")` | Remove default (nullable) |
| `religion` | `@default("Hindu")` | Remove default (nullable) |
| `cgpa` | `@default(8.42)` | Change to `Float?` or `@default(0)` |
| `attendance` | `@default(92)` | Change to `Int?` or `@default(0)` |
| `walletBalance` | `@default(1450.0)` | Change to `@default(0)` (Decimal later) |
| `hostelName` | `@default("Sarojini Girls Residence (Block A)")` | Remove default (nullable) |
| `roomNumber` | `@default("204")` | Remove default (nullable) |
| `bedNumber` | `@default("Bed 01 (Window Side)")` | Remove default (nullable) |
| `floor` | `@default("Floor 2")` | Remove default (nullable) |
| `wardenName` | `@default("Mrs. Nibedita Das")` | Remove default (nullable) |
| `wardenContact` | `@default("+91 94370 33445")` | Remove default (nullable) |

## 2. Frontend Legacy Stores / Fallbacks Remaining

| File | Remaining Mock / Local Dependency | Phase |
|---|---|---|
| `frontend/src/services/studentStore.js` | Still imported by `StudentProfile.jsx` for legacy `findStudentByQuery` / `defaultDemoStudent` helper references | Phase 1 cleanup |
| `frontend/src/components/AdmissionsModules/admissionsStore.js` & `admissionsData.js` | Legacy localStorage tabs (Waitlist, Merit List, Seat Matrix, Counselling) not yet migrated to dedicated PG tables | Phase 1.2+ |
| `frontend/src/pages/FeesPage.jsx` / `ExaminationPage.jsx` | Student sub-pages still pending real Fees/Exam backend wiring | Phase 1.4 / 1.5 |
| `backend/src/common/email/email.service.ts` | `nodemailer` not yet installed; SMTP hook ready once credentials & package install are approved | Production cutover |

