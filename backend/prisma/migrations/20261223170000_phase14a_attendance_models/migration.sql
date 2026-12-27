-- ============================================================================
-- PHASE 1.4A — Strictly Additive Centralized Manual Attendance Models
-- Preserves legacy AttendanceRecord untouched.
-- ============================================================================

CREATE TABLE "AttendancePolicy" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "targetRatio" DOUBLE PRECISION NOT NULL DEFAULT 0.75,
    "lateCredit" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "excusedCredit" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "onDutyCredit" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "theoryWeight" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "labWeight" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "backdateDaysAllowed" INTEGER NOT NULL DEFAULT 7,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AttendancePolicy_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AttendanceSession" (
    "id" TEXT NOT NULL,
    "courseOfferingId" TEXT NOT NULL,
    "facultyId" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "semester" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "attendanceDate" TEXT NOT NULL,
    "periodNumber" INTEGER NOT NULL,
    "startTime" TEXT,
    "endTime" TEXT,
    "sessionType" TEXT NOT NULL DEFAULT 'Theory',
    "method" TEXT NOT NULL DEFAULT 'MANUAL',
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdBy" TEXT NOT NULL,
    "submittedBy" TEXT,
    "submittedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AttendanceSession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StudentAttendance" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "markingMethod" TEXT NOT NULL DEFAULT 'MANUAL',
    "markedBy" TEXT NOT NULL,
    "remarks" TEXT,
    "markedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "StudentAttendance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AttendanceCorrectionRequest" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "originalStatus" TEXT NOT NULL,
    "requestedStatus" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "requestedBy" TEXT NOT NULL,
    "reviewedBy" TEXT,
    "decisionNotes" TEXT,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AttendanceCorrectionRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AttendancePolicy_name_key" ON "AttendancePolicy"("name");
CREATE UNIQUE INDEX "AttendanceSession_courseOfferingId_section_attendanceDate_periodNumber_key" ON "AttendanceSession"("courseOfferingId", "section", "attendanceDate", "periodNumber");
CREATE INDEX "AttendanceSession_facultyId_attendanceDate_idx" ON "AttendanceSession"("facultyId", "attendanceDate");
CREATE INDEX "AttendanceSession_department_semester_section_idx" ON "AttendanceSession"("department", "semester", "section");
CREATE INDEX "AttendanceSession_status_idx" ON "AttendanceSession"("status");

CREATE UNIQUE INDEX "StudentAttendance_sessionId_studentId_key" ON "StudentAttendance"("sessionId", "studentId");
CREATE INDEX "StudentAttendance_studentId_idx" ON "StudentAttendance"("studentId");
CREATE INDEX "StudentAttendance_status_idx" ON "StudentAttendance"("status");

CREATE INDEX "AttendanceCorrectionRequest_studentId_idx" ON "AttendanceCorrectionRequest"("studentId");
CREATE INDEX "AttendanceCorrectionRequest_sessionId_idx" ON "AttendanceCorrectionRequest"("sessionId");
CREATE INDEX "AttendanceCorrectionRequest_status_idx" ON "AttendanceCorrectionRequest"("status");

ALTER TABLE "StudentAttendance" ADD CONSTRAINT "StudentAttendance_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AttendanceSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AttendanceCorrectionRequest" ADD CONSTRAINT "AttendanceCorrectionRequest_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "AttendanceSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

