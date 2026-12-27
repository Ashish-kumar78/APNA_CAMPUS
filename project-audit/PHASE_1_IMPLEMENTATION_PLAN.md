# APNA CAMPUS — Phase 1 Implementation Plan (Production Functional Buildout)

**Date:** 22 December 2026  
**Goal:** Replace every mock, `localStorage`, JSON flat-file, and in-memory persistence shortcut with verified PostgreSQL + Prisma workflows for **GIFT Autonomous College, Bhubaneswar**.

---

## Prioritized 11-Track Execution Order

| Priority | Track | Core Deliverables | Exit Criteria |
|---:|---|---|---|
| **1 (P0)** | **Admission & Student Account Creation** | Align 5 missing routes in `api.js`; remove default password `'Student@2026'`; fix `isActivated` flow; add FKs on `Applicant.studentId`/`enrolledUserId` | Admin registers student → activation email/token → student activates & logs in |
| **2 (P0)** | **Faculty & Department Management** | Link `Department` → `Hod` FK; normalize `Faculty.assignedSubjects`/`assignedSections` via `FacultyAssignment`; remove duplicate `StaffRoster` gaps | Real DB CRUD with department scoping |
| **3 (P0)** | **Academic Structure** | Link `Programme`, `Semester`, `Section`, `Subject`, `CourseOffering`; strip hardcoded `Student` personal/hostel defaults | Zero hardcoded academic defaults in `schema.prisma` |
| **4 (P0)** | **Attendance** | Add `AttendanceSession` + `StudentAttendance` Prisma models; persist `faculty.service.ts` submissions (delete in-memory array); integrate CCTV service w/ JWT auth | Faculty takes attendance → server restarts → student sees exact session history |
| **5 (P0)** | **Marks Management** | Normalize `AssessmentMark` (keep backward-compatible API); enforce HOD-approved-only visibility for students; add DB `AuditLog` entries | Faculty enters → HOD approves → Student sees approved marks only |
| **6 (P1)** | **Examination** | Add `ExamCycle`, `ExamResult`, `HallTicket` models; wire `ExamCellPortal` → `examsApi.publishExamResults()`; connect `ExaminationPage.jsx` | Exam cell publishes → student views official result & hall ticket |
| **7 (P1)** | **Fees & Accounts** | Migrate `WorkflowRequest` fee proofs → `FeeTransaction` + `Decimal(12,2)`; add Accounts payment verification UI; remove 13 `apna_accounts_*` LS keys | Student uploads proof (`validateUploadBuffer`) → Accounts verifies → receipt generated |
| **8 (P1)** | **Timetable** | Add FKs on `programmeId`/`facultyId`; remove hardcoded ID `tt-cse-2026-autumn` & draft fallbacks in student view | Admin publishes → Faculty & Student receive exact published timetable |
| **9 (P1)** | **Assignment & Notes** | Build full `Assignment` module (create/submit/grade/deadline); change `ClassNote` default status to `PENDING`; add CR/Faculty approval & object storage | Student uploads note → CR/Faculty approves → peers access validated file |
| **10 (P1)** | **Hostel & Complaints** | Add `HostelAllocation` model; standardize complaint workflow & remove `inMemoryComplaints`; fix `labStaffStore.js` relative fetch | Student submits complaint → Warden resolves → persistent across restarts |
| **11 (P2)** | **Remaining Portals** | Migrate `canteen_erp_store.json` & `transport_store.json` → PostgreSQL; build `Scholarship`, `Placement`, `Digital Evaluation`, `Campus Operations` DB layers; add `UserSession.revokedAt` logout revocation; wire `minify: 'esbuild'` + route lazy loading | Zero JSON/mock business stores; bundle `< 2 MB` gzipped |

---

## Immediate Quick Wins Before Track 1
1. Fix the 16 `node:test` script runners (add a separate `npm run test:scripts` script in `frontend/package.json`) and update the 4 obsolete RBAC/demo Vitest expectations so CI passes 100%.
2. Add `directUrl = env("DIRECT_URL")` to `backend/prisma/schema.prisma` after configuring `DIRECT_URL` in Render.
3. Obtain sign-off to remove unused root `prisma/schema.prisma`.

