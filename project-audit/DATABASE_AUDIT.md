# APNA CAMPUS — Database & Prisma Engineering Audit

**Audit Date:** 22 December 2026  
**Safety Guarantee:** Read-only static audit. No `.env` secret values read, no live Neon PostgreSQL queries, no migrations, no seeds, no resets executed.

---

## 1. Schema Files & Database Configuration

| Item | Path | Size / Scale | Status |
|---|---|---|---|
| **Active Prisma Schema** | `backend/prisma/schema.prisma` | 96,929 bytes (2,881 lines) | **Active** — `provider = "postgresql"`, `url = env("DATABASE_URL")`, Prisma `^5.22.0` |
| **Duplicate / Stale Schema** | `prisma/schema.prisma` | 47,128 bytes | **STALE DUPLICATE** — missing ~60+ newer models (`Document*`, `Transport*` x21, `Lab*`, `Chat*`, `Security*`, `CalendarNote`, etc.) |
| **Primary DB Client** | `backend/src/prisma/prisma.service.ts` | 73 lines | 8-attempt exponential backoff connect retry for Neon cold starts; **caveat (L20–24):** logs error and swallows failure so server boots even with dead DB |
| **Migration Folder** | `backend/prisma/migrations/` | 13 dirs + `migration_lock.toml` | **CRITICAL DRIFT** (see Section 2) |
| **Legacy Express Server** | `server/` | No Prisma / PG client | Hardcoded in-memory mock arrays (`server/data/mockData.js`) |
| **AI Service DB** | `attendance_model/server/` | SQLite (`aiosqlite`) + Alembic | Completely separate from Neon PostgreSQL ERP (only unlinked `face_attendance_logs` mirrored in Prisma) |

**Environment Variable Names Referenced (Values Never Read):**
- `.env.example`: `PORT`, `NODE_ENV`, `CLIENT_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `DATABASE_URL`, `VITE_API_URL`, `GEMINI_API_KEY`
- `backend/.env.example`: adds `AI_SERVICE_URL`, `AI_CONFIDENCE_THRESHOLD`
- **Missing:** `DYNAMIC_QR_SECRET` (used by `DynamicQrService` with hardcoded fallback!)

---

## 2. CRITICAL: Migration Chain Integrity & Schema Drift

Running `npx prisma migrate deploy` on a **fresh PostgreSQL database will FAIL TWICE**, and **46.3% of models will not exist** afterward.

### 2.1 Existing Migration Directories (`backend/prisma/migrations/`)
1. `20261010000000_init` (25,215 B)
2. `20261018000000_ai_complaint_assignment` (1,565 B)
3. `20261018120000_academic_admission_erp` (9,663 B)
4. `20261026000000_internship_cell_id_cards` (2,453 B)
5. `20261026140000_bonafide_certificate_system` (6,473 B)
6. `20261027160000_hostel_complaint_workflow_escalation` (1,948 B)
7. `20261028180000_administration_enterprise_persistence` (6,009 B) — adds `AuditLog.{action,target,oldValue,newValue,ipAddress,status}` using `IF NOT EXISTS` + 6 admin tables
8. **`20261029140000_fix_audit_log_fields`** (130 B) — **FATAL CRASH #1:** runs `ALTER TABLE "AuditLog" ADD COLUMN "action" TEXT, "target" TEXT, "oldValue" TEXT, "newValue" TEXT;` **without `IF NOT EXISTS`** (duplicate columns!)
9. `20261029210000_food_feedback_and_cleanliness_complaints` (2,881 B)
10. `20261031200000_student_learning_workflow` (2,592 B)
11. `20261031220000_notification_delivery` (3,523 B)
12. **`20261101090000_admission_sequence_and_student_email`** (1,338 B) — **DUPLICATE TIMESTAMP**
13. **`20261101090000_warden_permission_settings`** (403 B) — **DUPLICATE TIMESTAMP**
14. **`20261105110000_add_calendar_note_times`** (159 B) — **FATAL CRASH #2:** runs `ALTER TABLE "calendar_notes" ADD COLUMN IF NOT EXISTS ...` though **no migration ever creates `calendar_notes`**!

*(Additionally, `render.yaml:9` runs `npx prisma migrate deploy || true && npm run start:prod`, silently hiding migration failures in production!)*

### 2.2 62 of 134 Schema Models (46.3%) Missing From ALL Migrations
| Domain | Missing Models |
|---|---|
| **Transport (21)** | `TransportAccident`, `TransportBoarding`, `TransportComplaint`, `TransportCompliance`, `TransportDriver`, `TransportFeeRecord`, `TransportFuelLog`, `TransportInventory`, `TransportMaintenance`, `TransportNotification`, `TransportParking`, `TransportPass`, `TransportPermission`, `TransportPolicy`, `TransportRequest`, `TransportSafetyInspection`, `TransportSchedule`, `TransportStaffAttendance`, `TransportTelemetry`, `TransportTrip`, `TransportVehicle` |
| **Chat / Messaging (7)** | `ChatSession`, `Conversation`, `ConversationMember`, `DirectPair`, `Message`, `MessageAttachment`, `MessageHidden`, `MessageReceipt` *(8 models!)* |
| **Timetable (7)** | `AcademicScheduleConfig`, `FacultyAvailability`, `Room`, `RoomAvailability`, `Timetable`, `TimetableConflict`, `TimetableEntry`, `TimetableGenerationJob` *(8 models!)* |
| **Security / Gate (6)** | `CampusGateMovement`, `DynamicQrToken`, `GateCheckpoint`, `OverdueReturnRecord`, `SecurityShiftNote`, `ShiftHandoverLog`, `StudentMovementRequest` *(7 models!)* |
| **Document Workflow (5)** | `ApprovalWorkflow`, `ApprovalWorkflowEvent`, `DocumentAuditEntry`, `DocumentRecord`, `DocumentVersion` |
| **Complaints (4)** | `ComplaintHodReview`, `ComplaintResponse`, `ComplaintStatusHistory`, `StudentComplaint` |
| **Laboratories (4)** | `LabComplaintWorkOrder`, `Laboratory`, `LabPracticalSession`, `LabRequisition` |
| **Notifications / Prefs / AI (5)** | `CalendarNote`, `FacultyNotification`, `FacultyNotificationRecipient`, `UserPreference`, `face_attendance_logs` |

### 2.3 Missing Enum Values & Columns vs. Migrations
- **`Role` enum:** Migrations define 19 values; missing **`SCHOLARSHIP`**, **`SECURITY`**, **`MESS_MANAGER`**.
- **`AccountStatus` enum & `User` columns:** `campusIdentity`, `displayName`, `profileImageUrl`, `status` (lines 82–85) absent from all migrations.
- **`HostelVisitor`:** `init` creates 10 columns; schema adds **20+ columns** (`phone`, `idProofNumber`, `badgeNumber`, `verificationCode`, `verification_code_hash`, `visit_date`, `expected_arrival`, `actual_entry`, `actual_exit`, `student_id`, `status`, `preApprovedByStudentId`, `registeredByGuardId`, `hostelName`, `gateNumber`, `checkInTime`, `checkOutTime`, `visitType`, `hostType`, `hostUserId`, `hostApprovalStatus`, `hostApprovedAt`, `hostRemarks`, `qrToken`).
- **`SecurityIncident`:** 5 columns (`reported_by_guard_id`, `reported_by_guard_name`, `hostel_name`, `student_roll`, `location`) missing from all migrations.

*Root cause:* Prior direct `prisma db push` and ad-hoc scripts (e.g., `backend/scripts/migrate-notifications.ts` running raw `CREATE TABLE`/`ALTER TABLE` via `$executeRawUnsafe`).

---

## 3. Schema Inventory & Relationship Integrity

| Metric | Count | Audit Assessment |
|---|---:|---|
| **Models** | **134** | Large surface area, heavily fragmented |
| **Enums** | **18** | Incomplete sync with migrations |
| **Relations (`@relation`)** | **74** | Far too sparse for 134 models |
| **Isolated Models (0 incoming & 0 outgoing FKs)** | **77 (57.5%)** | **Severe relational integrity gap** |
| **Unique Constraints** | 71 `@unique` + 18 `@@unique` | Multiple redundant `@@index` duplicates |
| **Indexes (`@@index`)** | 139 across 61 models | **73 models have ZERO `@@index`** |
| **`onDelete` Behaviors** | `Cascade` (44), `SetNull` (13), `Restrict` (5), omitted (3) | Review `Conversation.User`, `Message.Message`, `Message.User` |

### 3.1 User ↔ Student ↔ Faculty ↔ Staff Linking Audit
- `Student.userId`, `Faculty.userId`, `Hod.userId` are **nullable** 1:1 FKs (`String? @unique`, `onDelete: SetNull`).
- **Admission flow (`admission.service.ts:523,694,724-737`)** correctly creates `Student` + `User` and sets `Student.userId`. However, `Applicant.studentId` and `Applicant.enrolledUserId` lack `@relation` FKs.
- **Seed script (`backend/prisma/seed.ts`)** **breaks account linking**: never sets `Student.userId` for primary student `Rakesh Das` (mismatched emails: `rakesh.das@gift.edu.in` vs `student@gift.edu.in`) and never creates `Faculty` or `Hod` rows!
- **No `StaffProfile` model exists** for 18 operational/admin roles (`STAFF`, `WARDEN`, `SECURITY`, `CANTEEN`, `MESS_MANAGER`, `TRANSPORT`, `LIBRARY`, `PLACEMENT`, `EXAM_CELL`, `ACCOUNTS`, `SCHOLARSHIP`, `ADMISSIONS`, `MAINTENANCE`, `NON_TEACHING`, `ADMIN`, `PRINCIPAL`, `MANAGEMENT`, `SUPER_ADMIN`). `StaffRoster` has no `userId` or `employeeId`.
- **String-based pseudo-joins** (`rollNumber`, `userId`, `driveId`, `subjectCode`) replace FKs across Fees, Library, Placement, Transport, Canteen, Hostel, Notifications, Calendar Notes, Preferences, and `face_attendance_logs`.

### 3.2 Notable Isolated Models (77 Total)
- **Academic / Org:** `Department`, `Semester`, `Section`, `Subject`, `MarkingScheme`, `AcademicYear`, `AdmissionSequence`, `ApprovalQueue`, `AcademicScheduleConfig`, `TimetableGenerationJob`, `Holiday`, `ExamSchedule`
- **Finance:** `FeeStructure`, `FeeTransaction`, `Scholarship`
- **Hostel / Security:** `Hostel`, `HostelRoom`, `HostelVisitor`, `CampusGateMovement`, `DynamicQrToken`, `GateCheckpoint`, `StudentMovementRequest`, `OverdueReturnRecord`, `ShiftHandoverLog`, `SecurityShiftNote`, `WardenPermissionSetting`, `SecurityIncident`
- **Library / Placement / Lab:** `LibraryBook`, `LibraryTransaction`, `PlacementDrive`, `PlacementApplication`, `LabEquipment`, `Laboratory`, `LabRequisition`, `LabComplaintWorkOrder`, `LabPracticalSession`
- **Transport (ALL 22 models!)**: Zero FKs linking routes, vehicles, drivers, passes, trips, boarding, fuel, maintenance, fees, complaints, accidents, telemetry, compliance, etc.
- **System / Admin:** `AuditLog`, `SystemSetting`, `WorkflowRequest`, `SystemLog`, `UserSession`, `IntegrationConfig`, `BackupSnapshot`, `AdministrativeApproval`
- **Other:** `FoodFeedback`, `MessMenuSchedule`, `FoodItem`, `StaffRoster`, `Notice`, `BlogPost`, `FeedbackSurvey`, `NotificationPreference`, `face_attendance_logs`, `CalendarNote`, `UserPreference`

---

## 4. Hardcoded Defaults & Seed Defects

### 4.1 Dangerous Hardcoded Personal / Financial Defaults in `schema.prisma`
- **`Student` (`schema.prisma:237–256`):**
  - `gender @default("Female")`, `dob @default("15-03-2005")`, `bloodGroup @default("O+")`, `category @default("General")`, `religion @default("Hindu")`
  - `department @default("Computer Science & Engineering")`, `deptCode @default("CSE")`, `semester @default("Semester 5")`, `section @default("Section A")`, `academicYear @default("2026-27")`
  - `cgpa @default(8.42)`, `attendance @default(92)`, `walletBalance @default(1450.0)`
  - `hostelName @default("Sarojini Girls Residence (Block A)")`, `roomNumber @default("204")`, `bedNumber @default("Bed 01 (Window Side)")`, `floor @default("Floor 2")`, `wardenName @default("Mrs. Nibedita Das")`, `wardenContact @default("+91 94370 33445")`
- **Other hardcoded defaults:**
  - `CampusGateMovement:697–698` — `guardId`, `guardName` hardcoded to a real-looking guard name
  - `InternshipIdCard:2005–2007` — `company`, `academicSession` hardcoded
  - `Hod:347–348` — `experience`, `qualification` hardcoded
  - `TransportRoute:1168`, `TransportPass:2535` — `farePerSemester`/`fareAmount @default(15000)`
  - `TransportTelemetry:2575–2576` — Bhubaneswar coordinates hardcoded
  - `BackupSnapshot:2281` — `databaseVersion @default("PostgreSQL 16.3")`

### 4.2 Seed & Maintenance Script Issues
- `backend/prisma/seed.ts`: Single shared default password hash (redacted) across all seeded users; **destructive** blind `deleteMany()` calls (lines 606–905); doesn't link `Student.userId` or create `Faculty`/`Hod` rows; seeds male student `Rakesh Das` inside `Sarojini Girls Residence (Block A)` (lines 523, 536)!
- `backend/seed-complaints.ts`: Runs `hostelComplaint.deleteMany()` unconditionally; omits `studentId` FK; repeats `Rakesh Das` in girls' hostel.
- `backend/scripts/seed-bonafide-user.cjs`: Creates `2305201001` with a **different email** and inconsistent semester format (`'5th'` vs `'Semester 5'`).
- `backend/scripts/create-test-superadmin.cjs`: Hardcodes and prints test superadmin password (redacted) to stdout.
- `backend/scripts/audit-counts.ts`: Uses `$queryRawUnsafe` for table row counts.

---

## 5. Normalization, Data-Type & Index Audit

1. **String Dates/Times instead of `DateTime`:** `dob`, `filedDate`, `submittedDate`, `inTime`, `outTime`, `date`, `time`, `startDate`, `endDate`, `issueDate`, `dueDate`, `returnDate`, `driveDate`, `mealDate`, `scheduledDate`, `fitnessExpiry`, `insuranceExpiry`, `changedAt`, `lastServiced`, `orderedAt`, `lectureDate`.
2. **Floating-Point Money instead of `Decimal(12,2)`:** `walletBalance`, `tuitionFee`, `total`, `amount`, `dueAmount`, `fineAmount`, `totalAmount`, `farePerSemester`, `unitPrice`, `estimatedCost`, `fareAmount`, `cost`, `pricePerLitre`, `totalCost`, `paidAmount`, `dues`, `unitCost`.
3. **20 Models storing relational/audit data in `Json` columns:** `HostelComplaint.statusHistory`, `LabRequisition.history`, `LabComplaintWorkOrder.history`, `WorkflowRequest.history`/`details`, `InternshipIdCard.history`, `AdministrativeApproval.actionHistory`, `CanteenOrder.items`, `Applicant.documents`, `BonafideApplication.supportingDocs`, `FacultyQuiz.questions`, `QuizSubmission.answers`, etc.
4. **Inline Binary / Base64 Blobs in Postgres:** `MessageAttachment.data Bytes` (L2402), `ClassNote.fileData @db.Text` (L1449), `HostelComplaint.attachmentUrl`, `Notification.attachmentUrl`, `FacultyNotification.attachmentUrl`, QR code data URLs.
5. **Redundant / Overlapping Tables:**
   - `Document` vs `DocumentRecord`
   - `Subject` vs `CourseOffering`
   - `TransportRoute` (legacy) vs 21 snake_case `Transport*` tables
   - **4 Complaint tables:** `HostelComplaint`, `StudentComplaint`, `TransportComplaint`, `LabComplaintWorkOrder`
   - **3 Notification systems:** `Notification`, `FacultyNotification`, `TransportNotification`
   - **4 Approval systems:** `ApprovalQueue`, `ApprovalWorkflow`, `AdministrativeApproval`, `WorkflowRequest`
   - **4 Audit/Log tables:** `AuditLog`, `DocumentAuditEntry`, `BonafideAuditLog`, `SystemLog`
6. **Naming Drift:** Mix of PascalCase tables (`"User"`, `"Student"`) and snake_case `@@map` tables (`transport_*`, `campus_gate_movements`, `face_attendance_logs`). `Conversation`/`Message`/`ChatSession` lack `@default(cuid())` and use PascalCase relation fields.
7. **73 Models Lack `@@index`:** High-traffic gaps include `Guardian(studentId)`, `Address(studentId)`, `AttendanceRecord(studentId, subjectCode)`, `BiometricLog(studentId, rollNumber, date)`, `CanteenOrder(studentId, status)`, `FeeTransaction(rollNumber, semester, status)`, `LibraryTransaction(bookId, studentRoll, status)`, `PlacementApplication(driveId, studentRoll, status)`, `HostelRoom(hostelId, roomNumber)`, `Student(deptCode, semester, section)`, `User(role, isActive, department)`, `Lab*(labCode, status)`, `Transport*(busNumber/routeName/status)`. Also drop redundant `@@index` on `@unique` columns.

---

## 6. Flat-File JSON Stores (Data Outside PostgreSQL)

| File | Size | Contents | Code & Issue |
|---|---:|---|---|
| `backend/data/canteen_erp_store.json` | 61.7 KB | `hostellers[6]`, `biometricDevices[6]`, `biometricMappings[6]`, `attendanceRecords[72]`, `consumptionRecords[4]`, `inventoryItems[7]` | **Primary store** for `canteen-data.store.ts:32` — core canteen ERP is NOT in PostgreSQL! |
| `backend/backend/data/transport_store.json` | 21.0 KB | `fleet[5]`, `drivers[5]`, `routes[5]`, `passes[5]`, `trips[4]`, `telemetry[5]`, `permissions[21]` | **Primary store** for `transport.service.ts:69` + **CWD path bug** (`process.cwd() + 'backend/data'`)! |
| `backend/data/calendar_notes_store.json` | 734 B | `notes[2]` | Fallback for `calendar-notes.service.ts:32` (table missing from migrations) — **tracked in git!** |
| `backend/data/user_preferences_store.json` | 65 B | `prin-001` theme/language | Fallback for `auth.service.ts:493,527` (table missing from migrations + **CWD path bug**) — **tracked in git!** |

---

## 7. Missing Enterprise ERP Models
- **Attendance:** `AttendanceSession`, `StudentAttendance` (per-date/period records)
- **Marks & Exams:** Normalized `Assessment`, `AssessmentScore`, `ExamRegistration`, `HallTicket`, `SeatingPlan`, `ResultSheet`, `Transcript`, `RevaluationRequest`, `GradingScale`
- **Digital Evaluation:** `AnswerScript`, `EvaluatorAssignment`, `EvaluationRubric`, `ScriptAnnotation`, `ModerationLog`
- **Assignment:** `Assignment`, `AssignmentSubmission`, `AssignmentRubric`
- **Finance / Accounts:** `LedgerAccount`, `JournalEntry`, `JournalLine`, `Invoice`, `PaymentGatewayOrder`, `PaymentWebhookLog`, `Expense`, `Payroll`, `Vendor`, `VendorBill`
- **Scholarship:** `ScholarshipScheme`, `ScholarshipApplication`, `ScholarshipDisbursement`, `ScholarshipAppeal`
- **Hostel:** `HostelAllocation` (remove snapshot fields from `Student`), `HostelAttendanceSession`, `MessBill`
- **Staff / HR:** `StaffProfile` (linking all non-teaching/admin roles to `User`), `FacultyLeave`, `Appraisal`
- **AI Chatbot:** `AiChatSession`, `AiChatMessage`, `AiFeedback`, `KnowledgeDocument`
- **Campus Operations:** `MaintenanceTicket`, `Asset`, `EnergyLog`, `CampusServiceRequest`

