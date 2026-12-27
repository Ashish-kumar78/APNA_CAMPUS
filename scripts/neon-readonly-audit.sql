-- ============================================================================
-- APNA CAMPUS — NEON POSTGRESQL READ-ONLY AUDIT SCRIPT (Phase 0.4A.1)
-- ============================================================================
-- SAFETY: STRICTLY READ-ONLY (SELECT statements only; zero DDL/DML writes).
-- PRIVACY: Aggregate counts & metadata only. Returns ZERO personal student,
--          faculty, email, phone, password, Aadhaar, or financial row data.
-- USAGE:   Run MANUALLY against a Neon staging branch or read-only replica:
--          psql "$NEON_READONLY_URL" -v ON_ERROR_STOP=1 -f scripts/neon-readonly-audit.sql
-- DO NOT run automatically in CI/CD or against write credentials.
-- ============================================================================

\echo '=== 1. DATABASE & SERVER METADATA ==='
SELECT
  current_database() AS database_name,
  current_schema() AS active_schema,
  version() AS pg_version,
  now() AT TIME ZONE 'UTC' AS audit_timestamp_utc;

\echo '=== 2. APPLIED PRISMA MIGRATIONS (_prisma_migrations) ==='
SELECT
  CASE
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = '_prisma_migrations'
    ) THEN 'EXISTS'
    ELSE 'MISSING'
  END AS prisma_migrations_table_status;

SELECT
  migration_name,
  started_at,
  finished_at,
  rolled_back_at,
  applied_steps_count,
  CASE
    WHEN rolled_back_at IS NOT NULL THEN 'ROLLED_BACK'
    WHEN finished_at IS NULL THEN 'FAILED_OR_INCOMPLETE'
    ELSE 'APPLIED'
  END AS status
FROM "_prisma_migrations"
ORDER BY started_at ASC;

\echo '=== 3. SUMMARY COUNTS (TABLES, ENUMS, FKs, INDEXES) ==='
SELECT 'base_tables' AS metric, count(*) AS count
FROM information_schema.tables
WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
UNION ALL
SELECT 'enums', count(*)
FROM pg_type t
JOIN pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = 'public' AND t.typtype = 'e'
UNION ALL
SELECT 'foreign_keys', count(*)
FROM information_schema.table_constraints
WHERE constraint_schema = 'public' AND constraint_type = 'FOREIGN KEY'
UNION ALL
SELECT 'indexes', count(*)
FROM pg_indexes
WHERE schemaname = 'public';

\echo '=== 4. EXISTING TABLE INVENTORY & APPROXIMATE ROW COUNTS (NO PII) ==='
SELECT
  t.table_name,
  COALESCE(s.n_live_tup, 0) AS est_live_rows
FROM information_schema.tables t
LEFT JOIN pg_stat_user_tables s
  ON s.schemaname = t.table_schema AND s.relname = t.table_name
WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
ORDER BY t.table_name;

\echo '=== 5. EXISTING ENUM INVENTORY & VALUES ==='
SELECT
  t.typname AS enum_name,
  array_agg(e.enumlabel ORDER BY e.enumsortorder) AS enum_values
FROM pg_type t
JOIN pg_enum e ON e.enumtypid = t.oid
JOIN pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname = 'public'
GROUP BY t.typname
ORDER BY t.typname;

\echo '=== 6. FOREIGN KEY INVENTORY ==='
SELECT
  tc.table_name AS source_table,
  kcu.column_name AS source_column,
  ccu.table_name AS target_table,
  ccu.column_name AS target_column,
  rc.delete_rule,
  tc.constraint_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
JOIN information_schema.referential_constraints rc
  ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.table_schema
WHERE tc.constraint_schema = 'public' AND tc.constraint_type = 'FOREIGN KEY'
ORDER BY tc.table_name, tc.constraint_name;

\echo '=== 7. INDEX INVENTORY ==='
SELECT
  tablename AS table_name,
  indexname AS index_name,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;

\echo '=== 8. MISSING EXPECTED SCHEMA OBJECTS (134 EXPECTED PRISMA TABLES) ==='
WITH expected_tables(table_name) AS (
  VALUES
    ('User'),('DocumentRecord'),('DocumentVersion'),('DocumentAuditEntry'),
    ('ApprovalWorkflow'),('ApprovalWorkflowEvent'),('Student'),('Guardian'),
    ('Address'),('Document'),('Faculty'),('Hod'),
    ('Department'),('Semester'),('Section'),('Subject'),
    ('MarkingScheme'),('AssessmentMark'),('ApprovalQueue'),('AuditLog'),
    ('AttendanceRecord'),('BiometricLog'),('FeeStructure'),('FeeTransaction'),
    ('Scholarship'),('Hostel'),('HostelRoom'),('HostelComplaint'),
    ('HostelVisitor'),('campus_gate_movements'),('dynamic_qr_tokens'),('gate_checkpoints'),
    ('student_movement_requests'),('overdue_return_records'),('shift_handover_logs'),('security_shift_notes'),
    ('FoodFeedback'),('MessMenuSchedule'),('FoodItem'),('CanteenOrder'),
    ('StaffRoster'),('WardenPermissionSetting'),('Notice'),('BlogPost'),
    ('FeedbackSurvey'),('Notification'),('NotificationRecipient'),('NotificationPreference'),
    ('Holiday'),('ExamSchedule'),('LibraryBook'),('LibraryTransaction'),
    ('PlacementDrive'),('PlacementApplication'),('TransportRoute'),('LabEquipment'),
    ('Laboratory'),('LabRequisition'),('LabComplaintWorkOrder'),('LabPracticalSession'),
    ('SystemSetting'),('WorkflowRequest'),('Institution'),('Campus'),
    ('Programme'),('AcademicYear'),('AdmissionSequence'),('Applicant'),
    ('StudentEnrollment'),('ClassNote'),('FacultyQuiz'),('QuizSubmission'),
    ('CourseOffering'),('FacultyAssignment'),('Permission'),('UserRole'),
    ('StudentComplaint'),('ComplaintResponse'),('ComplaintStatusHistory'),('ComplaintHodReview'),
    ('FacultyNotification'),('FacultyNotificationRecipient'),('Room'),('AcademicScheduleConfig'),
    ('FacultyAvailability'),('RoomAvailability'),('Timetable'),('TimetableEntry'),
    ('TimetableGenerationJob'),('TimetableConflict'),('InternshipIdCard'),('bonafide_applications'),
    ('bonafide_revisions'),('bonafide_reviews'),('bonafide_certificates'),('bonafide_audit_logs'),
    ('SecurityIncident'),('SystemLog'),('UserSession'),('IntegrationConfig'),
    ('BackupSnapshot'),('AdministrativeApproval'),('ChatSession'),('Conversation'),
    ('ConversationMember'),('DirectPair'),('Message'),('MessageAttachment'),
    ('MessageHidden'),('MessageReceipt'),('face_attendance_logs'),('calendar_notes'),
    ('user_preferences'),('transport_vehicles'),('transport_drivers'),('transport_passes'),
    ('transport_trips'),('transport_telemetry'),('transport_boarding'),('transport_maintenance'),
    ('transport_fuel_logs'),('transport_fee_records'),('transport_compliance'),('transport_complaints'),
    ('transport_accidents'),('transport_parking'),('transport_staff_attendance'),('transport_notifications'),
    ('transport_requests'),('transport_safety_inspections'),('transport_schedules'),('transport_inventory'),
    ('transport_policies'),('transport_permissions')
)
SELECT e.table_name AS missing_from_live_db
FROM expected_tables e
LEFT JOIN information_schema.tables t
  ON t.table_schema = 'public' AND t.table_name = e.table_name
WHERE t.table_name IS NULL
ORDER BY e.table_name;

\echo '=== 9. POTENTIAL ORPHANED RELATIONSHIPS (AGGREGATE COUNTS ONLY) ==='
-- Run safely only if both tables exist (uses DO? No — pure SELECT with subqueries would error
-- if a table is missing; uncomment blocks matching confirmed tables from Section 4):
-- SELECT 'Student.userId -> User.id orphans' AS check_name, count(*) AS orphan_count
--   FROM "Student" s LEFT JOIN "User" u ON u.id = s."userId" WHERE u.id IS NULL;
-- SELECT 'Faculty.userId -> User.id orphans' AS check_name, count(*) AS orphan_count
--   FROM "Faculty" f LEFT JOIN "User" u ON u.id = f."userId" WHERE u.id IS NULL;
-- SELECT 'AuditLog.actorId -> User.id orphans' AS check_name, count(*) AS orphan_count
--   FROM "AuditLog" a LEFT JOIN "User" u ON u.id = a."actorId" WHERE a."actorId" IS NOT NULL AND u.id IS NULL;

\echo '=== 10. AGGREGATE RECORD COUNTS BY USER ROLE (NO PERSONAL DATA) ==='
SELECT role::text AS role, count(*) AS user_count
FROM "User"
GROUP BY role
ORDER BY user_count DESC;
