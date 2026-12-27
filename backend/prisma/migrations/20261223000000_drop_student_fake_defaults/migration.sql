-- ============================================================================
-- APNA CAMPUS — Versioned Migration (Phase 1.2B reconciliation)
-- Removes fabricated legacy column DEFAULTs from public."Student".
-- Non-destructive: does NOT modify, delete, or overwrite existing row values.
-- ============================================================================

ALTER TABLE "Student"
  ALTER COLUMN "gender" DROP DEFAULT,
  ALTER COLUMN "dob" DROP DEFAULT,
  ALTER COLUMN "bloodGroup" DROP DEFAULT,
  ALTER COLUMN "category" DROP DEFAULT,
  ALTER COLUMN "religion" DROP DEFAULT,
  ALTER COLUMN "semester" SET DEFAULT 'Semester 1',
  ALTER COLUMN "section" SET DEFAULT 'Pending Section Allocation',
  ALTER COLUMN "cgpa" SET DEFAULT 0.0,
  ALTER COLUMN "attendance" SET DEFAULT 0,
  ALTER COLUMN "walletBalance" SET DEFAULT 0.0,
  ALTER COLUMN "hostelName" DROP DEFAULT,
  ALTER COLUMN "roomNumber" DROP DEFAULT,
  ALTER COLUMN "bedNumber" DROP DEFAULT,
  ALTER COLUMN "floor" DROP DEFAULT,
  ALTER COLUMN "wardenName" DROP DEFAULT,
  ALTER COLUMN "wardenContact" DROP DEFAULT;

