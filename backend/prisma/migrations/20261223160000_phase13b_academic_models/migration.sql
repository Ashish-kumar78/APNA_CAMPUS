-- ============================================================================
-- PHASE 1.3B — Strictly Additive Academic Structure & Curriculum Versioning
-- Creates Branch, Curriculum, CurriculumVersion, CurriculumSubject, AdmissionBatch.
-- Does NOT modify, alter, or delete any existing tables or rows.
-- ============================================================================

CREATE TABLE "Branch" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "departmentCode" TEXT NOT NULL,
    "programmeId" TEXT,
    "intakeCapacity" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Branch_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Curriculum" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "programmeId" TEXT,
    "branchId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Curriculum_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CurriculumVersion" (
    "id" TEXT NOT NULL,
    "curriculumId" TEXT NOT NULL,
    "versionLabel" TEXT NOT NULL,
    "regulationYear" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CurriculumVersion_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CurriculumSubject" (
    "id" TEXT NOT NULL,
    "curriculumVersionId" TEXT NOT NULL,
    "semesterNumber" INTEGER NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Core',
    "credits" INTEGER NOT NULL DEFAULT 4,
    "electiveGroup" TEXT,
    "isMandatory" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CurriculumSubject_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AdmissionBatch" (
    "id" TEXT NOT NULL,
    "batchCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "admissionYear" INTEGER NOT NULL,
    "expectedGraduationYear" INTEGER NOT NULL,
    "programmeId" TEXT,
    "branchId" TEXT,
    "curriculumVersionId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AdmissionBatch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Branch_code_key" ON "Branch"("code");
CREATE INDEX "Branch_departmentCode_idx" ON "Branch"("departmentCode");
CREATE INDEX "Branch_programmeId_idx" ON "Branch"("programmeId");

CREATE UNIQUE INDEX "Curriculum_code_key" ON "Curriculum"("code");
CREATE INDEX "Curriculum_programmeId_idx" ON "Curriculum"("programmeId");
CREATE INDEX "Curriculum_branchId_idx" ON "Curriculum"("branchId");

CREATE UNIQUE INDEX "CurriculumVersion_curriculumId_versionLabel_key" ON "CurriculumVersion"("curriculumId", "versionLabel");
CREATE INDEX "CurriculumVersion_status_idx" ON "CurriculumVersion"("status");

CREATE UNIQUE INDEX "CurriculumSubject_curriculumVersionId_semesterNumber_subjectCode_key" ON "CurriculumSubject"("curriculumVersionId", "semesterNumber", "subjectCode");
CREATE INDEX "CurriculumSubject_curriculumVersionId_semesterNumber_idx" ON "CurriculumSubject"("curriculumVersionId", "semesterNumber");

CREATE UNIQUE INDEX "AdmissionBatch_batchCode_key" ON "AdmissionBatch"("batchCode");
CREATE INDEX "AdmissionBatch_programmeId_idx" ON "AdmissionBatch"("programmeId");
CREATE INDEX "AdmissionBatch_branchId_idx" ON "AdmissionBatch"("branchId");
CREATE INDEX "AdmissionBatch_status_idx" ON "AdmissionBatch"("status");

ALTER TABLE "Branch" ADD CONSTRAINT "Branch_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Curriculum" ADD CONSTRAINT "Curriculum_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Curriculum" ADD CONSTRAINT "Curriculum_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CurriculumVersion" ADD CONSTRAINT "CurriculumVersion_curriculumId_fkey" FOREIGN KEY ("curriculumId") REFERENCES "Curriculum"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CurriculumSubject" ADD CONSTRAINT "CurriculumSubject_curriculumVersionId_fkey" FOREIGN KEY ("curriculumVersionId") REFERENCES "CurriculumVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AdmissionBatch" ADD CONSTRAINT "AdmissionBatch_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AdmissionBatch" ADD CONSTRAINT "AdmissionBatch_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AdmissionBatch" ADD CONSTRAINT "AdmissionBatch_curriculumVersionId_fkey" FOREIGN KEY ("curriculumVersionId") REFERENCES "CurriculumVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

