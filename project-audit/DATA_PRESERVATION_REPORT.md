# APNA CAMPUS — Data Preservation & Reconciliation Report (Phase 0.4A.1)

**Date:** 22 December 2026  
**Database Engine:** Isolated disposable **PostgreSQL 18.3** (`127.0.0.1:5439`)  
**Live Neon DB:** **UNTOUCHED.**

---

## 1. Synthetic Records Seeded in Historical 72-Table Schema

All 15 domain entities were seeded using real Prisma models (`User` × 5 roles, `Department`, `Programme`, `Semester`, `Subject`, `Hod`, `Faculty`, `Student`, `StudentEnrollment`, `AttendanceRecord`, `AssessmentMark`, `FeeTransaction`, `Hostel`, `HostelComplaint`) with synthetic bcrypt password hash (`$2a$10$SyntheticTestHashOnlyNotRealPasswordHashValue1234567890`).

Pre-upgrade metadata: **72 tables, 6 enums, 31 FKs, 189 indexes**.  
Snapshot string (counts + student password hash):  
`5,1,1,1,1,1,1,1,1,1,1,1,1,1,$2a$10$SyntheticTestHashOnlyNotRealPasswordHashValue1234567890`

---

## 2. Finding on `proposed_idempotent_reconciliation.sql` — **DO NOT USE ON LIVE NEON**

Running [proposed_idempotent_reconciliation.sql](file:///d:/campus/backend/prisma/migrations_review/proposed_idempotent_reconciliation.sql) against the historical 72-table database **FAILED (`exit 3`) on both Run #1 and Run #2**:

```text
psql:d:/campus/backend/prisma/migrations_review/proposed_idempotent_reconciliation.sql:2725:
ERROR:  column "campusIdentity" does not exist
```

**Why it failed:**
1. Wrapping `CREATE TABLE` in `IF NOT EXISTS` silently skips tables that already exist in historical state (`User`, `Student`, etc.), so **new columns** (`User.campusIdentity`, etc.) are never added.
2. Wrapping `CREATE TYPE` in `EXCEPTION WHEN duplicate_object` skips existing enums, so **`Role` remained missing `SCHOLARSHIP`, `SECURITY`, and `MESS_MANAGER`**.
3. Running the isolated generated Prisma Client `v5.22.0` against that DB immediately crashed with:
   `PrismaClientKnownRequestError [P2022]: The column User.campusIdentity does not exist in the current database.`

**Verdict:** `proposed_idempotent_reconciliation.sql` is **NOT safe or complete** for upgrading an existing database. Never apply it directly to live Neon!

---

## 3. Verified Replacement Strategy — `prisma migrate diff` Delta Upgrade

Generated the exact live delta from the historical 72-table DB to `backend/prisma/schema.prisma` using `prisma migrate diff --from-url ... --to-schema-datamodel ... --script`, saved for review at:
[historical_to_schema_delta_reference.sql](file:///d:/campus/backend/prisma/migrations_review/historical_to_schema_delta_reference.sql)

*(Note: Review reference only — Phase 0.4B MUST generate a fresh delta directly from a **Neon staging branch** copy of live Neon!)*

**Verified Results on Isolated PostgreSQL 18.3:**

| Verification Check | Result |
|---|---|
| Delta SQL execution | **PASSED (`exit 0`)** |
| Post-upgrade metadata | **134 tables, 18 enums, 65 FKs, 362 PG indexes (228 explicit + 134 PK)** |
| Post-upgrade `prisma migrate diff` | **PASSED — `-- This is an empty migration.` (ZERO drift)** |
| `Role` enum values | **All 22 values present** (incl. `SCHOLARSHIP`, `SECURITY`, `MESS_MANAGER`) |
| All synthetic records & PKs preserved | **PASSED** (`5,1,1,1,1,1,1,1,1`) |
| Student bcrypt `passwordHash` preserved verbatim | **PASSED** |
| Multi-table FK join (`User → Student → Enrollment / Attendance / Marks / Complaint`) | **PASSED** |
| Isolated Prisma Client `v5.22.0` live query (`user.findUnique` w/ nested includes) | **PASSED** (`PRISMA_CLIENT_OK\|STUDENT\|23CSE999\|1\|1\|1`) |
| Explicit transaction rollback test | **PASSED** (`0` leaked rows) |

