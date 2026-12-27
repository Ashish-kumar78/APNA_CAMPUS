# APNA CAMPUS — Database Relationship, Data-Type & Integrity Report (Phase 0.4A)

**Date:** 22 December 2026  
**Source:** Static analysis of `backend/prisma/schema.prisma` (134 models, 18 enums, 65 FKs in generated DDL, 77 isolated models).

---

## 1. Core ERP Relationship Review (22 Required Relationships)

| # | Relationship Pair | Status in `schema.prisma` | Risk / Gap | Recommended Action (Later Schema Phase) |
|---|---|---|---|---|
| 1 | `User` ↔ `Student` | **Present (nullable 1:1)** (`Student.userId @unique`, `SetNull`) | `seed.ts` leaves `userId` null on primary student | Fix seed + make `userId` required for active portal accounts |
| 2 | `User` ↔ `Faculty` | **Present (nullable 1:1)** (`Faculty.userId @unique`, `SetNull`) | `seed.ts` creates zero `Faculty` rows | Fix seed + add `FacultyProfile` validation |
| 3 | `User` ↔ `Hod` | **Present (nullable 1:1)** (`Hod.userId @unique`, `SetNull`) | `seed.ts` creates zero `Hod` rows | Fix seed + link `Department.hodId` |
| 4 | `Department` ↔ `Faculty` | **MISSING FK** | String `Faculty.department` only | Add `departmentId` FK to `Department` |
| 5 | `Department` ↔ `Student` | **MISSING FK** | String `Student.department` / `deptCode` | Add `departmentId` FK to `Department` |
| 6 | `Programme` ↔ `Semester` | **MISSING FK** | Both standalone models | Add `programmeId` FK / junction table |
| 7 | `Student` ↔ `Enrollment` | **Present** (`StudentEnrollment` FK to `Student` & `CourseOffering`) | Good | Add composite indexes |
| 8 | `Faculty` ↔ `Subject` | **Indirect** via `FacultyAssignment` → `CourseOffering` | `Faculty.assignedSubjects` `String[]` duplicates it! | Drop duplicate string arrays after migration |
| 9 | `Student` ↔ `Attendance` | **Present (Aggregate ONLY)** (`AttendanceRecord`) | **No per-date/per-period session table!** | Add `AttendanceSession` + `StudentAttendance` |
| 10 | `Faculty` ↔ `Attendance` | **MISSING** | `faculty.service.ts` keeps sessions in memory | Link `AttendanceSession.facultyId` → `Faculty` |
| 11 | `Student` ↔ `Marks` | **Present** (`AssessmentMark` FK to `Student`, `@@unique([studentId, subjectCode])`) | Hardcoded flat cols (`quiz1..6`, `modular1..2`) | Normalize into `Assessment` + `AssessmentScore` |
| 12 | `Marks` ↔ `Approval` | **MISSING FK** | `ApprovalQueue` is isolated (matched by strings!) | Add `submittedByUserId` + FK to `CourseOffering` |
| 13 | `Student` ↔ `Fees` | **MISSING FK** | `FeeTransaction.rollNumber` string only; live code uses `WorkflowRequest`! | Add `studentId` FK to `FeeTransaction`, phase out `WorkflowRequest` hack |
| 14 | `Student` ↔ `Scholarship` | **MISSING** | Single isolated catalog table `Scholarship` | Add `ScholarshipScheme`, `ScholarshipApplication`, `Disbursement` |
| 15 | `Student` ↔ `Hostel` | **MISSING FK** | Hostel room snapshot duplicated directly inside `Student`! | Create `HostelAllocation` join table |
| 16 | `Hostel` ↔ `Warden` | **MISSING FK** | `Hostel.warden` name string only; no `StaffProfile` model | Add `StaffProfile` (`assignedHostel`, `userId` FK) |
| 17 | `Student` ↔ `Complaints` | **Fragmented (4 tables!)** | `HostelComplaint`, `StudentComplaint`, `TransportComplaint`, `LabComplaintWorkOrder` | Standardize/consolidate in future phase |
| 18 | `Examination` ↔ `Results` | **MISSING** | `ExamSchedule` isolated; no result/transcript/hall-ticket tables | Add `ExamRegistration`, `HallTicket`, `ResultSheet`, `Transcript` |
| 19 | `Timetable` ↔ `Subjects` | **Partial** (`TimetableEntry.subjectCode` string only) | `TimetableEntry.facultyId` & `Timetable.programmeId` unlinked strings | Add FKs to `CourseOffering`/`Subject`, `Faculty`, `Programme` |
| 20 | `Notifications` ↔ `Users` | **MISSING FK** | `NotificationRecipient.userId` unlinked string | Add FK to `User` (`Cascade` or `SetNull`) |
| 21 | `Roles` ↔ `Permissions` | **Partial** (`UserRole` mixes role + optional `permissionId`) | No `RolePermission` join matrix; no FK from `UserRole` to `User` | Normalize `RolePermission` & add `User` FK |
| 22 | `AuditLog` ↔ `Users` | **MISSING FK** | `AuditLog.user` / `role` are plain strings | Keep string snapshot + add nullable `actorUserId` FK (`SetNull`) |

---

## 2. Cascade Delete Safety Review (`37` Models with `onDelete: Cascade`)
- **High-Risk Review Items:** Ensure deleting a `User` or `Student` does **NOT** cascade-delete **financial records (`FeeTransaction`), official certificates (`BonafideCertificate`, `InternshipIdCard`), academic marks (`AssessmentMark`), or `AuditLog` history**! Use soft-delete (`isActive = false` / `status = SUSPENDED`) + `onDelete: Restrict` or `SetNull` for legally auditable records.
- **3 Omitted `onDelete` Clauses:** `Conversation.User`, `Message.Message`, `Message.User` default to PostgreSQL `RESTRICT` / `NO ACTION` — document explicit policy.

---

## 3. Data-Type & Integrity Findings

| Issue | Scope | Recommendation (Non-Destructive Future Migration) |
|---|---|---|
| **`Float` for money / financial / score metrics** | **22 models** (`walletBalance`, `tuitionFee`, `amount`, `dueAmount`, `fineAmount`, `totalAmount`, `farePerSemester`, `unitPrice`, `estimatedCost`, `pricePerLitre`, `paidAmount`, `dues`, `unitCost`, etc.) | Add parallel `Decimal(12,2)` columns, backfill, verify totals, switch reads/writes, drop `Float` later |
| **`String` for dates & timestamps** | **107 models** (`dob`, `date`, `filedDate`, `startDate`, `endDate`, `issueDate`, `dueDate`, `expiry`, `changedAt`, `lectureDate`, etc.) | Introduce `DateTime` / `@db.Date` columns with explicit IST/UTC parsing |
| **Hardcoded personal/financial defaults on `Student`** | `gender`, `dob`, `bloodGroup`, `category`, `religion`, `cgpa: 8.42`, `attendance: 92`, `walletBalance: 1450.0`, `hostelName: Sarojini Girls...`, `wardenName`, `wardenContact` | Remove defaults in schema (make nullable or require explicit input); compute `cgpa`/`attendance` from real academic records |
| **Missing `@@index` on high-query tables** | **73 of 134 models (54.5%)** | Add composite indexes on `(deptCode, semester, section)`, `(studentId, subjectCode)`, `(rollNumber, status)`, `(labCode, status)`, `(busNumber, date)` |
| **Flat-file JSON stores bypassing PostgreSQL** | `canteen_erp_store.json`, `transport_store.json` (double-nested `backend/backend/data/`), `calendar_notes_store.json`, `user_preferences_store.json` | Migrate in Phase 2 (`P1-5`) |
| **Duplicate/stale root schema** | `prisma/schema.prisma` (47.1 KB) | Archive/remove once confirmed unused |

---

## 4. Business Decisions Requiring GIFT Autonomous Approval
1. Retention & soft-delete policy for graduated/withdrawn student records (financial & academic audit compliance, typically 7–10+ years).
2. Official `Department` master codes & naming standard (avoid free-text `"CSE"` vs `"Computer Science & Engineering"`).
3. Whether `StaffProfile` should support multi-hostel wardens (`M:N` junction) or 1:1 hostel assignment.
4. Canonical single complaint table vs retaining module-specific complaint schemas.
5. Approval to replace `WorkflowRequest` fee-proof workaround with proper `FeeTransaction` + `PaymentProof` tables.

