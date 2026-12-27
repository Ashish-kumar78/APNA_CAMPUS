-- REVIEW REFERENCE ONLY: Exact delta from 12-valid-legacy-migrations DB to backend/prisma/schema.prisma
-- NEVER apply blindly to live Neon without first running migrate diff against Neon staging branch!

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "ConversationType" AS ENUM ('DIRECT', 'GROUP');

-- CreateEnum
CREATE TYPE "MemberRole" AS ENUM ('MEMBER', 'ADMIN', 'OWNER');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('UPLOADED', 'PENDING_VERIFICATION', 'UNDER_REVIEW', 'CORRECTION_REQUESTED', 'VERIFIED', 'REJECTED', 'SUPERSEDED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "WorkflowStatus" AS ENUM ('PENDING', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED', 'ESCALATED');

-- CreateEnum
CREATE TYPE "ComplaintCategory" AS ENUM ('TEACHING_RELATED', 'FACULTY_BEHAVIOR', 'COURSE_MATERIAL', 'MARKS_AND_ASSESSMENTS', 'CLASSROOM_ENVIRONMENT', 'OTHER_ACADEMIC');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('NEW', 'UNDER_REVIEW', 'RESPONSE_SUBMITTED', 'AWAITING_HOD_REVIEW', 'RESOLVED', 'ESCALATED');

-- CreateEnum
CREATE TYPE "FacultyNotificationCategory" AS ENUM ('EXAMINATION', 'EXAM_TIMETABLE', 'ASSIGNMENT_DEADLINE', 'INTERNAL_ASSESSMENT', 'PRACTICAL_EXAM', 'CLASS_CANCELLATION', 'SCHEDULE_CHANGE', 'EXTRA_CLASS', 'PROJECT_SUBMISSION', 'ACADEMIC_REMINDER', 'GENERAL_ANNOUNCEMENT');

-- CreateEnum
CREATE TYPE "NotificationPriority" AS ENUM ('NORMAL', 'IMPORTANT', 'URGENT');

-- CreateEnum
CREATE TYPE "NotificationPublishStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "RoomType" AS ENUM ('CLASSROOM', 'SMART_CLASSROOM', 'COMPUTER_LAB', 'HARDWARE_LAB', 'ELECTRONICS_LAB', 'SEMINAR_HALL', 'AUDITORIUM', 'WORKSHOP');

-- CreateEnum
CREATE TYPE "TimetableStatus" AS ENUM ('DRAFT', 'VALIDATED', 'PENDING_APPROVAL', 'APPROVED', 'PUBLISHED', 'ARCHIVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'SCHOLARSHIP';
ALTER TYPE "Role" ADD VALUE 'SECURITY';
ALTER TYPE "Role" ADD VALUE 'MESS_MANAGER';

-- AlterTable
ALTER TABLE "AdministrativeApproval" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "HostelVisitor" ADD COLUMN     "actual_entry" TIMESTAMP(3),
ADD COLUMN     "actual_exit" TIMESTAMP(3),
ADD COLUMN     "badgeNumber" TEXT,
ADD COLUMN     "checkInTime" TIMESTAMP(3),
ADD COLUMN     "checkOutTime" TIMESTAMP(3),
ADD COLUMN     "expected_arrival" TEXT,
ADD COLUMN     "gateNumber" TEXT DEFAULT 'Gate 1',
ADD COLUMN     "hostApprovalStatus" TEXT DEFAULT 'APPROVED',
ADD COLUMN     "hostApprovedAt" TIMESTAMP(3),
ADD COLUMN     "hostRemarks" TEXT,
ADD COLUMN     "hostType" TEXT DEFAULT 'STUDENT',
ADD COLUMN     "hostUserId" TEXT,
ADD COLUMN     "hostelName" TEXT,
ADD COLUMN     "idProofNumber" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "preApprovedByStudentId" TEXT,
ADD COLUMN     "qrToken" TEXT,
ADD COLUMN     "registeredByGuardId" TEXT,
ADD COLUMN     "status" TEXT DEFAULT 'Approved',
ADD COLUMN     "student_id" TEXT,
ADD COLUMN     "verificationCode" TEXT,
ADD COLUMN     "verification_code_hash" TEXT,
ADD COLUMN     "visitType" TEXT DEFAULT 'PRE_REGISTERED',
ADD COLUMN     "visit_date" TEXT;

-- AlterTable
ALTER TABLE "IntegrationConfig" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "InternshipIdCard" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "LabEquipment" ADD COLUMN     "availableQuantity" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'Instruments',
ADD COLUMN     "issuedQuantity" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "labCode" TEXT,
ADD COLUMN     "purchaseInfo" TEXT,
ADD COLUMN     "quantity" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'Available',
ADD COLUMN     "unitPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
ALTER COLUMN "condition" SET DEFAULT 'Available',
ALTER COLUMN "lastServiced" SET DEFAULT 'Never',
ALTER COLUMN "inCharge" SET DEFAULT 'Lab In-Charge';

-- AlterTable
ALTER TABLE "SecurityIncident" ADD COLUMN     "hostel_name" TEXT,
ADD COLUMN     "location" TEXT DEFAULT 'Main Campus Gate 1',
ADD COLUMN     "reported_by_guard_id" TEXT,
ADD COLUMN     "reported_by_guard_name" TEXT,
ADD COLUMN     "student_roll" TEXT,
ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "TransportRoute" ADD COLUMN     "disruptionNote" TEXT,
ADD COLUMN     "eveningArrival" TEXT DEFAULT '05:30 PM',
ADD COLUMN     "farePerSemester" DOUBLE PRECISION NOT NULL DEFAULT 15000;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "campusIdentity" TEXT,
ADD COLUMN     "displayName" TEXT,
ADD COLUMN     "profileImageUrl" TEXT,
ADD COLUMN     "status" "AccountStatus" DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "UserSession" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateTable
CREATE TABLE "DocumentRecord" (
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
CREATE TABLE "DocumentVersion" (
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
CREATE TABLE "DocumentAuditEntry" (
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
CREATE TABLE "ApprovalWorkflow" (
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
CREATE TABLE "ApprovalWorkflowEvent" (
    "id" TEXT NOT NULL,
    "workflowId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalWorkflowEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campus_gate_movements" (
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
CREATE TABLE "dynamic_qr_tokens" (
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
CREATE TABLE "gate_checkpoints" (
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
CREATE TABLE "student_movement_requests" (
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
CREATE TABLE "overdue_return_records" (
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
CREATE TABLE "shift_handover_logs" (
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
CREATE TABLE "security_shift_notes" (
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
CREATE TABLE "Laboratory" (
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
CREATE TABLE "LabRequisition" (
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
CREATE TABLE "LabComplaintWorkOrder" (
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
CREATE TABLE "LabPracticalSession" (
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
CREATE TABLE "StudentComplaint" (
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
CREATE TABLE "ComplaintResponse" (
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
CREATE TABLE "ComplaintStatusHistory" (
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
CREATE TABLE "ComplaintHodReview" (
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
CREATE TABLE "FacultyNotification" (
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
CREATE TABLE "FacultyNotificationRecipient" (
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
CREATE TABLE "Room" (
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
CREATE TABLE "AcademicScheduleConfig" (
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
CREATE TABLE "FacultyAvailability" (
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
CREATE TABLE "RoomAvailability" (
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
CREATE TABLE "Timetable" (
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
CREATE TABLE "TimetableEntry" (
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
CREATE TABLE "TimetableGenerationJob" (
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
CREATE TABLE "TimetableConflict" (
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
CREATE TABLE "ChatSession" (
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
CREATE TABLE "Conversation" (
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
CREATE TABLE "ConversationMember" (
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
CREATE TABLE "DirectPair" (
    "id" TEXT NOT NULL,
    "userLowId" TEXT NOT NULL,
    "userHighId" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,

    CONSTRAINT "DirectPair_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Message" (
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
CREATE TABLE "MessageAttachment" (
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
CREATE TABLE "MessageHidden" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MessageHidden_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MessageReceipt" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),

    CONSTRAINT "MessageReceipt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "face_attendance_logs" (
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
CREATE TABLE "calendar_notes" (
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
CREATE TABLE "user_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'light',
    "language" TEXT NOT NULL DEFAULT 'en',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_vehicles" (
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
CREATE TABLE "transport_drivers" (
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
CREATE TABLE "transport_passes" (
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
CREATE TABLE "transport_trips" (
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
CREATE TABLE "transport_telemetry" (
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
CREATE TABLE "transport_boarding" (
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
CREATE TABLE "transport_maintenance" (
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
CREATE TABLE "transport_fuel_logs" (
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
CREATE TABLE "transport_fee_records" (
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
CREATE TABLE "transport_compliance" (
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
CREATE TABLE "transport_complaints" (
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
CREATE TABLE "transport_accidents" (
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
CREATE TABLE "transport_parking" (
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
CREATE TABLE "transport_staff_attendance" (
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
CREATE TABLE "transport_notifications" (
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
CREATE TABLE "transport_requests" (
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
CREATE TABLE "transport_safety_inspections" (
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
CREATE TABLE "transport_schedules" (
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
CREATE TABLE "transport_inventory" (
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
CREATE TABLE "transport_policies" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_permissions" (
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
CREATE UNIQUE INDEX "DocumentRecord_documentId_key" ON "DocumentRecord"("documentId");

-- CreateIndex
CREATE INDEX "DocumentRecord_ownerUserId_idx" ON "DocumentRecord"("ownerUserId");

-- CreateIndex
CREATE INDEX "DocumentRecord_status_idx" ON "DocumentRecord"("status");

-- CreateIndex
CREATE INDEX "DocumentRecord_category_idx" ON "DocumentRecord"("category");

-- CreateIndex
CREATE INDEX "DocumentVersion_documentId_idx" ON "DocumentVersion"("documentId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVersion_documentId_version_key" ON "DocumentVersion"("documentId", "version");

-- CreateIndex
CREATE INDEX "DocumentAuditEntry_documentId_idx" ON "DocumentAuditEntry"("documentId");

-- CreateIndex
CREATE INDEX "ApprovalWorkflow_ownerUserId_idx" ON "ApprovalWorkflow"("ownerUserId");

-- CreateIndex
CREATE INDEX "ApprovalWorkflow_status_idx" ON "ApprovalWorkflow"("status");

-- CreateIndex
CREATE INDEX "ApprovalWorkflowEvent_workflowId_idx" ON "ApprovalWorkflowEvent"("workflowId");

-- CreateIndex
CREATE UNIQUE INDEX "campus_gate_movements_movementCode_key" ON "campus_gate_movements"("movementCode");

-- CreateIndex
CREATE UNIQUE INDEX "campus_gate_movements_offlineSyncId_key" ON "campus_gate_movements"("offlineSyncId");

-- CreateIndex
CREATE INDEX "campus_gate_movements_rollNumber_idx" ON "campus_gate_movements"("rollNumber");

-- CreateIndex
CREATE INDEX "campus_gate_movements_passId_idx" ON "campus_gate_movements"("passId");

-- CreateIndex
CREATE INDEX "campus_gate_movements_direction_idx" ON "campus_gate_movements"("direction");

-- CreateIndex
CREATE INDEX "campus_gate_movements_movementTime_idx" ON "campus_gate_movements"("movementTime");

-- CreateIndex
CREATE INDEX "campus_gate_movements_status_idx" ON "campus_gate_movements"("status");

-- CreateIndex
CREATE INDEX "campus_gate_movements_checkpointType_idx" ON "campus_gate_movements"("checkpointType");

-- CreateIndex
CREATE UNIQUE INDEX "dynamic_qr_tokens_tokenHash_key" ON "dynamic_qr_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "dynamic_qr_tokens_tokenHash_idx" ON "dynamic_qr_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "dynamic_qr_tokens_userId_idx" ON "dynamic_qr_tokens"("userId");

-- CreateIndex
CREATE INDEX "dynamic_qr_tokens_expiresAt_idx" ON "dynamic_qr_tokens"("expiresAt");

-- CreateIndex
CREATE INDEX "dynamic_qr_tokens_isUsed_idx" ON "dynamic_qr_tokens"("isUsed");

-- CreateIndex
CREATE UNIQUE INDEX "gate_checkpoints_gateCode_key" ON "gate_checkpoints"("gateCode");

-- CreateIndex
CREATE UNIQUE INDEX "student_movement_requests_requestCode_key" ON "student_movement_requests"("requestCode");

-- CreateIndex
CREATE INDEX "student_movement_requests_studentRoll_idx" ON "student_movement_requests"("studentRoll");

-- CreateIndex
CREATE INDEX "student_movement_requests_status_idx" ON "student_movement_requests"("status");

-- CreateIndex
CREATE INDEX "student_movement_requests_movementType_idx" ON "student_movement_requests"("movementType");

-- CreateIndex
CREATE INDEX "overdue_return_records_studentRoll_idx" ON "overdue_return_records"("studentRoll");

-- CreateIndex
CREATE INDEX "overdue_return_records_status_idx" ON "overdue_return_records"("status");

-- CreateIndex
CREATE UNIQUE INDEX "shift_handover_logs_shiftCode_key" ON "shift_handover_logs"("shiftCode");

-- CreateIndex
CREATE INDEX "security_shift_notes_security_user_id_idx" ON "security_shift_notes"("security_user_id");

-- CreateIndex
CREATE INDEX "security_shift_notes_shift_date_idx" ON "security_shift_notes"("shift_date");

-- CreateIndex
CREATE UNIQUE INDEX "Laboratory_code_key" ON "Laboratory"("code");

-- CreateIndex
CREATE UNIQUE INDEX "LabRequisition_requisitionNumber_key" ON "LabRequisition"("requisitionNumber");

-- CreateIndex
CREATE UNIQUE INDEX "LabComplaintWorkOrder_complaintNumber_key" ON "LabComplaintWorkOrder"("complaintNumber");

-- CreateIndex
CREATE UNIQUE INDEX "LabComplaintWorkOrder_workOrderNumber_key" ON "LabComplaintWorkOrder"("workOrderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "LabPracticalSession_sessionCode_key" ON "LabPracticalSession"("sessionCode");

-- CreateIndex
CREATE UNIQUE INDEX "StudentComplaint_trackingId_key" ON "StudentComplaint"("trackingId");

-- CreateIndex
CREATE INDEX "StudentComplaint_trackingId_idx" ON "StudentComplaint"("trackingId");

-- CreateIndex
CREATE INDEX "StudentComplaint_facultyName_idx" ON "StudentComplaint"("facultyName");

-- CreateIndex
CREATE INDEX "StudentComplaint_deptCode_idx" ON "StudentComplaint"("deptCode");

-- CreateIndex
CREATE INDEX "StudentComplaint_status_idx" ON "StudentComplaint"("status");

-- CreateIndex
CREATE INDEX "StudentComplaint_category_idx" ON "StudentComplaint"("category");

-- CreateIndex
CREATE INDEX "ComplaintResponse_complaintId_idx" ON "ComplaintResponse"("complaintId");

-- CreateIndex
CREATE INDEX "ComplaintStatusHistory_complaintId_idx" ON "ComplaintStatusHistory"("complaintId");

-- CreateIndex
CREATE INDEX "ComplaintHodReview_complaintId_idx" ON "ComplaintHodReview"("complaintId");

-- CreateIndex
CREATE INDEX "FacultyNotification_facultyName_idx" ON "FacultyNotification"("facultyName");

-- CreateIndex
CREATE INDEX "FacultyNotification_semester_idx" ON "FacultyNotification"("semester");

-- CreateIndex
CREATE INDEX "FacultyNotification_section_idx" ON "FacultyNotification"("section");

-- CreateIndex
CREATE INDEX "FacultyNotification_subjectCode_idx" ON "FacultyNotification"("subjectCode");

-- CreateIndex
CREATE INDEX "FacultyNotification_status_idx" ON "FacultyNotification"("status");

-- CreateIndex
CREATE INDEX "FacultyNotificationRecipient_studentRollNumber_idx" ON "FacultyNotificationRecipient"("studentRollNumber");

-- CreateIndex
CREATE INDEX "FacultyNotificationRecipient_isRead_idx" ON "FacultyNotificationRecipient"("isRead");

-- CreateIndex
CREATE UNIQUE INDEX "FacultyNotificationRecipient_notificationId_studentRollNumb_key" ON "FacultyNotificationRecipient"("notificationId", "studentRollNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Room_roomNumber_key" ON "Room"("roomNumber");

-- CreateIndex
CREATE INDEX "Room_roomNumber_idx" ON "Room"("roomNumber");

-- CreateIndex
CREATE INDEX "Room_roomType_idx" ON "Room"("roomType");

-- CreateIndex
CREATE INDEX "Room_department_idx" ON "Room"("department");

-- CreateIndex
CREATE UNIQUE INDEX "AcademicScheduleConfig_academicYear_department_key" ON "AcademicScheduleConfig"("academicYear", "department");

-- CreateIndex
CREATE INDEX "FacultyAvailability_facultyId_idx" ON "FacultyAvailability"("facultyId");

-- CreateIndex
CREATE UNIQUE INDEX "FacultyAvailability_facultyId_dayOfWeek_periodIndex_key" ON "FacultyAvailability"("facultyId", "dayOfWeek", "periodIndex");

-- CreateIndex
CREATE INDEX "RoomAvailability_roomId_idx" ON "RoomAvailability"("roomId");

-- CreateIndex
CREATE UNIQUE INDEX "RoomAvailability_roomId_dayOfWeek_periodIndex_key" ON "RoomAvailability"("roomId", "dayOfWeek", "periodIndex");

-- CreateIndex
CREATE INDEX "Timetable_academicYear_department_semester_section_idx" ON "Timetable"("academicYear", "department", "semester", "section");

-- CreateIndex
CREATE INDEX "Timetable_status_idx" ON "Timetable"("status");

-- CreateIndex
CREATE INDEX "TimetableEntry_timetableId_idx" ON "TimetableEntry"("timetableId");

-- CreateIndex
CREATE INDEX "TimetableEntry_dayOfWeek_periodIndex_idx" ON "TimetableEntry"("dayOfWeek", "periodIndex");

-- CreateIndex
CREATE INDEX "TimetableEntry_facultyId_idx" ON "TimetableEntry"("facultyId");

-- CreateIndex
CREATE INDEX "TimetableEntry_roomId_idx" ON "TimetableEntry"("roomId");

-- CreateIndex
CREATE INDEX "TimetableGenerationJob_status_idx" ON "TimetableGenerationJob"("status");

-- CreateIndex
CREATE INDEX "TimetableGenerationJob_department_academicYear_idx" ON "TimetableGenerationJob"("department", "academicYear");

-- CreateIndex
CREATE INDEX "TimetableConflict_timetableId_idx" ON "TimetableConflict"("timetableId");

-- CreateIndex
CREATE UNIQUE INDEX "ChatSession_secretHash_key" ON "ChatSession"("secretHash");

-- CreateIndex
CREATE INDEX "ChatSession_expiresAt_revokedAt_idx" ON "ChatSession"("expiresAt", "revokedAt");

-- CreateIndex
CREATE INDEX "ChatSession_userId_expiresAt_idx" ON "ChatSession"("userId", "expiresAt");

-- CreateIndex
CREATE INDEX "Conversation_updatedAt_idx" ON "Conversation"("updatedAt");

-- CreateIndex
CREATE INDEX "ConversationMember_userId_leftAt_idx" ON "ConversationMember"("userId", "leftAt");

-- CreateIndex
CREATE UNIQUE INDEX "ConversationMember_conversationId_userId_key" ON "ConversationMember"("conversationId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "DirectPair_conversationId_key" ON "DirectPair"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "DirectPair_userLowId_userHighId_key" ON "DirectPair"("userLowId", "userHighId");

-- CreateIndex
CREATE INDEX "Message_conversationId_createdAt_id_idx" ON "Message"("conversationId", "createdAt", "id");

-- CreateIndex
CREATE INDEX "Message_replyToId_idx" ON "Message"("replyToId");

-- CreateIndex
CREATE INDEX "Message_senderId_createdAt_idx" ON "Message"("senderId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Message_senderId_clientMessageId_key" ON "Message"("senderId", "clientMessageId");

-- CreateIndex
CREATE UNIQUE INDEX "MessageAttachment_messageId_key" ON "MessageAttachment"("messageId");

-- CreateIndex
CREATE INDEX "MessageHidden_userId_messageId_idx" ON "MessageHidden"("userId", "messageId");

-- CreateIndex
CREATE UNIQUE INDEX "MessageHidden_messageId_userId_key" ON "MessageHidden"("messageId", "userId");

-- CreateIndex
CREATE INDEX "MessageReceipt_userId_readAt_idx" ON "MessageReceipt"("userId", "readAt");

-- CreateIndex
CREATE UNIQUE INDEX "MessageReceipt_messageId_userId_key" ON "MessageReceipt"("messageId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "unique_roll_per_date" ON "face_attendance_logs"("roll_number", "date");

-- CreateIndex
CREATE INDEX "calendar_notes_user_id_status_idx" ON "calendar_notes"("user_id", "status");

-- CreateIndex
CREATE INDEX "calendar_notes_scheduled_date_idx" ON "calendar_notes"("scheduled_date");

-- CreateIndex
CREATE UNIQUE INDEX "user_preferences_user_id_key" ON "user_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "transport_vehicles_bus_number_key" ON "transport_vehicles"("bus_number");

-- CreateIndex
CREATE UNIQUE INDEX "transport_drivers_license_number_key" ON "transport_drivers"("license_number");

-- CreateIndex
CREATE INDEX "transport_passes_roll_number_idx" ON "transport_passes"("roll_number");

-- CreateIndex
CREATE UNIQUE INDEX "transport_telemetry_vehicle_number_key" ON "transport_telemetry"("vehicle_number");

-- CreateIndex
CREATE INDEX "transport_boarding_roll_number_idx" ON "transport_boarding"("roll_number");

-- CreateIndex
CREATE INDEX "transport_boarding_date_idx" ON "transport_boarding"("date");

-- CreateIndex
CREATE INDEX "transport_fee_records_roll_number_idx" ON "transport_fee_records"("roll_number");

-- CreateIndex
CREATE UNIQUE INDEX "transport_compliance_bus_number_key" ON "transport_compliance"("bus_number");

-- CreateIndex
CREATE UNIQUE INDEX "transport_accidents_reference_no_key" ON "transport_accidents"("reference_no");

-- CreateIndex
CREATE UNIQUE INDEX "transport_parking_bay_number_key" ON "transport_parking"("bay_number");

-- CreateIndex
CREATE INDEX "transport_staff_attendance_date_idx" ON "transport_staff_attendance"("date");

-- CreateIndex
CREATE INDEX "transport_requests_roll_number_idx" ON "transport_requests"("roll_number");

-- CreateIndex
CREATE UNIQUE INDEX "transport_permissions_role_section_key" ON "transport_permissions"("role", "section");

-- CreateIndex
CREATE INDEX "HostelVisitor_rollNumber_idx" ON "HostelVisitor"("rollNumber");

-- CreateIndex
CREATE INDEX "HostelVisitor_verificationCode_idx" ON "HostelVisitor"("verificationCode");

-- CreateIndex
CREATE INDEX "HostelVisitor_status_idx" ON "HostelVisitor"("status");

-- CreateIndex
CREATE UNIQUE INDEX "User_campusIdentity_key" ON "User"("campusIdentity");

-- AddForeignKey
ALTER TABLE "DocumentRecord" ADD CONSTRAINT "DocumentRecord_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentRecord" ADD CONSTRAINT "DocumentRecord_currentVerifierId_fkey" FOREIGN KEY ("currentVerifierId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "DocumentRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_uploadedByUserId_fkey" FOREIGN KEY ("uploadedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentAuditEntry" ADD CONSTRAINT "DocumentAuditEntry_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "DocumentRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentAuditEntry" ADD CONSTRAINT "DocumentAuditEntry_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalWorkflow" ADD CONSTRAINT "ApprovalWorkflow_ownerUserId_fkey" FOREIGN KEY ("ownerUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalWorkflow" ADD CONSTRAINT "ApprovalWorkflow_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "DocumentRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalWorkflowEvent" ADD CONSTRAINT "ApprovalWorkflowEvent_workflowId_fkey" FOREIGN KEY ("workflowId") REFERENCES "ApprovalWorkflow"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalWorkflowEvent" ADD CONSTRAINT "ApprovalWorkflowEvent_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintResponse" ADD CONSTRAINT "ComplaintResponse_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "StudentComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintStatusHistory" ADD CONSTRAINT "ComplaintStatusHistory_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "StudentComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintHodReview" ADD CONSTRAINT "ComplaintHodReview_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "StudentComplaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyNotificationRecipient" ADD CONSTRAINT "FacultyNotificationRecipient_notificationId_fkey" FOREIGN KEY ("notificationId") REFERENCES "FacultyNotification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyAvailability" ADD CONSTRAINT "FacultyAvailability_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "Faculty"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoomAvailability" ADD CONSTRAINT "RoomAvailability_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimetableEntry" ADD CONSTRAINT "TimetableEntry_timetableId_fkey" FOREIGN KEY ("timetableId") REFERENCES "Timetable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimetableEntry" ADD CONSTRAINT "TimetableEntry_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "Room"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimetableConflict" ADD CONSTRAINT "TimetableConflict_timetableId_fkey" FOREIGN KEY ("timetableId") REFERENCES "Timetable"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChatSession" ADD CONSTRAINT "ChatSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Conversation" ADD CONSTRAINT "Conversation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConversationMember" ADD CONSTRAINT "ConversationMember_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConversationMember" ADD CONSTRAINT "ConversationMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectPair" ADD CONSTRAINT "DirectPair_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectPair" ADD CONSTRAINT "DirectPair_userHighId_fkey" FOREIGN KEY ("userHighId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DirectPair" ADD CONSTRAINT "DirectPair_userLowId_fkey" FOREIGN KEY ("userLowId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "Conversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "Message"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageAttachment" ADD CONSTRAINT "MessageAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageHidden" ADD CONSTRAINT "MessageHidden_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageHidden" ADD CONSTRAINT "MessageHidden_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReceipt" ADD CONSTRAINT "MessageReceipt_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MessageReceipt" ADD CONSTRAINT "MessageReceipt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;