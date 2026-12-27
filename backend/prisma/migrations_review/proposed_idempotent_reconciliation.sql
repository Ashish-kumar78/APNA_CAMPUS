-- ============================================================================
-- APNA CAMPUS — PROPOSED IDEMPOTENT ADDITIVE RECONCILIATION SQL
-- STATUS: REVIEW ONLY — DO NOT RUN ON LIVE NEON WITHOUT PHASE 0.4B APPROVAL
-- PREREQUISITE: Take a full Neon branch / pg_dump backup before any execution.
-- Generated offline from backend/prisma/schema.prisma (Prisma 5.22.0).
-- ============================================================================
-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'MANAGEMENT', 'PRINCIPAL', 'ADMIN', 'HOD', 'FACULTY', 'STUDENT', 'EXAM_CELL', 'ACCOUNTS', 'LIBRARY', 'PLACEMENT', 'SCHOLARSHIP', 'TRANSPORT', 'HOSTEL', 'STAFF', 'WARDEN', 'CANTEEN', 'ADMISSIONS', 'MAINTENANCE', 'NON_TEACHING', 'SECURITY', 'MESS_MANAGER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ConversationType" AS ENUM ('DIRECT', 'GROUP');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "MemberRole" AS ENUM ('MEMBER', 'ADMIN', 'OWNER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "DocumentStatus" AS ENUM ('UPLOADED', 'PENDING_VERIFICATION', 'UNDER_REVIEW', 'CORRECTION_REQUESTED', 'VERIFIED', 'REJECTED', 'SUPERSEDED', 'EXPIRED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "WorkflowStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED', 'ESCALATED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ApplicantStatus" AS ENUM ('APPLIED', 'VERIFIED', 'APPROVED', 'REJECTED', 'ENROLLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ComplaintCategory" AS ENUM ('TEACHING_RELATED', 'FACULTY_BEHAVIOR', 'COURSE_MATERIAL', 'MARKS_AND_ASSESSMENTS', 'CLASSROOM_ENVIRONMENT', 'OTHER_ACADEMIC');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "ComplaintStatus" AS ENUM ('NEW', 'UNDER_REVIEW', 'RESPONSE_SUBMITTED', 'AWAITING_HOD_REVIEW', 'RESOLVED', 'ESCALATED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "FacultyNotificationCategory" AS ENUM ('EXAMINATION', 'EXAM_TIMETABLE', 'ASSIGNMENT_DEADLINE', 'INTERNAL_ASSESSMENT', 'PRACTICAL_EXAM', 'CLASS_CANCELLATION', 'SCHEDULE_CHANGE', 'EXTRA_CLASS', 'PROJECT_SUBMISSION', 'ACADEMIC_REMINDER', 'GENERAL_ANNOUNCEMENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "NotificationPriority" AS ENUM ('NORMAL', 'IMPORTANT', 'URGENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "NotificationPublishStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'EXPIRED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "RoomType" AS ENUM ('CLASSROOM', 'SMART_CLASSROOM', 'COMPUTER_LAB', 'HARDWARE_LAB', 'ELECTRONICS_LAB', 'SEMINAR_HALL', 'AUDITORIUM', 'WORKSHOP');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "TimetableStatus" AS ENUM ('DRAFT', 'VALIDATED', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'ARCHIVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "InternshipCardStatus" AS ENUM ('PENDING', 'ISSUED', 'EXPIRED', 'REVOKED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "BonafidePurpose" AS ENUM ('INTERNSHIP', 'SCHOLARSHIP_HOSTELLER', 'STUDY_LOAN', 'EXTERNAL_EVENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "BonafideStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'REJECTED', 'APPROVED', 'CERTIFICATE_ISSUED', 'WITHDRAWN');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateEnum
DO $$ BEGIN
  CREATE TYPE "BonafideStage" AS ENUM ('STUDENT_SUBMISSION', 'PLACEMENT_VERIFICATION', 'SCHOLARSHIP_INITIAL_VERIFICATION', 'PRINCIPAL_APPROVAL', 'SCHOLARSHIP_FINAL_APPROVAL', 'COMPLETED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "department" TEXT,
    "designation" TEXT,
    "phone" TEXT,
    "detail" TEXT,
    "campusIdentity" TEXT,
    "displayName" TEXT,
    "profileImageUrl" TEXT,
    "status" "AccountStatus" DEFAULT 'ACTIVE',
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "lastLogin" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "activationToken" TEXT,
    "resetToken" TEXT,
    "tokenExpiresAt" TIMESTAMP(3),
    "isActivated" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "DocumentRecord" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "ownerUserId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "purpose" TEXT,
    "relatedEntityType" TEXT NOT NULL,
    "relatedEntityId" TEXT NOT NULL,
    "storageReference" TEXT NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "currentVerifierId" TEXT,
    "reviewerDecision" TEXT,
    "reason" TEXT,
    "decisionAt" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "accessPolicy" TEXT NOT NULL DEFAULT 'ROLE_BASED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DocumentRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "DocumentVersion" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "storageReference" TEXT NOT NULL,
    "uploadedByUserId" TEXT NOT NULL,
    "status" "DocumentStatus" NOT NULL DEFAULT 'PENDING_VERIFICATION',
    "reviewerDecision" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "DocumentAuditEntry" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "note" TEXT,
    "previousStatus" TEXT,
    "newStatus" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentAuditEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ApprovalWorkflow" (
    "id" TEXT NOT NULL,
    "workflowType" TEXT NOT NULL,
    "linkedEntityType" TEXT NOT NULL,
    "linkedEntityId" TEXT NOT NULL,
    "currentStep" TEXT NOT NULL DEFAULT 'SUBMISSION',
    "currentApproverUserId" TEXT,
    "currentApproverRole" TEXT,
    "status" "WorkflowStatus" NOT NULL DEFAULT 'PENDING',
    "submissionAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decisionAt" TIMESTAMP(3),
    "decision" TEXT,
    "reason" TEXT,
    "threshold" INTEGER NOT NULL DEFAULT 1,
    "escalationRequired" BOOLEAN NOT NULL DEFAULT false,
    "dueAt" TIMESTAMP(3),
    "ownerUserId" TEXT NOT NULL,
    "documentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApprovalWorkflow_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ApprovalWorkflowEvent" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalWorkflowEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Student" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "studentId" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "personalEmail" TEXT,
    "phone" TEXT,
    "gender" TEXT DEFAULT 'Female',
    "dob" TEXT DEFAULT '15-03-2005',
    "bloodGroup" TEXT DEFAULT 'O+',
    "category" TEXT DEFAULT 'General',
    "religion" TEXT DEFAULT 'Hindu',
    "department" TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    "deptCode" TEXT NOT NULL DEFAULT 'CSE',
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "status" TEXT NOT NULL DEFAULT 'Active',
    "cgpa" DOUBLE PRECISION NOT NULL DEFAULT 8.42,
    "attendance" INTEGER NOT NULL DEFAULT 92,
    "walletBalance" DOUBLE PRECISION NOT NULL DEFAULT 1450.0,
    "hostelName" TEXT DEFAULT 'Sarojini Girls Residence (Block A)',
    "roomNumber" TEXT DEFAULT '204',
    "bedNumber" TEXT DEFAULT 'Bed 01 (Window Side)',
    "floor" TEXT DEFAULT 'Floor 2',
    "wardenName" TEXT DEFAULT 'Mrs. Nibedita Das',
    "wardenContact" TEXT DEFAULT '+91 94370 33445',
    "transferConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "transferCampus" TEXT,
    "transferCity" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "programmeId" TEXT,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Guardian" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "relationship" TEXT NOT NULL,
    "contactNumber" TEXT,
    "email" TEXT,

    CONSTRAINT "Guardian_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Address" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'Permanent',
    "addressLine" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'India',
    "pincode" TEXT NOT NULL,

    CONSTRAINT "Address_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Document" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Verified',
    "verifiedByAdmin" BOOLEAN NOT NULL DEFAULT true,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Faculty" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "employeeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "department" TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    "designation" TEXT NOT NULL DEFAULT 'Associate Professor',
    "assignedSubjects" TEXT[],
    "assignedSections" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Faculty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Hod" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "employeeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "department" TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    "deptCode" TEXT NOT NULL DEFAULT 'CSE',
    "experience" TEXT NOT NULL DEFAULT '18 Years',
    "qualification" TEXT NOT NULL DEFAULT 'Ph.D in AI & Systems',
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Hod_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Department" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hod" TEXT NOT NULL,
    "hodEmail" TEXT NOT NULL,
    "studentsCount" INTEGER NOT NULL DEFAULT 0,
    "facultyCount" INTEGER NOT NULL DEFAULT 0,
    "subjectsCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Active',

    CONSTRAINT "Department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Semester" (
    "id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "year" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "status" TEXT NOT NULL DEFAULT 'Active',
    "subjectsCount" INTEGER NOT NULL DEFAULT 6,
    "studentsCount" INTEGER NOT NULL DEFAULT 540,

    CONSTRAINT "Semester_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Section" (
    "id" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "studentsCount" INTEGER NOT NULL DEFAULT 0,
    "classRepresentative" TEXT,
    "room" TEXT,
    "facultyCoordinator" TEXT,

    CONSTRAINT "Section_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Subject" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL DEFAULT 'CSE',
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "credits" INTEGER NOT NULL DEFAULT 4,
    "type" TEXT NOT NULL DEFAULT 'Theory + Lab',
    "assignedFaculty" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "MarkingScheme" (
    "id" TEXT NOT NULL,
    "assessmentType" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "maxMarks" DOUBLE PRECISION NOT NULL,
    "weightage" DOUBLE PRECISION NOT NULL,
    "formula" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',

    CONSTRAINT "MarkingScheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AssessmentMark" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "modular1" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "modular2" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "quiz1" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "quiz2" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "quiz3" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "quiz4" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "quiz5" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "quiz6" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "assignment1" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "assignment2" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "surpriseTest1" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "surpriseTest2" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "labWork" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalMarks" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "finalWeightage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssessmentMark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ApprovalQueue" (
    "id" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "faculty" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "submittedDate" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "hodRemarks" TEXT,
    "reviewedAt" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApprovalQueue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL,
    "user" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "ipAddress" TEXT,
    "status" TEXT DEFAULT 'Success',
    "targetStudent" TEXT,
    "subject" TEXT,
    "assessment" TEXT,
    "oldMark" TEXT,
    "newMark" TEXT,
    "action" TEXT,
    "target" TEXT,
    "oldValue" TEXT,
    "newValue" TEXT,
    "changedAt" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AttendanceRecord" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "faculty" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'Theory',
    "held" INTEGER NOT NULL DEFAULT 0,
    "attended" INTEGER NOT NULL DEFAULT 0,
    "percentage" DOUBLE PRECISION NOT NULL DEFAULT 0,

    CONSTRAINT "AttendanceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "BiometricLog" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "point" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "status" TEXT NOT NULL,

    CONSTRAINT "BiometricLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FeeStructure" (
    "id" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "program" TEXT NOT NULL,
    "tuitionFee" DOUBLE PRECISION NOT NULL,
    "developmentFee" DOUBLE PRECISION NOT NULL,
    "labLibraryFee" DOUBLE PRECISION NOT NULL,
    "examinationFee" DOUBLE PRECISION NOT NULL,
    "hostelMessFee" DOUBLE PRECISION NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "FeeStructure_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FeeTransaction" (
    "id" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "head" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "dueAmount" DOUBLE PRECISION DEFAULT 0,
    "mode" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Verified',
    "receiptNo" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeeTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Scholarship" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "authority" TEXT NOT NULL,
    "benefit" TEXT NOT NULL,
    "beneficiaries" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',

    CONSTRAINT "Scholarship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Hostel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "totalFloors" INTEGER NOT NULL,
    "totalRooms" INTEGER NOT NULL,
    "totalBeds" INTEGER NOT NULL,
    "occupiedBeds" INTEGER NOT NULL,
    "availableBeds" INTEGER NOT NULL,
    "warden" TEXT NOT NULL,
    "contact" TEXT NOT NULL,

    CONSTRAINT "Hostel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "HostelRoom" (
    "id" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "hostelName" TEXT NOT NULL,
    "floor" TEXT NOT NULL,
    "roomNumber" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "occupied" INTEGER NOT NULL,
    "type" TEXT NOT NULL,

    CONSTRAINT "HostelRoom_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "HostelComplaint" (
    "id" TEXT NOT NULL,
    "studentId" TEXT,
    "studentName" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "hostel" TEXT NOT NULL,
    "roomNumber" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "predictedCategory" TEXT,
    "confidence" DOUBLE PRECISION DEFAULT 0.0,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "reviewReason" TEXT,
    "assignedStaffId" TEXT,
    "assignedStaffName" TEXT,
    "assignedStaffPhone" TEXT,
    "assignedStaffRole" TEXT,
    "attachmentUrl" TEXT,
    "assignedAt" TIMESTAMP(3),
    "resolvedAt" TIMESTAMP(3),
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "filedDate" TEXT NOT NULL,
    "resolutionNotes" TEXT,
    "assignedWardenId" TEXT,
    "assignedWardenName" TEXT,
    "assignedWardenContact" TEXT,
    "resolutionDeadline" TIMESTAMP(3),
    "isEscalated" BOOLEAN NOT NULL DEFAULT false,
    "escalatedAt" TIMESTAMP(3),
    "escalationReason" TEXT,
    "workCompletedAt" TIMESTAMP(3),
    "studentVerifiedAt" TIMESTAMP(3),
    "reopenedAt" TIMESTAMP(3),
    "reopenReason" TEXT,
    "reopenAttachmentUrl" TEXT,
    "statusHistory" JSONB,
    "feedbackRating" INTEGER,
    "feedbackText" TEXT,
    "feedbackResolved" BOOLEAN,
    "feedbackAdminComments" TEXT,
    "feedbackSubmittedAt" TIMESTAMP(3),
    "block" TEXT,
    "floor" TEXT,
    "preferredTime" TEXT,
    "internalNotes" TEXT,
    "cleaningInstructions" TEXT,
    "rejectionReason" TEXT,
    "resolvedBy" TEXT,
    "studentVerificationResult" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HostelComplaint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "HostelVisitor" (
    "id" TEXT NOT NULL,
    "visitorName" TEXT NOT NULL,
    "relation" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "inTime" TEXT NOT NULL,
    "outTime" TEXT DEFAULT 'Pending Sign-out',
    "passNumber" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "phone" TEXT,
    "idProofNumber" TEXT,
    "badgeNumber" TEXT,
    "verificationCode" TEXT,
    "verification_code_hash" TEXT,
    "visit_date" TEXT,
    "expected_arrival" TEXT,
    "actual_entry" TIMESTAMP(3),
    "actual_exit" TIMESTAMP(3),
    "student_id" TEXT,
    "status" TEXT DEFAULT 'Approved',
    "preApprovedByStudentId" TEXT,
    "registeredByGuardId" TEXT,
    "hostelName" TEXT,
    "gateNumber" TEXT DEFAULT 'Gate 1',
    "checkInTime" TIMESTAMP(3),
    "checkOutTime" TIMESTAMP(3),
    "visitType" TEXT DEFAULT 'PRE_REGISTERED',
    "hostType" TEXT DEFAULT 'STUDENT',
    "hostUserId" TEXT,
    "hostApprovalStatus" TEXT DEFAULT 'APPROVED',
    "hostApprovedAt" TIMESTAMP(3),
    "hostRemarks" TEXT,
    "qrToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "HostelVisitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "campus_gate_movements" (
    "id" TEXT NOT NULL,
    "movementCode" TEXT NOT NULL,
    "event_id" TEXT,
    "passId" TEXT NOT NULL,
    "student_id" TEXT,
    "rollNumber" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "department" TEXT,
    "hostelName" TEXT,
    "roomNumber" TEXT,
    "direction" TEXT NOT NULL,
    "method" TEXT DEFAULT 'QR',
    "movementTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gateName" TEXT NOT NULL DEFAULT 'Main Campus Gate 1',
    "checkpointType" TEXT DEFAULT 'MAIN_CAMPUS',
    "identityType" TEXT DEFAULT 'STUDENT',
    "qrTokenId" TEXT,
    "decisionStatus" TEXT DEFAULT 'ENTRY_APPROVED',
    "guardId" TEXT NOT NULL DEFAULT 'SEC-101',
    "guardName" TEXT NOT NULL DEFAULT 'Dillip Kumar Pradhan',
    "status" TEXT NOT NULL DEFAULT 'CONFIRMED',
    "isLate" BOOLEAN NOT NULL DEFAULT false,
    "lateDuration" TEXT,
    "remarks" TEXT,
    "parentNotified" BOOLEAN NOT NULL DEFAULT true,
    "offlineSyncId" TEXT,
    "syncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campus_gate_movements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "dynamic_qr_tokens" (
    "id" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userRole" TEXT NOT NULL,
    "identityType" TEXT NOT NULL,
    "identifier" TEXT,
    "nonce" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "gateId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dynamic_qr_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "gate_checkpoints" (
    "id" TEXT NOT NULL,
    "gateCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "assignedGuardId" TEXT,
    "assignedGuardName" TEXT,
    "currentShift" TEXT DEFAULT 'Morning Shift (06:00 - 14:00)',
    "isOnline" BOOLEAN NOT NULL DEFAULT true,
    "allowsStudent" BOOLEAN NOT NULL DEFAULT true,
    "allowsFaculty" BOOLEAN NOT NULL DEFAULT true,
    "allowsStaff" BOOLEAN NOT NULL DEFAULT true,
    "allowsVisitor" BOOLEAN NOT NULL DEFAULT true,
    "allowsVehicle" BOOLEAN NOT NULL DEFAULT false,
    "hardwareStatus" TEXT DEFAULT 'Optical Turnstiles Active',
    "totalMovementsToday" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gate_checkpoints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "student_movement_requests" (
    "id" TEXT NOT NULL,
    "requestCode" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "studentRoll" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "department" TEXT,
    "hostelName" TEXT,
    "roomNumber" TEXT,
    "movementType" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "outDateTime" TIMESTAMP(3) NOT NULL,
    "expectedInDateTime" TIMESTAMP(3) NOT NULL,
    "actualOutDateTime" TIMESTAMP(3),
    "actualInDateTime" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "wardenId" TEXT,
    "wardenName" TEXT,
    "wardenRemarks" TEXT,
    "parentApprovalRequired" BOOLEAN NOT NULL DEFAULT false,
    "parentApproved" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_movement_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "overdue_return_records" (
    "id" TEXT NOT NULL,
    "movementRequestId" TEXT,
    "studentRoll" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "hostelName" TEXT,
    "roomNumber" TEXT,
    "destination" TEXT,
    "expectedReturnTime" TIMESTAMP(3) NOT NULL,
    "actualReturnTime" TIMESTAMP(3),
    "overdueMinutes" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'OVERDUE',
    "wardenAlertSent" BOOLEAN NOT NULL DEFAULT true,
    "resolutionNotes" TEXT,
    "resolvedBy" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "overdue_return_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "shift_handover_logs" (
    "id" TEXT NOT NULL,
    "shiftCode" TEXT NOT NULL,
    "gateName" TEXT NOT NULL,
    "outgoingGuardId" TEXT NOT NULL,
    "outgoingGuardName" TEXT NOT NULL,
    "incomingGuardId" TEXT NOT NULL,
    "incomingGuardName" TEXT NOT NULL,
    "shiftType" TEXT NOT NULL,
    "gateCondition" TEXT NOT NULL DEFAULT 'Operational & Secure',
    "scannerCondition" TEXT NOT NULL DEFAULT 'Calibrated & Online',
    "pendingIncidentsCount" INTEGER NOT NULL DEFAULT 0,
    "pendingVisitorsCount" INTEGER NOT NULL DEFAULT 0,
    "unresolvedOverdueCount" INTEGER NOT NULL DEFAULT 0,
    "equipmentStatus" TEXT NOT NULL DEFAULT 'All radios, batons, optical sensors intact',
    "handoverRemarks" TEXT,
    "acknowledgedByIncoming" BOOLEAN NOT NULL DEFAULT true,
    "acknowledgedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shift_handover_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "security_shift_notes" (
    "id" TEXT NOT NULL,
    "security_user_id" TEXT NOT NULL,
    "guard_name" TEXT,
    "gate_name" TEXT DEFAULT 'Main Campus Gate 1',
    "shift_date" TEXT NOT NULL,
    "shift_type" TEXT DEFAULT 'Morning',
    "note" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "security_shift_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FoodFeedback" (
    "id" TEXT NOT NULL,
    "feedbackCode" TEXT NOT NULL,
    "studentId" TEXT,
    "studentName" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "hostelId" TEXT,
    "hostelName" TEXT NOT NULL,
    "mealDate" TEXT NOT NULL,
    "mealType" TEXT NOT NULL,
    "foodItems" TEXT NOT NULL,
    "qualityRating" INTEGER NOT NULL DEFAULT 5,
    "tasteRating" INTEGER NOT NULL DEFAULT 5,
    "temperatureRating" INTEGER NOT NULL DEFAULT 5,
    "hygieneRating" INTEGER NOT NULL DEFAULT 5,
    "quantity" TEXT NOT NULL DEFAULT 'Appropriate',
    "overallRating" INTEGER NOT NULL DEFAULT 5,
    "category" TEXT NOT NULL DEFAULT 'Taste',
    "comments" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Submitted',
    "priority" TEXT NOT NULL DEFAULT 'Normal',
    "assignedWarden" TEXT,
    "internalNotes" TEXT,
    "response" TEXT,
    "respondedBy" TEXT,
    "respondedAt" TIMESTAMP(3),
    "correctiveAction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FoodFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "MessMenuSchedule" (
    "id" TEXT NOT NULL,
    "dayOfWeek" TEXT NOT NULL,
    "mealType" TEXT NOT NULL,
    "items" TEXT NOT NULL,
    "timing" TEXT NOT NULL,
    "calories" TEXT,
    "hostel" TEXT DEFAULT 'All Hostels',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MessMenuSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FoodItem" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "prepTime" TEXT NOT NULL,
    "calories" TEXT NOT NULL,

    CONSTRAINT "FoodItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CanteenOrder" (
    "id" TEXT NOT NULL,
    "studentId" TEXT,
    "studentName" TEXT NOT NULL,
    "rollNumber" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "paymentMode" TEXT NOT NULL DEFAULT 'RFID Smart Card',
    "orderedAt" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CanteenOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "StaffRoster" (
    "id" TEXT NOT NULL,
    "staffType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gender" TEXT,
    "roleOrCategory" TEXT,
    "outletOrZone" TEXT,
    "assignedHostelOrPost" TEXT,
    "roomOffice" TEXT,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "shift" TEXT NOT NULL,
    "badgeNumber" TEXT,
    "fssaiLicense" TEXT,
    "emergencyContact" TEXT,
    "speciality" TEXT,
    "qualification" TEXT,
    "assignedAgency" TEXT,
    "bloodGroup" TEXT,
    "residentsCount" INTEGER,
    "totalBeds" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "joiningYear" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StaffRoster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "WardenPermissionSetting" (
    "id" TEXT NOT NULL,
    "wardenId" TEXT NOT NULL,
    "permissions" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WardenPermissionSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Notice" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "publisher" TEXT NOT NULL,
    "pinned" BOOLEAN NOT NULL DEFAULT false,
    "summary" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "attachment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "BlogPost" (
    "id" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "dept" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "likes" INTEGER NOT NULL DEFAULT 0,
    "comments" INTEGER NOT NULL DEFAULT 0,
    "bookmarked" BOOLEAN NOT NULL DEFAULT false,
    "liked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BlogPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FeedbackSurvey" (
    "id" TEXT NOT NULL,
    "formType" TEXT NOT NULL,
    "targetId" TEXT,
    "targetName" TEXT,
    "rating" INTEGER NOT NULL,
    "comments" TEXT,
    "studentId" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FeedbackSurvey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Notification" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "priority" TEXT NOT NULL DEFAULT 'NORMAL',
    "sourceModule" TEXT NOT NULL DEFAULT 'system',
    "eventType" TEXT,
    "actionTab" TEXT,
    "actionLabel" TEXT,
    "senderId" TEXT,
    "senderName" TEXT,
    "senderRole" TEXT,
    "senderDept" TEXT,
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "targetScope" TEXT,
    "dedupKey" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "role" TEXT,
    "time" TEXT,
    "unread" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "NotificationRecipient" (
    "id" TEXT NOT NULL,
    "notificationId" TEXT NOT NULL,
    "userId" TEXT,
    "recipientRole" TEXT NOT NULL DEFAULT 'STUDENT',
    "recipientIdentifier" TEXT NOT NULL,
    "recipientName" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "isDismissed" BOOLEAN NOT NULL DEFAULT false,
    "dismissedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "NotificationPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "userIdentifier" TEXT NOT NULL,
    "emailAlerts" BOOLEAN NOT NULL DEFAULT true,
    "smsAlerts" BOOLEAN NOT NULL DEFAULT false,
    "academicAlerts" BOOLEAN NOT NULL DEFAULT true,
    "financialAlerts" BOOLEAN NOT NULL DEFAULT true,
    "placementAlerts" BOOLEAN NOT NULL DEFAULT true,
    "urgentAlerts" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Holiday" (
    "id" TEXT NOT NULL,
    "rawDate" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "daysLeft" INTEGER,

    CONSTRAINT "Holiday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ExamSchedule" (
    "id" TEXT NOT NULL,
    "examCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "department" TEXT NOT NULL DEFAULT 'All Departments',
    "session" TEXT NOT NULL DEFAULT 'Morning (10:00 AM - 01:00 PM)',
    "startDate" TEXT NOT NULL,
    "endDate" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "totalAppeared" INTEGER NOT NULL DEFAULT 0,
    "passPercentage" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "hallTicketLive" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "LibraryBook" (
    "id" TEXT NOT NULL,
    "isbn" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "department" TEXT NOT NULL DEFAULT 'General',
    "category" TEXT NOT NULL DEFAULT 'Textbook',
    "totalCopies" INTEGER NOT NULL DEFAULT 5,
    "availableCopies" INTEGER NOT NULL DEFAULT 5,
    "shelfLocation" TEXT NOT NULL DEFAULT 'Stack A-1',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryBook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "LibraryTransaction" (
    "id" TEXT NOT NULL,
    "bookId" TEXT NOT NULL,
    "bookTitle" TEXT NOT NULL,
    "studentRoll" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "issueDate" TEXT NOT NULL,
    "dueDate" TEXT NOT NULL,
    "returnDate" TEXT,
    "fineAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Issued',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LibraryTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PlacementDrive" (
    "id" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "roleTitle" TEXT NOT NULL,
    "packageLPA" DOUBLE PRECISION NOT NULL,
    "minCgpa" DOUBLE PRECISION NOT NULL DEFAULT 6.5,
    "eligibleBranches" TEXT[],
    "driveDate" TEXT NOT NULL,
    "venue" TEXT NOT NULL DEFAULT 'Auditorium / Online',
    "registeredCount" INTEGER NOT NULL DEFAULT 0,
    "shortlistedCount" INTEGER NOT NULL DEFAULT 0,
    "selectedCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlacementDrive_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "PlacementApplication" (
    "id" TEXT NOT NULL,
    "driveId" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "studentRoll" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "cgpa" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Applied',
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlacementApplication_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "TransportRoute" (
    "id" TEXT NOT NULL,
    "routeNumber" TEXT NOT NULL,
    "routeName" TEXT NOT NULL,
    "busNumber" TEXT NOT NULL,
    "driverName" TEXT NOT NULL,
    "driverContact" TEXT NOT NULL,
    "totalCapacity" INTEGER NOT NULL DEFAULT 45,
    "allocatedCount" INTEGER NOT NULL DEFAULT 0,
    "departureTime" TEXT NOT NULL DEFAULT '07:15 AM',
    "eveningArrival" TEXT DEFAULT '05:30 PM',
    "stops" TEXT[],
    "farePerSemester" DOUBLE PRECISION NOT NULL DEFAULT 15000,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "disruptionNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TransportRoute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "LabEquipment" (
    "id" TEXT NOT NULL,
    "equipmentCode" TEXT NOT NULL,
    "equipmentName" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Instruments',
    "labName" TEXT NOT NULL,
    "labCode" TEXT,
    "department" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "availableQuantity" INTEGER NOT NULL DEFAULT 1,
    "issuedQuantity" INTEGER NOT NULL DEFAULT 0,
    "condition" TEXT NOT NULL DEFAULT 'Available',
    "purchaseInfo" TEXT,
    "unitPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Available',
    "lastServiced" TEXT NOT NULL DEFAULT 'Never',
    "inCharge" TEXT NOT NULL DEFAULT 'Lab In-Charge',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabEquipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Laboratory" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "building" TEXT NOT NULL,
    "room" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL DEFAULT 40,
    "inChargeId" TEXT,
    "inChargeName" TEXT,
    "assignedStaff" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Operational',
    "safetyStatus" TEXT NOT NULL DEFAULT 'Compliant',
    "operatingHours" TEXT DEFAULT '08:30 AM – 05:00 PM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Laboratory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "LabRequisition" (
    "id" TEXT NOT NULL,
    "requisitionNumber" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "labCode" TEXT NOT NULL,
    "equipmentName" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Instruments',
    "requestedQuantity" INTEGER NOT NULL DEFAULT 1,
    "estimatedCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "urgency" TEXT NOT NULL DEFAULT 'Normal',
    "reason" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "requesterName" TEXT NOT NULL,
    "requesterRole" TEXT NOT NULL DEFAULT 'STAFF',
    "status" TEXT NOT NULL DEFAULT 'Submitted',
    "adminRemarks" TEXT,
    "reviewedBy" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "issuedBy" TEXT,
    "issuedAt" TIMESTAMP(3),
    "history" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabRequisition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "LabComplaintWorkOrder" (
    "id" TEXT NOT NULL,
    "complaintNumber" TEXT NOT NULL,
    "workOrderNumber" TEXT,
    "department" TEXT NOT NULL,
    "labCode" TEXT NOT NULL,
    "equipmentCode" TEXT,
    "equipmentName" TEXT NOT NULL,
    "issueType" TEXT NOT NULL DEFAULT 'Damaged Instrument',
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "description" TEXT NOT NULL,
    "photoUrl" TEXT,
    "reporterId" TEXT NOT NULL,
    "reporterName" TEXT NOT NULL,
    "reporterRole" TEXT NOT NULL DEFAULT 'STAFF',
    "status" TEXT NOT NULL DEFAULT 'Submitted',
    "adminRemarks" TEXT,
    "assignedTechnician" TEXT,
    "assignedAt" TIMESTAMP(3),
    "resolutionNotes" TEXT,
    "completedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "history" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabComplaintWorkOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "LabPracticalSession" (
    "id" TEXT NOT NULL,
    "sessionCode" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "labCode" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "facultyName" TEXT NOT NULL,
    "facultyId" TEXT,
    "semester" TEXT NOT NULL DEFAULT '5th Semester',
    "section" TEXT NOT NULL DEFAULT 'A',
    "batch" TEXT NOT NULL DEFAULT 'Batch A1',
    "sessionDate" TEXT NOT NULL,
    "timeSlot" TEXT NOT NULL,
    "experimentTitle" TEXT NOT NULL,
    "expectedStudents" INTEGER NOT NULL DEFAULT 30,
    "presentStudents" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "attendanceTaken" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabPracticalSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SystemSetting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'General',
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "WorkflowRequest" (
    "id" TEXT NOT NULL,
    "workflowType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "requesterName" TEXT NOT NULL,
    "requesterRole" TEXT NOT NULL,
    "department" TEXT,
    "details" JSONB NOT NULL,
    "currentStage" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "approverId" TEXT,
    "approverName" TEXT,
    "approvalNotes" TEXT,
    "history" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WorkflowRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Institution" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tagline" TEXT,
    "address" TEXT,
    "website" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "affiliations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Institution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Campus" (
    "id" TEXT NOT NULL,
    "institutionId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isMainCampus" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Programme" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "degreeType" TEXT NOT NULL DEFAULT 'UG',
    "departmentCode" TEXT NOT NULL DEFAULT 'CSE',
    "durationYears" INTEGER NOT NULL DEFAULT 4,
    "totalSemesters" INTEGER NOT NULL DEFAULT 8,
    "creditsRequired" INTEGER NOT NULL DEFAULT 160,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Programme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AcademicYear" (
    "id" TEXT NOT NULL,
    "year" TEXT NOT NULL,
    "startDate" TEXT,
    "endDate" TEXT,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AcademicYear_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AdmissionSequence" (
    "key" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdmissionSequence_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Applicant" (
    "id" TEXT NOT NULL,
    "applicationNo" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "gender" TEXT NOT NULL DEFAULT 'Not Specified',
    "dob" TEXT,
    "category" TEXT NOT NULL DEFAULT 'General',
    "programmeId" TEXT,
    "programmeName" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "tenthMarks" DOUBLE PRECISION,
    "twelfthMarks" DOUBLE PRECISION,
    "entranceExam" TEXT,
    "entranceRank" INTEGER,
    "status" "ApplicantStatus" NOT NULL DEFAULT 'APPLIED',
    "verifiedBy" TEXT,
    "approvedBy" TEXT,
    "rejectionReason" TEXT,
    "documents" JSONB DEFAULT '[]',
    "studentId" TEXT,
    "enrolledUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Applicant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "StudentEnrollment" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "programmeId" TEXT,
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "semester" TEXT NOT NULL,
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "status" TEXT NOT NULL DEFAULT 'Enrolled',
    "sgpa" DOUBLE PRECISION,
    "cgpa" DOUBLE PRECISION,
    "attendanceRate" DOUBLE PRECISION,
    "enrolledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "promotedAt" TIMESTAMP(3),

    CONSTRAINT "StudentEnrollment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ClassNote" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "subjectCode" TEXT,
    "lectureDate" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "description" TEXT,
    "semester" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "fileData" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "reviewerRemarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FacultyQuiz" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "date" TEXT,
    "duration" INTEGER NOT NULL DEFAULT 30,
    "totalMarks" DOUBLE PRECISION NOT NULL DEFAULT 10,
    "assessmentSlot" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "questions" JSONB NOT NULL,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacultyQuiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "QuizSubmission" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "answers" JSONB NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuizSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "CourseOffering" (
    "id" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "programmeId" TEXT,
    "department" TEXT NOT NULL DEFAULT 'CSE',
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "credits" INTEGER NOT NULL DEFAULT 4,
    "type" TEXT NOT NULL DEFAULT 'Theory + Lab',
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourseOffering_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FacultyAssignment" (
    "id" TEXT NOT NULL,
    "courseOfferingId" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "role" TEXT NOT NULL DEFAULT 'Lead Instructor',
    "allocatedHours" INTEGER NOT NULL DEFAULT 4,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacultyAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Permission" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "UserRole" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "department" TEXT,
    "permissionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "StudentComplaint" (
    "id" TEXT NOT NULL,
    "trackingId" TEXT NOT NULL,
    "category" "ComplaintCategory" NOT NULL DEFAULT 'TEACHING_RELATED',
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "department" TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    "deptCode" TEXT NOT NULL DEFAULT 'CSE',
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "subjectCode" TEXT,
    "subjectName" TEXT,
    "facultyId" TEXT,
    "facultyName" TEXT NOT NULL,
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT true,
    "studentSecretRef" TEXT,
    "status" "ComplaintStatus" NOT NULL DEFAULT 'NEW',
    "isOverdue" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StudentComplaint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ComplaintResponse" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "facultyId" TEXT,
    "facultyName" TEXT NOT NULL,
    "facultyDesignation" TEXT DEFAULT 'Associate Professor',
    "responseComment" TEXT NOT NULL,
    "proposedAction" TEXT,
    "resolutionSummary" TEXT,
    "responseTimeHours" DOUBLE PRECISION DEFAULT 0.0,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintResponse_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ComplaintStatusHistory" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "fromStatus" "ComplaintStatus" NOT NULL,
    "toStatus" "ComplaintStatus" NOT NULL,
    "changedBy" TEXT NOT NULL,
    "changedByRole" TEXT NOT NULL,
    "remarks" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintStatusHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ComplaintHodReview" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "hodId" TEXT,
    "hodName" TEXT NOT NULL,
    "reviewOutcome" TEXT NOT NULL,
    "observations" TEXT NOT NULL,
    "isResponseAdequate" BOOLEAN NOT NULL DEFAULT true,
    "requiresClarification" BOOLEAN NOT NULL DEFAULT false,
    "requiresCorrectiveAction" BOOLEAN NOT NULL DEFAULT false,
    "isEscalated" BOOLEAN NOT NULL DEFAULT false,
    "escalationReason" TEXT,
    "finalReviewStatus" TEXT NOT NULL DEFAULT 'Reviewed',
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintHodReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FacultyNotification" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "category" "FacultyNotificationCategory" NOT NULL DEFAULT 'GENERAL_ANNOUNCEMENT',
    "priority" "NotificationPriority" NOT NULL DEFAULT 'NORMAL',
    "status" "NotificationPublishStatus" NOT NULL DEFAULT 'PUBLISHED',
    "facultyId" TEXT,
    "facultyName" TEXT NOT NULL,
    "facultyDesignation" TEXT NOT NULL DEFAULT 'Associate Professor',
    "facultyEmail" TEXT,
    "department" TEXT NOT NULL DEFAULT 'Computer Science & Engineering',
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "program" TEXT NOT NULL DEFAULT 'B.Tech',
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "subjectCode" TEXT,
    "subjectName" TEXT,
    "scheduledFor" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "attachmentUrl" TEXT,
    "attachmentName" TEXT,
    "totalRecipients" INTEGER NOT NULL DEFAULT 0,
    "totalRead" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacultyNotification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FacultyNotificationRecipient" (
    "id" TEXT NOT NULL,
    "notificationId" TEXT NOT NULL,
    "studentId" TEXT,
    "studentRollNumber" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "studentEmail" TEXT,
    "semester" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "FacultyNotificationRecipient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Room" (
    "id" TEXT NOT NULL,
    "roomNumber" TEXT NOT NULL,
    "building" TEXT NOT NULL DEFAULT 'Main Academic Block',
    "floor" TEXT NOT NULL DEFAULT '3rd Floor',
    "roomType" "RoomType" NOT NULL DEFAULT 'CLASSROOM',
    "capacity" INTEGER NOT NULL DEFAULT 60,
    "department" TEXT NOT NULL DEFAULT 'CSE',
    "isLab" BOOLEAN NOT NULL DEFAULT false,
    "facilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Room_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AcademicScheduleConfig" (
    "id" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "department" TEXT NOT NULL DEFAULT 'CSE',
    "workingDays" TEXT[] DEFAULT ARRAY['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']::TEXT[],
    "periodsPerDay" INTEGER NOT NULL DEFAULT 7,
    "slotTimings" JSONB NOT NULL,
    "maxConsecutiveTheory" INTEGER NOT NULL DEFAULT 3,
    "maxDailyFacultyPeriods" INTEGER NOT NULL DEFAULT 4,
    "preferredLabDays" TEXT[] DEFAULT ARRAY['Tuesday', 'Thursday', 'Friday']::TEXT[],
    "lunchBreakPeriod" INTEGER NOT NULL DEFAULT 4,
    "isDefault" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicScheduleConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "FacultyAvailability" (
    "id" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "dayOfWeek" TEXT NOT NULL,
    "periodIndex" INTEGER NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacultyAvailability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "RoomAvailability" (
    "id" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "dayOfWeek" TEXT NOT NULL,
    "periodIndex" INTEGER NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RoomAvailability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Timetable" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "semester" TEXT NOT NULL DEFAULT 'Semester 5',
    "department" TEXT NOT NULL DEFAULT 'CSE',
    "programmeId" TEXT,
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "status" "TimetableStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "qualityScore" DOUBLE PRECISION NOT NULL DEFAULT 100.0,
    "conflictCount" INTEGER NOT NULL DEFAULT 0,
    "solverDiagnostics" JSONB,
    "infeasibilityNotes" TEXT,
    "generationJobId" TEXT,
    "createdBy" TEXT NOT NULL DEFAULT 'System / HOD',
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMP(3),
    "publishedBy" TEXT,
    "publishedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Timetable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "TimetableEntry" (
    "id" TEXT NOT NULL,
    "timetableId" TEXT NOT NULL,
    "dayOfWeek" TEXT NOT NULL,
    "periodIndex" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "subjectCredits" INTEGER NOT NULL DEFAULT 4,
    "sessionType" TEXT NOT NULL DEFAULT 'THEORY',
    "facultyId" TEXT,
    "facultyName" TEXT,
    "roomId" TEXT,
    "roomNumber" TEXT,
    "section" TEXT NOT NULL DEFAULT 'Section A',
    "durationPeriods" INTEGER NOT NULL DEFAULT 1,
    "isConsecutive" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimetableEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "TimetableGenerationJob" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "stepName" TEXT NOT NULL DEFAULT 'Initiating generation...',
    "department" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "section" TEXT,
    "programmeId" TEXT,
    "scope" TEXT NOT NULL DEFAULT 'SECTION',
    "constraintsConfig" JSONB,
    "diagnostics" JSONB,
    "infeasibilityReport" JSONB,
    "resultTimetableId" TEXT,
    "error" TEXT,
    "initiatedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimetableGenerationJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "TimetableConflict" (
    "id" TEXT NOT NULL,
    "timetableId" TEXT NOT NULL,
    "conflictType" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'HARD',
    "dayOfWeek" TEXT,
    "periodIndex" INTEGER,
    "timeSlot" TEXT,
    "subjectCode" TEXT,
    "facultyName" TEXT,
    "roomNumber" TEXT,
    "section" TEXT,
    "description" TEXT NOT NULL,
    "suggestedAction" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TimetableConflict_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "InternshipIdCard" (
    "id" TEXT NOT NULL,
    "cardNumber" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "registrationNo" TEXT NOT NULL,
    "course" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "batch" TEXT NOT NULL,
    "academicSession" TEXT NOT NULL DEFAULT '2026-2027 (SIP)',
    "company" TEXT NOT NULL DEFAULT 'Central Tool Room and Training Center',
    "designation" TEXT DEFAULT 'Industrial Trainee / Intern',
    "mobile" TEXT,
    "photoUrl" TEXT,
    "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiryDate" TIMESTAMP(3),
    "status" "InternshipCardStatus" NOT NULL DEFAULT 'ISSUED',
    "issuedBy" TEXT NOT NULL DEFAULT 'Internship Cell Coordinator',
    "issuedByUserId" TEXT,
    "verificationToken" TEXT NOT NULL,
    "qrCodeDataUrl" TEXT,
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revocationReason" TEXT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "isCurrent" BOOLEAN NOT NULL DEFAULT true,
    "previousCardId" TEXT,
    "reissueReason" TEXT,
    "history" JSONB DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InternshipIdCard_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "bonafide_applications" (
    "id" TEXT NOT NULL,
    "applicationNumber" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "studentRoll" TEXT NOT NULL,
    "studentName" TEXT NOT NULL,
    "purpose" "BonafidePurpose" NOT NULL,
    "purposeTitle" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL DEFAULT '2026-27',
    "status" "BonafideStatus" NOT NULL DEFAULT 'SUBMITTED',
    "currentStage" "BonafideStage" NOT NULL DEFAULT 'STUDENT_SUBMISSION',
    "currentStageLabel" TEXT NOT NULL DEFAULT 'Submitted by Student',
    "assignedRole" TEXT NOT NULL,
    "isHostellerVerified" BOOLEAN NOT NULL DEFAULT false,
    "formData" JSONB NOT NULL,
    "supportingDocs" JSONB DEFAULT '[]',
    "submissionDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUpdated" TIMESTAMP(3) NOT NULL,
    "currentRevision" INTEGER NOT NULL DEFAULT 1,
    "rejectionReason" TEXT,
    "rejectionCategory" TEXT,
    "correctionInstructions" TEXT,
    "withdrawnAt" TIMESTAMP(3),
    "withdrawalReason" TEXT,

    CONSTRAINT "bonafide_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "bonafide_revisions" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "revisionNumber" INTEGER NOT NULL,
    "formData" JSONB NOT NULL,
    "supportingDocs" JSONB DEFAULT '[]',
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,

    CONSTRAINT "bonafide_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "bonafide_reviews" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "stage" "BonafideStage" NOT NULL,
    "stageName" TEXT NOT NULL,
    "assignedRole" TEXT NOT NULL,
    "reviewerId" TEXT,
    "reviewerName" TEXT NOT NULL,
    "reviewerRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "remarks" TEXT,
    "rejectionCategory" TEXT,
    "reviewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bonafide_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "bonafide_certificates" (
    "id" TEXT NOT NULL,
    "certificateNumber" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "purpose" "BonafidePurpose" NOT NULL,
    "issueDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "validUntil" TIMESTAMP(3),
    "certificateTitle" TEXT NOT NULL,
    "recipient" TEXT,
    "verificationToken" TEXT NOT NULL,
    "qrCodeDataUrl" TEXT,
    "issuedBy" TEXT NOT NULL DEFAULT 'Registrar / Authorized Signatory',
    "issuedByRole" TEXT NOT NULL DEFAULT 'REGISTRAR',
    "pdfUrl" TEXT,
    "meta" JSONB,

    CONSTRAINT "bonafide_certificates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "bonafide_audit_logs" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "performedBy" TEXT NOT NULL,
    "performedByRole" TEXT NOT NULL,
    "previousStatus" TEXT,
    "newStatus" TEXT,
    "remarks" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bonafide_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SecurityIncident" (
    "id" TEXT NOT NULL,
    "incidentCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "affectedAccount" TEXT NOT NULL,
    "reported_by_guard_id" TEXT,
    "reported_by_guard_name" TEXT,
    "hostel_name" TEXT,
    "student_roll" TEXT,
    "location" TEXT DEFAULT 'Main Campus Gate 1',
    "sourceIp" TEXT,
    "detectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "evidence" TEXT,
    "resolutionNotes" TEXT,
    "assignedTo" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolvedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SecurityIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SystemLog" (
    "id" TEXT NOT NULL,
    "logCode" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "level" TEXT NOT NULL,
    "component" TEXT NOT NULL,
    "requestId" TEXT,
    "message" TEXT NOT NULL,
    "latencyMs" DOUBLE PRECISION,
    "ipAddress" TEXT,
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SystemLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "UserSession" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT,
    "identifier" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "ipAddress" TEXT NOT NULL,
    "device" TEXT NOT NULL,
    "loginTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "IntegrationConfig" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "authType" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Operational',
    "latencyMs" INTEGER NOT NULL DEFAULT 20,
    "lastPing" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastError" TEXT,
    "configJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntegrationConfig_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "BackupSnapshot" (
    "id" TEXT NOT NULL,
    "snapshotCode" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "snapshotType" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "databaseVersion" TEXT NOT NULL DEFAULT 'PostgreSQL 16.3',
    "status" TEXT NOT NULL DEFAULT 'Completed',
    "checksum" TEXT NOT NULL,
    "retentionDays" INTEGER NOT NULL DEFAULT 90,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BackupSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AdministrativeApproval" (
    "id" TEXT NOT NULL,
    "approvalCode" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "requesterName" TEXT NOT NULL,
    "requesterRole" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scope" TEXT NOT NULL,
    "justification" TEXT NOT NULL,
    "impactStatement" TEXT,
    "actionHistory" JSONB NOT NULL DEFAULT '[]',
    "decidedAt" TIMESTAMP(3),
    "decidedBy" TEXT,
    "decisionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdministrativeApproval_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ChatSession" (
    "id" TEXT NOT NULL,
    "secretHash" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChatSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Conversation" (
    "id" TEXT NOT NULL,
    "type" "ConversationType" NOT NULL,
    "title" TEXT,
    "avatarUrl" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Conversation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "ConversationMember" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "MemberRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "lastReadAt" TIMESTAMP(3),
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "ConversationMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "DirectPair" (
    "id" TEXT NOT NULL,
    "userLowId" TEXT NOT NULL,
    "userHighId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,

    CONSTRAINT "DirectPair_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Message" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "clientMessageId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "editedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "replyToId" TEXT,

    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "MessageAttachment" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "MessageHidden" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageHidden_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "MessageReceipt" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),

    CONSTRAINT "MessageReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "face_attendance_logs" (
    "id" SERIAL NOT NULL,
    "roll_number" VARCHAR(50) NOT NULL,
    "student_name" VARCHAR(100) NOT NULL,
    "date" VARCHAR(20) NOT NULL,
    "time" VARCHAR(20) NOT NULL,
    "status" VARCHAR(20) DEFAULT 'PRESENT',
    "source" VARCHAR(50) DEFAULT 'FACE_RECOGNITION_AI',
    "created_at" TIMESTAMPTZ(6) DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "face_attendance_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "calendar_notes" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "user_role" TEXT,
    "user_email" TEXT,
    "user_name" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "scheduled_date" TEXT NOT NULL,
    "start_time" TEXT,
    "end_time" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "calendar_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "user_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'light',
    "language" TEXT NOT NULL DEFAULT 'en',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_vehicles" (
    "id" TEXT NOT NULL,
    "bus_number" TEXT NOT NULL,
    "fleet_code" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT '52-Seater Coach',
    "capacity" INTEGER NOT NULL DEFAULT 52,
    "driver" TEXT,
    "driver_phone" TEXT,
    "route_name" TEXT,
    "depot" TEXT NOT NULL DEFAULT 'Campus Central Bus Bay',
    "fuel_type" TEXT NOT NULL DEFAULT 'Diesel (BS-VI)',
    "fitness_expiry" TEXT,
    "insurance_expiry" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "odometer_km" INTEGER NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_vehicles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_drivers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "emergency_contact" TEXT,
    "license_number" TEXT NOT NULL,
    "license_category" TEXT NOT NULL DEFAULT 'HMV',
    "license_expiry" TEXT,
    "experience_years" INTEGER NOT NULL DEFAULT 5,
    "assigned_bus" TEXT,
    "shift" TEXT NOT NULL DEFAULT 'Morning & Evening (06:30 AM - 06:30 PM)',
    "status" TEXT NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_drivers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_passes" (
    "id" TEXT NOT NULL,
    "student_name" TEXT NOT NULL,
    "reg_no" TEXT NOT NULL,
    "roll_number" TEXT NOT NULL,
    "department" TEXT,
    "semester" TEXT,
    "route_name" TEXT NOT NULL,
    "stop_name" TEXT NOT NULL,
    "fare_amount" DOUBLE PRECISION NOT NULL DEFAULT 15000,
    "fee_paid" BOOLEAN NOT NULL DEFAULT true,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "valid_until" TEXT,
    "qr_code" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_passes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_trips" (
    "id" TEXT NOT NULL,
    "trip_name" TEXT NOT NULL,
    "route_number" TEXT,
    "route_name" TEXT NOT NULL,
    "bus_number" TEXT NOT NULL,
    "driver_name" TEXT NOT NULL,
    "shift" TEXT,
    "departure_time" TEXT NOT NULL,
    "estimated_arrival" TEXT,
    "actual_arrival" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "delay_minutes" INTEGER NOT NULL DEFAULT 0,
    "delay_reason" TEXT,
    "passengers_count" INTEGER NOT NULL DEFAULT 0,
    "date" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_trips_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_telemetry" (
    "id" TEXT NOT NULL,
    "vehicle_number" TEXT NOT NULL,
    "fleet_code" TEXT NOT NULL,
    "current_speed" INTEGER NOT NULL DEFAULT 0,
    "speed_limit" INTEGER NOT NULL DEFAULT 60,
    "fuel_level_percent" INTEGER NOT NULL DEFAULT 80,
    "engine_temp" INTEGER NOT NULL DEFAULT 85,
    "latitude" DOUBLE PRECISION NOT NULL DEFAULT 20.2961,
    "longitude" DOUBLE PRECISION NOT NULL DEFAULT 85.8245,
    "location_name" TEXT,
    "telemetry_status" TEXT NOT NULL DEFAULT 'Live',
    "last_ping_time" TEXT,
    "ignition_on" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_telemetry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_boarding" (
    "id" TEXT NOT NULL,
    "student_name" TEXT NOT NULL,
    "roll_number" TEXT NOT NULL,
    "route_name" TEXT NOT NULL,
    "vehicle_number" TEXT NOT NULL,
    "stop_name" TEXT NOT NULL,
    "boarding_status" TEXT NOT NULL DEFAULT 'Boarded',
    "boarding_time" TEXT NOT NULL DEFAULT '--:--',
    "date" TEXT NOT NULL,
    "qr_verified" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_boarding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_maintenance" (
    "id" TEXT NOT NULL,
    "bus_number" TEXT NOT NULL,
    "fleet_code" TEXT NOT NULL,
    "last_service_date" TEXT,
    "next_service_due" TEXT,
    "odometer_km" INTEGER NOT NULL DEFAULT 0,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "service_provider" TEXT,
    "cost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "is_overdue" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_maintenance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_fuel_logs" (
    "id" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "bus_number" TEXT NOT NULL,
    "fleet_code" TEXT NOT NULL,
    "driver_name" TEXT NOT NULL,
    "fuel_type" TEXT NOT NULL DEFAULT 'Diesel (BS-VI)',
    "quantity_litres" DOUBLE PRECISION NOT NULL,
    "price_per_litre" DOUBLE PRECISION NOT NULL,
    "total_cost" DOUBLE PRECISION NOT NULL,
    "odometer_km" INTEGER NOT NULL DEFAULT 0,
    "bunk_name" TEXT,
    "receipt_no" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Approved',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_fuel_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_fee_records" (
    "id" TEXT NOT NULL,
    "student_name" TEXT NOT NULL,
    "roll_number" TEXT NOT NULL,
    "route_name" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "fee_amount" DOUBLE PRECISION NOT NULL,
    "paid_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dues" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "due_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "receipt_no" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_fee_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_compliance" (
    "id" TEXT NOT NULL,
    "bus_number" TEXT NOT NULL,
    "fleet_code" TEXT NOT NULL,
    "registration_date" TEXT,
    "fitness_expiry" TEXT,
    "insurance_policy" TEXT,
    "insurance_expiry" TEXT,
    "puc_number" TEXT,
    "puc_expiry" TEXT,
    "permit_number" TEXT,
    "permit_expiry" TEXT,
    "road_tax_status" TEXT NOT NULL DEFAULT 'Paid (Annual)',
    "status" TEXT NOT NULL DEFAULT 'Compliant',
    "days_remaining" INTEGER NOT NULL DEFAULT 90,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_compliance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_complaints" (
    "id" TEXT NOT NULL,
    "student_name" TEXT NOT NULL,
    "roll_number" TEXT NOT NULL,
    "route_name" TEXT NOT NULL,
    "bus_number" TEXT,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'Medium',
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "submitted_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'In Review',
    "assigned_staff" TEXT,
    "resolution_notes" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_complaints_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_accidents" (
    "id" TEXT NOT NULL,
    "reference_no" TEXT NOT NULL,
    "bus_number" TEXT NOT NULL,
    "route_name" TEXT,
    "driver_name" TEXT,
    "date" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'Low',
    "description" TEXT NOT NULL,
    "immediate_response" TEXT,
    "emergency_assistance" TEXT,
    "responsible_official" TEXT,
    "investigation_status" TEXT NOT NULL DEFAULT 'Under Investigation',
    "follow_up_action" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_accidents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_parking" (
    "id" TEXT NOT NULL,
    "bay_number" TEXT NOT NULL,
    "bus_number" TEXT,
    "fleet_code" TEXT,
    "type" TEXT NOT NULL DEFAULT '52-Seater Coach',
    "status" TEXT NOT NULL DEFAULT 'Available',
    "assigned_driver" TEXT,
    "assigned_date" TEXT,
    "plug_in_charging" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_parking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_staff_attendance" (
    "id" TEXT NOT NULL,
    "staff_name" TEXT NOT NULL,
    "designation" TEXT NOT NULL,
    "license_category" TEXT,
    "assigned_bus" TEXT,
    "shift" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Present On Duty',
    "check_in_time" TEXT,
    "check_out_time" TEXT,
    "availability" TEXT NOT NULL DEFAULT 'On Route',
    "date" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_staff_attendance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_notifications" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "target_group" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "publish_date" TEXT NOT NULL,
    "expiry_date" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'General',
    "status" TEXT NOT NULL DEFAULT 'Published',
    "content" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_requests" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "student_name" TEXT NOT NULL,
    "roll_number" TEXT NOT NULL,
    "current_route" TEXT,
    "requested_route" TEXT,
    "requested_stop" TEXT,
    "reason" TEXT NOT NULL,
    "request_date" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Pending Review',
    "review_notes" TEXT,
    "reviewed_by" TEXT,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_safety_inspections" (
    "id" TEXT NOT NULL,
    "bus_number" TEXT NOT NULL,
    "fleet_code" TEXT NOT NULL,
    "inspection_date" TEXT NOT NULL,
    "inspector" TEXT NOT NULL,
    "score" TEXT NOT NULL DEFAULT '95%',
    "status" TEXT NOT NULL DEFAULT 'Compliant',
    "findings" TEXT,
    "follow_up_date" TEXT,
    "checklist" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_safety_inspections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_schedules" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "routes_active" TEXT NOT NULL,
    "buses_deployed" INTEGER NOT NULL DEFAULT 5,
    "students_transported" INTEGER NOT NULL DEFAULT 0,
    "frequency" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_inventory" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "in_stock" INTEGER NOT NULL DEFAULT 0,
    "min_stock" INTEGER NOT NULL DEFAULT 2,
    "condition" TEXT NOT NULL DEFAULT 'New',
    "location" TEXT,
    "unit_cost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "supplier" TEXT,
    "alert_low_stock" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_inventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_policies" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "transport_permissions" (
    "id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "can_view" BOOLEAN NOT NULL DEFAULT true,
    "can_create" BOOLEAN NOT NULL DEFAULT false,
    "can_edit" BOOLEAN NOT NULL DEFAULT false,
    "can_update" BOOLEAN NOT NULL DEFAULT false,
    "can_delete" BOOLEAN NOT NULL DEFAULT false,
    "can_export" BOOLEAN NOT NULL DEFAULT true,
    "can_manage_settings" BOOLEAN NOT NULL DEFAULT false,
    "updated_by" TEXT,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_permissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_identifier_key" ON "User"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_campusIdentity_key" ON "User"("campusIdentity");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_activationToken_key" ON "User"("activationToken");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_resetToken_key" ON "User"("resetToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "User_identifier_idx" ON "User"("identifier");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "DocumentRecord_documentId_key" ON "DocumentRecord"("documentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DocumentRecord_ownerUserId_idx" ON "DocumentRecord"("ownerUserId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DocumentRecord_status_idx" ON "DocumentRecord"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DocumentRecord_category_idx" ON "DocumentRecord"("category");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DocumentVersion_documentId_idx" ON "DocumentVersion"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "DocumentVersion_documentId_version_key" ON "DocumentVersion"("documentId", "version");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DocumentAuditEntry_documentId_idx" ON "DocumentAuditEntry"("documentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ApprovalWorkflow_ownerUserId_idx" ON "ApprovalWorkflow"("ownerUserId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ApprovalWorkflow_status_idx" ON "ApprovalWorkflow"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ApprovalWorkflowEvent_workflowId_idx" ON "ApprovalWorkflowEvent"("workflowId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Student_userId_key" ON "Student"("userId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Student_studentId_key" ON "Student"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Student_rollNumber_key" ON "Student"("rollNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Student_email_key" ON "Student"("email");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Student_rollNumber_idx" ON "Student"("rollNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Student_studentId_idx" ON "Student"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Faculty_userId_key" ON "Faculty"("userId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Faculty_employeeId_key" ON "Faculty"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Faculty_email_key" ON "Faculty"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Hod_userId_key" ON "Hod"("userId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Hod_employeeId_key" ON "Hod"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Hod_email_key" ON "Hod"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Department_code_key" ON "Department"("code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Semester_number_key" ON "Semester"("number");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Subject_code_key" ON "Subject"("code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AssessmentMark_studentId_subjectCode_key" ON "AssessmentMark"("studentId", "subjectCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AuditLog_user_idx" ON "AuditLog"("user");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AuditLog_role_idx" ON "AuditLog"("role");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "FeeTransaction_receiptNo_key" ON "FeeTransaction"("receiptNo");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelComplaint_rollNumber_idx" ON "HostelComplaint"("rollNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelComplaint_category_idx" ON "HostelComplaint"("category");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelComplaint_status_idx" ON "HostelComplaint"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelComplaint_assignedStaffId_idx" ON "HostelComplaint"("assignedStaffId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelComplaint_assignedWardenName_idx" ON "HostelComplaint"("assignedWardenName");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelComplaint_isEscalated_idx" ON "HostelComplaint"("isEscalated");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelComplaint_resolutionDeadline_idx" ON "HostelComplaint"("resolutionDeadline");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "HostelVisitor_passNumber_key" ON "HostelVisitor"("passNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelVisitor_rollNumber_idx" ON "HostelVisitor"("rollNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelVisitor_verificationCode_idx" ON "HostelVisitor"("verificationCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "HostelVisitor_status_idx" ON "HostelVisitor"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "campus_gate_movements_movementCode_key" ON "campus_gate_movements"("movementCode");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "campus_gate_movements_offlineSyncId_key" ON "campus_gate_movements"("offlineSyncId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "campus_gate_movements_rollNumber_idx" ON "campus_gate_movements"("rollNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "campus_gate_movements_passId_idx" ON "campus_gate_movements"("passId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "campus_gate_movements_direction_idx" ON "campus_gate_movements"("direction");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "campus_gate_movements_movementTime_idx" ON "campus_gate_movements"("movementTime");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "campus_gate_movements_status_idx" ON "campus_gate_movements"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "campus_gate_movements_checkpointType_idx" ON "campus_gate_movements"("checkpointType");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "dynamic_qr_tokens_tokenHash_key" ON "dynamic_qr_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "dynamic_qr_tokens_tokenHash_idx" ON "dynamic_qr_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "dynamic_qr_tokens_userId_idx" ON "dynamic_qr_tokens"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "dynamic_qr_tokens_expiresAt_idx" ON "dynamic_qr_tokens"("expiresAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "dynamic_qr_tokens_isUsed_idx" ON "dynamic_qr_tokens"("isUsed");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "gate_checkpoints_gateCode_key" ON "gate_checkpoints"("gateCode");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "student_movement_requests_requestCode_key" ON "student_movement_requests"("requestCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "student_movement_requests_studentRoll_idx" ON "student_movement_requests"("studentRoll");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "student_movement_requests_status_idx" ON "student_movement_requests"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "student_movement_requests_movementType_idx" ON "student_movement_requests"("movementType");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "overdue_return_records_studentRoll_idx" ON "overdue_return_records"("studentRoll");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "overdue_return_records_status_idx" ON "overdue_return_records"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "shift_handover_logs_shiftCode_key" ON "shift_handover_logs"("shiftCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "security_shift_notes_security_user_id_idx" ON "security_shift_notes"("security_user_id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "security_shift_notes_shift_date_idx" ON "security_shift_notes"("shift_date");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "FoodFeedback_feedbackCode_key" ON "FoodFeedback"("feedbackCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FoodFeedback_rollNumber_idx" ON "FoodFeedback"("rollNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FoodFeedback_hostelName_idx" ON "FoodFeedback"("hostelName");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FoodFeedback_mealDate_idx" ON "FoodFeedback"("mealDate");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FoodFeedback_status_idx" ON "FoodFeedback"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "MessMenuSchedule_dayOfWeek_mealType_key" ON "MessMenuSchedule"("dayOfWeek", "mealType");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "CanteenOrder_token_key" ON "CanteenOrder"("token");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "WardenPermissionSetting_wardenId_key" ON "WardenPermissionSetting"("wardenId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Notification_dedupKey_key" ON "Notification"("dedupKey");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Notification_sourceModule_idx" ON "Notification"("sourceModule");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Notification_category_idx" ON "Notification"("category");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Notification_priority_idx" ON "Notification"("priority");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "NotificationRecipient_recipientIdentifier_isRead_idx" ON "NotificationRecipient"("recipientIdentifier", "isRead");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "NotificationRecipient_recipientRole_isRead_idx" ON "NotificationRecipient"("recipientRole", "isRead");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "NotificationRecipient_userId_isRead_idx" ON "NotificationRecipient"("userId", "isRead");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "NotificationRecipient_recipientIdentifier_isDismissed_idx" ON "NotificationRecipient"("recipientIdentifier", "isDismissed");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "NotificationRecipient_notificationId_recipientIdentifier_key" ON "NotificationRecipient"("notificationId", "recipientIdentifier");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "NotificationPreference_userIdentifier_key" ON "NotificationPreference"("userIdentifier");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ExamSchedule_examCode_key" ON "ExamSchedule"("examCode");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "LibraryBook_isbn_key" ON "LibraryBook"("isbn");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "TransportRoute_routeNumber_key" ON "TransportRoute"("routeNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "LabEquipment_equipmentCode_key" ON "LabEquipment"("equipmentCode");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Laboratory_code_key" ON "Laboratory"("code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "LabRequisition_requisitionNumber_key" ON "LabRequisition"("requisitionNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "LabComplaintWorkOrder_complaintNumber_key" ON "LabComplaintWorkOrder"("complaintNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "LabComplaintWorkOrder_workOrderNumber_key" ON "LabComplaintWorkOrder"("workOrderNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "LabPracticalSession_sessionCode_key" ON "LabPracticalSession"("sessionCode");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "SystemSetting_key_key" ON "SystemSetting"("key");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Institution_code_key" ON "Institution"("code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Campus_code_key" ON "Campus"("code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Programme_code_key" ON "Programme"("code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcademicYear_year_key" ON "AcademicYear"("year");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Applicant_applicationNo_key" ON "Applicant"("applicationNo");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Applicant_applicationNo_idx" ON "Applicant"("applicationNo");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Applicant_status_idx" ON "Applicant"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Applicant_email_academicYear_idx" ON "Applicant"("email", "academicYear");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentEnrollment_studentId_idx" ON "StudentEnrollment"("studentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentEnrollment_academicYear_idx" ON "StudentEnrollment"("academicYear");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentEnrollment_semester_idx" ON "StudentEnrollment"("semester");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ClassNote_status_subject_idx" ON "ClassNote"("status", "subject");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ClassNote_studentId_idx" ON "ClassNote"("studentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyQuiz_subjectCode_section_status_idx" ON "FacultyQuiz"("subjectCode", "section", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "QuizSubmission_studentId_submittedAt_idx" ON "QuizSubmission"("studentId", "submittedAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "QuizSubmission_quizId_studentId_key" ON "QuizSubmission"("quizId", "studentId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "CourseOffering_subjectCode_academicYear_semester_key" ON "CourseOffering"("subjectCode", "academicYear", "semester");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "FacultyAssignment_courseOfferingId_facultyId_section_key" ON "FacultyAssignment"("courseOfferingId", "facultyId", "section");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Permission_slug_key" ON "Permission"("slug");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserRole_userId_idx" ON "UserRole"("userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserRole_role_idx" ON "UserRole"("role");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "StudentComplaint_trackingId_key" ON "StudentComplaint"("trackingId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentComplaint_trackingId_idx" ON "StudentComplaint"("trackingId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentComplaint_facultyName_idx" ON "StudentComplaint"("facultyName");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentComplaint_deptCode_idx" ON "StudentComplaint"("deptCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentComplaint_status_idx" ON "StudentComplaint"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "StudentComplaint_category_idx" ON "StudentComplaint"("category");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ComplaintResponse_complaintId_idx" ON "ComplaintResponse"("complaintId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ComplaintStatusHistory_complaintId_idx" ON "ComplaintStatusHistory"("complaintId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ComplaintHodReview_complaintId_idx" ON "ComplaintHodReview"("complaintId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyNotification_facultyName_idx" ON "FacultyNotification"("facultyName");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyNotification_semester_idx" ON "FacultyNotification"("semester");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyNotification_section_idx" ON "FacultyNotification"("section");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyNotification_subjectCode_idx" ON "FacultyNotification"("subjectCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyNotification_status_idx" ON "FacultyNotification"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyNotificationRecipient_studentRollNumber_idx" ON "FacultyNotificationRecipient"("studentRollNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyNotificationRecipient_isRead_idx" ON "FacultyNotificationRecipient"("isRead");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "FacultyNotificationRecipient_notificationId_studentRollNumb_key" ON "FacultyNotificationRecipient"("notificationId", "studentRollNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Room_roomNumber_key" ON "Room"("roomNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Room_roomNumber_idx" ON "Room"("roomNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Room_roomType_idx" ON "Room"("roomType");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Room_department_idx" ON "Room"("department");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AcademicScheduleConfig_academicYear_department_key" ON "AcademicScheduleConfig"("academicYear", "department");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "FacultyAvailability_facultyId_idx" ON "FacultyAvailability"("facultyId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "FacultyAvailability_facultyId_dayOfWeek_periodIndex_key" ON "FacultyAvailability"("facultyId", "dayOfWeek", "periodIndex");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RoomAvailability_roomId_idx" ON "RoomAvailability"("roomId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "RoomAvailability_roomId_dayOfWeek_periodIndex_key" ON "RoomAvailability"("roomId", "dayOfWeek", "periodIndex");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Timetable_academicYear_department_semester_section_idx" ON "Timetable"("academicYear", "department", "semester", "section");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Timetable_status_idx" ON "Timetable"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimetableEntry_timetableId_idx" ON "TimetableEntry"("timetableId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimetableEntry_dayOfWeek_periodIndex_idx" ON "TimetableEntry"("dayOfWeek", "periodIndex");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimetableEntry_facultyId_idx" ON "TimetableEntry"("facultyId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimetableEntry_roomId_idx" ON "TimetableEntry"("roomId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimetableGenerationJob_status_idx" ON "TimetableGenerationJob"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimetableGenerationJob_department_academicYear_idx" ON "TimetableGenerationJob"("department", "academicYear");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "TimetableConflict_timetableId_idx" ON "TimetableConflict"("timetableId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "InternshipIdCard_cardNumber_key" ON "InternshipIdCard"("cardNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "InternshipIdCard_verificationToken_key" ON "InternshipIdCard"("verificationToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "InternshipIdCard_studentId_idx" ON "InternshipIdCard"("studentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "InternshipIdCard_registrationNo_idx" ON "InternshipIdCard"("registrationNo");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "InternshipIdCard_cardNumber_idx" ON "InternshipIdCard"("cardNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "InternshipIdCard_verificationToken_idx" ON "InternshipIdCard"("verificationToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "InternshipIdCard_status_idx" ON "InternshipIdCard"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "bonafide_applications_applicationNumber_key" ON "bonafide_applications"("applicationNumber");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_applications_studentId_idx" ON "bonafide_applications"("studentId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_applications_studentRoll_idx" ON "bonafide_applications"("studentRoll");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_applications_purpose_idx" ON "bonafide_applications"("purpose");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_applications_status_idx" ON "bonafide_applications"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_applications_currentStage_idx" ON "bonafide_applications"("currentStage");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_applications_assignedRole_idx" ON "bonafide_applications"("assignedRole");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_revisions_applicationId_idx" ON "bonafide_revisions"("applicationId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_reviews_applicationId_idx" ON "bonafide_reviews"("applicationId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_reviews_stage_idx" ON "bonafide_reviews"("stage");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "bonafide_certificates_certificateNumber_key" ON "bonafide_certificates"("certificateNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "bonafide_certificates_applicationId_key" ON "bonafide_certificates"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "bonafide_certificates_verificationToken_key" ON "bonafide_certificates"("verificationToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_certificates_applicationId_idx" ON "bonafide_certificates"("applicationId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_certificates_verificationToken_idx" ON "bonafide_certificates"("verificationToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "bonafide_audit_logs_applicationId_idx" ON "bonafide_audit_logs"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "SecurityIncident_incidentCode_key" ON "SecurityIncident"("incidentCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SecurityIncident_status_idx" ON "SecurityIncident"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SecurityIncident_severity_idx" ON "SecurityIncident"("severity");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SystemLog_level_idx" ON "SystemLog"("level");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SystemLog_component_idx" ON "SystemLog"("component");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "SystemLog_timestamp_idx" ON "SystemLog"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "UserSession_sessionToken_key" ON "UserSession"("sessionToken");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserSession_identifier_idx" ON "UserSession"("identifier");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "UserSession_status_idx" ON "UserSession"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "IntegrationConfig_key_key" ON "IntegrationConfig"("key");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "IntegrationConfig_key_idx" ON "IntegrationConfig"("key");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "BackupSnapshot_snapshotCode_key" ON "BackupSnapshot"("snapshotCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BackupSnapshot_status_idx" ON "BackupSnapshot"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AdministrativeApproval_approvalCode_key" ON "AdministrativeApproval"("approvalCode");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AdministrativeApproval_status_idx" ON "AdministrativeApproval"("status");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ChatSession_secretHash_key" ON "ChatSession"("secretHash");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ChatSession_expiresAt_revokedAt_idx" ON "ChatSession"("expiresAt", "revokedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ChatSession_userId_expiresAt_idx" ON "ChatSession"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Conversation_updatedAt_idx" ON "Conversation"("updatedAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ConversationMember_userId_leftAt_idx" ON "ConversationMember"("userId", "leftAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "ConversationMember_conversationId_userId_key" ON "ConversationMember"("conversationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "DirectPair_conversationId_key" ON "DirectPair"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "DirectPair_userLowId_userHighId_key" ON "DirectPair"("userLowId", "userHighId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_conversationId_createdAt_id_idx" ON "Message"("conversationId", "createdAt", "id");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_replyToId_idx" ON "Message"("replyToId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Message_senderId_createdAt_idx" ON "Message"("senderId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Message_senderId_clientMessageId_key" ON "Message"("senderId", "clientMessageId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "MessageAttachment_messageId_key" ON "MessageAttachment"("messageId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MessageHidden_userId_messageId_idx" ON "MessageHidden"("userId", "messageId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "MessageHidden_messageId_userId_key" ON "MessageHidden"("messageId", "userId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MessageReceipt_userId_readAt_idx" ON "MessageReceipt"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "MessageReceipt_messageId_userId_key" ON "MessageReceipt"("messageId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "unique_roll_per_date" ON "face_attendance_logs"("roll_number", "date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "calendar_notes_user_id_status_idx" ON "calendar_notes"("user_id", "status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "calendar_notes_scheduled_date_idx" ON "calendar_notes"("scheduled_date");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "user_preferences_user_id_key" ON "user_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "transport_vehicles_bus_number_key" ON "transport_vehicles"("bus_number");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "transport_drivers_license_number_key" ON "transport_drivers"("license_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "transport_passes_roll_number_idx" ON "transport_passes"("roll_number");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "transport_telemetry_vehicle_number_key" ON "transport_telemetry"("vehicle_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "transport_boarding_roll_number_idx" ON "transport_boarding"("roll_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "transport_boarding_date_idx" ON "transport_boarding"("date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "transport_fee_records_roll_number_idx" ON "transport_fee_records"("roll_number");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "transport_compliance_bus_number_key" ON "transport_compliance"("bus_number");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "transport_accidents_reference_no_key" ON "transport_accidents"("reference_no");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "transport_parking_bay_number_key" ON "transport_parking"("bay_number");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "transport_staff_attendance_date_idx" ON "transport_staff_attendance"("date");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "transport_requests_roll_number_idx" ON "transport_requests"("roll_number");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "transport_permissions_role_section_key" ON "transport_permissions"("role", "section");

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DocumentRecord" ADD CONSTRAINT "DocumentRecord_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DocumentRecord" ADD CONSTRAINT "DocumentRecord_currentVerifierId_fkey" FOREIGN KEY ("currentVerifierId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "DocumentRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_uploadedByUserId_fkey" FOREIGN KEY ("uploadedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DocumentAuditEntry" ADD CONSTRAINT "DocumentAuditEntry_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "DocumentRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DocumentAuditEntry" ADD CONSTRAINT "DocumentAuditEntry_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ApprovalWorkflow" ADD CONSTRAINT "ApprovalWorkflow_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ApprovalWorkflow" ADD CONSTRAINT "ApprovalWorkflow_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "DocumentRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ApprovalWorkflowEvent" ADD CONSTRAINT "ApprovalWorkflowEvent_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "ApprovalWorkflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ApprovalWorkflowEvent" ADD CONSTRAINT "ApprovalWorkflowEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Student" ADD CONSTRAINT "Student_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Student" ADD CONSTRAINT "Student_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Guardian" ADD CONSTRAINT "Guardian_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Address" ADD CONSTRAINT "Address_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Document" ADD CONSTRAINT "Document_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Faculty" ADD CONSTRAINT "Faculty_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Hod" ADD CONSTRAINT "Hod_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "AssessmentMark" ADD CONSTRAINT "AssessmentMark_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "AttendanceRecord" ADD CONSTRAINT "AttendanceRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "BiometricLog" ADD CONSTRAINT "BiometricLog_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "HostelComplaint" ADD CONSTRAINT "HostelComplaint_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "CanteenOrder" ADD CONSTRAINT "CanteenOrder_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "NotificationRecipient" ADD CONSTRAINT "NotificationRecipient_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "Notification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Campus" ADD CONSTRAINT "Campus_institutionId_fkey" FOREIGN KEY ("institutionId") REFERENCES "Institution"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Applicant" ADD CONSTRAINT "Applicant_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "StudentEnrollment" ADD CONSTRAINT "StudentEnrollment_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ClassNote" ADD CONSTRAINT "ClassNote_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "QuizSubmission" ADD CONSTRAINT "QuizSubmission_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "FacultyQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "QuizSubmission" ADD CONSTRAINT "QuizSubmission_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "CourseOffering" ADD CONSTRAINT "CourseOffering_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "FacultyAssignment" ADD CONSTRAINT "FacultyAssignment_courseOfferingId_fkey" FOREIGN KEY ("courseOfferingId") REFERENCES "CourseOffering"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "FacultyAssignment" ADD CONSTRAINT "FacultyAssignment_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "UserRole" ADD CONSTRAINT "UserRole_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ComplaintResponse" ADD CONSTRAINT "ComplaintResponse_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "StudentComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ComplaintStatusHistory" ADD CONSTRAINT "ComplaintStatusHistory_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "StudentComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ComplaintHodReview" ADD CONSTRAINT "ComplaintHodReview_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "StudentComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "FacultyNotificationRecipient" ADD CONSTRAINT "FacultyNotificationRecipient_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "FacultyNotification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "FacultyAvailability" ADD CONSTRAINT "FacultyAvailability_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "RoomAvailability" ADD CONSTRAINT "RoomAvailability_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "TimetableEntry" ADD CONSTRAINT "TimetableEntry_timetableId_fkey" FOREIGN KEY ("timetableId") REFERENCES "Timetable"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "TimetableEntry" ADD CONSTRAINT "TimetableEntry_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "TimetableConflict" ADD CONSTRAINT "TimetableConflict_timetableId_fkey" FOREIGN KEY ("timetableId") REFERENCES "Timetable"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "InternshipIdCard" ADD CONSTRAINT "InternshipIdCard_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "bonafide_applications" ADD CONSTRAINT "bonafide_applications_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "bonafide_revisions" ADD CONSTRAINT "bonafide_revisions_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "bonafide_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "bonafide_reviews" ADD CONSTRAINT "bonafide_reviews_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "bonafide_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "bonafide_certificates" ADD CONSTRAINT "bonafide_certificates_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "bonafide_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "bonafide_audit_logs" ADD CONSTRAINT "bonafide_audit_logs_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "bonafide_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ConversationMember" ADD CONSTRAINT "ConversationMember_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "ConversationMember" ADD CONSTRAINT "ConversationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DirectPair" ADD CONSTRAINT "DirectPair_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DirectPair" ADD CONSTRAINT "DirectPair_userHighId_fkey" FOREIGN KEY ("userHighId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "DirectPair" ADD CONSTRAINT "DirectPair_userLowId_fkey" FOREIGN KEY ("userLowId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Message" ADD CONSTRAINT "Message_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "MessageHidden" ADD CONSTRAINT "MessageHidden_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "MessageHidden" ADD CONSTRAINT "MessageHidden_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "MessageReceipt" ADD CONSTRAINT "MessageReceipt_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- AddForeignKey
DO $$ BEGIN
  ALTER TABLE "MessageReceipt" ADD CONSTRAINT "MessageReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

