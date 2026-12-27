# APNA CAMPUS — Admission Workflow State Machine (Phase 1.1)

Logical workflow state is tracked inside `Applicant.documents.workflowState` alongside the Prisma `ApplicantStatus` enum (`APPLIED`, `VERIFIED`, `APPROVED`, `REJECTED`, `ENROLLED`). Every transition appends `{ previousStatus, newStatus, actor, timestamp, reason }` to `Applicant.documents.statusHistory`.

```mermaid
flowchart LR
  DRAFT --> SUBMITTED
  DRAFT --> REJECTED
  SUBMITTED --> UNDER_REVIEW
  SUBMITTED --> CORRECTION_REQUIRED
  SUBMITTED --> VERIFIED
  SUBMITTED --> REJECTED
  UNDER_REVIEW --> CORRECTION_REQUIRED
  UNDER_REVIEW --> VERIFIED
  UNDER_REVIEW --> REJECTED
  CORRECTION_REQUIRED --> SUBMITTED
  CORRECTION_REQUIRED --> UNDER_REVIEW
  CORRECTION_REQUIRED --> REJECTED
  VERIFIED --> APPROVED
  VERIFIED --> CORRECTION_REQUIRED
  VERIFIED --> REJECTED
  VERIFIED --> ENROLLED
  APPROVED --> ENROLLED
  APPROVED --> REJECTED
```

## Guards & Restrictions
- `REJECTED` and `ENROLLED` are **terminal states** — invalid transitions throw HTTP `400`, duplicate enrollments throw HTTP `409 Conflict`.
- Moving to `CORRECTION_REQUIRED` or `REJECTED` requires a non-empty `reason`.
- Rejecting any individual document automatically moves the application to `CORRECTION_REQUIRED` and logs the document type + reason.
- Only `ADMISSIONS`, `ADMIN`, `PRINCIPAL`, `MANAGEMENT`, and `SUPER_ADMIN` can approve/enroll applicants.

## Institutional Approval Hierarchy (Needs GIFT Autonomous Confirmation)
- Whether `VERIFIED` → `APPROVED` requires a two-step sign-off (`ADMISSIONS` verifies → `PRINCIPAL`/`ADMIN` approves) vs. single-step enrollment by `ADMISSIONS`.
- Official internal ID / university registration number format (currently `AC-YYYY-XXXX` internal ID, dept roll `YY<DEPT>XXXX`, kept separate from official BPUT/university registration numbers).

