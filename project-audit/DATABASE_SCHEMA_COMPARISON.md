# APNA CAMPUS — Database Schema Comparison (Phase 0.4B)

**Date:** 22 December 2026  
**Live Neon Read-Only Audit Status:** **BLOCKED / UNREACHABLE** (configured Neon host failed TCP connectivity and DNS lookup returned no records — see [NEON_DATABASE_AUDIT.md](./NEON_DATABASE_AUDIT.md)).  
**Comparison Basis:** Authoritative [schema.prisma](file:///d:/campus/backend/prisma/schema.prisma) (`134` models) vs. (a) **Live Neon** (`UNVERIFIED — unreachable`) and (b) **Replayed 12-Valid Legacy Migrations** (`72 / 134` = **`53.7%`** coverage; verified on isolated PG 18.3 in Phase 0.4A.1) and (c) **Staged Clean Baseline** (`134 / 134` = **`100.0%`**).

| Model | Expected Table | Existing Table (Live Neon) | Missing Columns / Drift (vs Legacy Chain) | Relationship Issues | Status |
|---|---|---|---|---|---|
| `User` | `User` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 8 out / 18 in | Unverified (Live) / Present in Legacy |
| `DocumentRecord` | `DocumentRecord` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 5 in | Missing in Legacy / Present in Clean Baseline |
| `DocumentVersion` | `DocumentVersion` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 1 in | Missing in Legacy / Present in Clean Baseline |
| `DocumentAuditEntry` | `DocumentAuditEntry` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 1 in | Missing in Legacy / Present in Clean Baseline |
| `ApprovalWorkflow` | `ApprovalWorkflow` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 2 in | Missing in Legacy / Present in Clean Baseline |
| `ApprovalWorkflowEvent` | `ApprovalWorkflowEvent` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 1 in | Missing in Legacy / Present in Clean Baseline |
| `Student` | `Student` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 2 out / 13 in | Unverified (Live) / Present in Legacy |
| `Guardian` | `Guardian` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `Address` | `Address` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `Document` | `Document` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `Faculty` | `Faculty` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 2 in | Unverified (Live) / Present in Legacy |
| `Hod` | `Hod` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `Department` | `Department` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Semester` | `Semester` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Section` | `Section` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Subject` | `Subject` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `MarkingScheme` | `MarkingScheme` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `AssessmentMark` | `AssessmentMark` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `ApprovalQueue` | `ApprovalQueue` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `AuditLog` | `AuditLog` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `AttendanceRecord` | `AttendanceRecord` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `BiometricLog` | `BiometricLog` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `FeeStructure` | `FeeStructure` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `FeeTransaction` | `FeeTransaction` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Scholarship` | `Scholarship` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Hostel` | `Hostel` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `HostelRoom` | `HostelRoom` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `HostelComplaint` | `HostelComplaint` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `HostelVisitor` | `HostelVisitor` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `CampusGateMovement` | `campus_gate_movements` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `DynamicQrToken` | `dynamic_qr_tokens` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `GateCheckpoint` | `gate_checkpoints` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `StudentMovementRequest` | `student_movement_requests` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `OverdueReturnRecord` | `overdue_return_records` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `ShiftHandoverLog` | `shift_handover_logs` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `SecurityShiftNote` | `security_shift_notes` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `FoodFeedback` | `FoodFeedback` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `MessMenuSchedule` | `MessMenuSchedule` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `FoodItem` | `FoodItem` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `CanteenOrder` | `CanteenOrder` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `StaffRoster` | `StaffRoster` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `WardenPermissionSetting` | `WardenPermissionSetting` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Notice` | `Notice` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `BlogPost` | `BlogPost` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `FeedbackSurvey` | `FeedbackSurvey` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Notification` | `Notification` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 0 out / 1 in | Unverified (Live) / Present in Legacy |
| `NotificationRecipient` | `NotificationRecipient` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `NotificationPreference` | `NotificationPreference` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Holiday` | `Holiday` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `ExamSchedule` | `ExamSchedule` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `LibraryBook` | `LibraryBook` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `LibraryTransaction` | `LibraryTransaction` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `PlacementDrive` | `PlacementDrive` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `PlacementApplication` | `PlacementApplication` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `TransportRoute` | `TransportRoute` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `LabEquipment` | `LabEquipment` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Laboratory` | `Laboratory` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `LabRequisition` | `LabRequisition` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `LabComplaintWorkOrder` | `LabComplaintWorkOrder` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `LabPracticalSession` | `LabPracticalSession` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `SystemSetting` | `SystemSetting` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `WorkflowRequest` | `WorkflowRequest` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Institution` | `Institution` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 0 out / 1 in | Unverified (Live) / Present in Legacy |
| `Campus` | `Campus` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `Programme` | `Programme` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 0 out / 4 in | Unverified (Live) / Present in Legacy |
| `AcademicYear` | `AcademicYear` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `AdmissionSequence` | `AdmissionSequence` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `Applicant` | `Applicant` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `StudentEnrollment` | `StudentEnrollment` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 2 out / 0 in | Unverified (Live) / Present in Legacy |
| `ClassNote` | `ClassNote` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `FacultyQuiz` | `FacultyQuiz` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 0 out / 1 in | Unverified (Live) / Present in Legacy |
| `QuizSubmission` | `QuizSubmission` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 2 out / 0 in | Unverified (Live) / Present in Legacy |
| `CourseOffering` | `CourseOffering` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 1 in | Unverified (Live) / Present in Legacy |
| `FacultyAssignment` | `FacultyAssignment` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 2 out / 0 in | Unverified (Live) / Present in Legacy |
| `Permission` | `Permission` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 0 out / 1 in | Unverified (Live) / Present in Legacy |
| `UserRole` | `UserRole` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 2 out / 0 in | Unverified (Live) / Present in Legacy |
| `StudentComplaint` | `StudentComplaint` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 0 out / 3 in | Missing in Legacy / Present in Clean Baseline |
| `ComplaintResponse` | `ComplaintResponse` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `ComplaintStatusHistory` | `ComplaintStatusHistory` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `ComplaintHodReview` | `ComplaintHodReview` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `FacultyNotification` | `FacultyNotification` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 0 out / 1 in | Missing in Legacy / Present in Clean Baseline |
| `FacultyNotificationRecipient` | `FacultyNotificationRecipient` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `Room` | `Room` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 0 out / 2 in | Missing in Legacy / Present in Clean Baseline |
| `AcademicScheduleConfig` | `AcademicScheduleConfig` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `FacultyAvailability` | `FacultyAvailability` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `RoomAvailability` | `RoomAvailability` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `Timetable` | `Timetable` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 0 out / 2 in | Missing in Legacy / Present in Clean Baseline |
| `TimetableEntry` | `TimetableEntry` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `TimetableGenerationJob` | `TimetableGenerationJob` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TimetableConflict` | `TimetableConflict` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `InternshipIdCard` | `InternshipIdCard` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `BonafideApplication` | `bonafide_applications` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 4 in | Unverified (Live) / Present in Legacy |
| `BonafideRevision` | `bonafide_revisions` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `BonafideReview` | `bonafide_reviews` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `BonafideCertificate` | `bonafide_certificates` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `BonafideAuditLog` | `bonafide_audit_logs` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | 1 out / 0 in | Unverified (Live) / Present in Legacy |
| `SecurityIncident` | `SecurityIncident` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `SystemLog` | `SystemLog` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `UserSession` | `UserSession` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `IntegrationConfig` | `IntegrationConfig` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `BackupSnapshot` | `BackupSnapshot` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `AdministrativeApproval` | `AdministrativeApproval` | UNVERIFIED (Neon unreachable) | Live Neon unverified; check `User.campusIdentity` & `Role` enum in legacy chain | Isolated (0 FK in/out) | Unverified (Live) / Present in Legacy |
| `ChatSession` | `ChatSession` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `Conversation` | `Conversation` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 3 in | Missing in Legacy / Present in Clean Baseline |
| `ConversationMember` | `ConversationMember` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `DirectPair` | `DirectPair` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 3 out / 2 in | Missing in Legacy / Present in Clean Baseline |
| `Message` | `Message` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 4 out / 3 in | Missing in Legacy / Present in Clean Baseline |
| `MessageAttachment` | `MessageAttachment` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 1 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `MessageHidden` | `MessageHidden` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `MessageReceipt` | `MessageReceipt` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | 2 out / 0 in | Missing in Legacy / Present in Clean Baseline |
| `face_attendance_logs` | `face_attendance_logs` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `CalendarNote` | `calendar_notes` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `UserPreference` | `user_preferences` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportVehicle` | `transport_vehicles` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportDriver` | `transport_drivers` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportPass` | `transport_passes` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportTrip` | `transport_trips` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportTelemetry` | `transport_telemetry` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportBoarding` | `transport_boarding` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportMaintenance` | `transport_maintenance` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportFuelLog` | `transport_fuel_logs` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportFeeRecord` | `transport_fee_records` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportCompliance` | `transport_compliance` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportComplaint` | `transport_complaints` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportAccident` | `transport_accidents` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportParking` | `transport_parking` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportStaffAttendance` | `transport_staff_attendance` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportNotification` | `transport_notifications` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportRequest` | `transport_requests` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportSafetyInspection` | `transport_safety_inspections` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportSchedule` | `transport_schedules` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportInventory` | `transport_inventory` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportPolicy` | `transport_policies` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |
| `TransportPermission` | `transport_permissions` | UNVERIFIED (Neon unreachable) | Entire table absent in legacy 14-migration chain | Isolated (0 FK in/out) | Missing in Legacy / Present in Clean Baseline |

**Summary:** Total Models = **134** | Expected Tables = **134** | Live Neon Coverage = **UNVERIFIED (unreachable)** | Legacy Chain Coverage = **72/134 (53.7%)** | Staged Clean Baseline Coverage = **134/134 (100.0%)**
