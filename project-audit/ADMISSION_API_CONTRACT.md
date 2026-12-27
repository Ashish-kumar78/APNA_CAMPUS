# APNA CAMPUS — Admission & Student Management API Contract (Phase 1.1)

## Admission Endpoints (`/api/admission`)

| Method | Path | Auth / Roles | Purpose |
|---|---|---|---|
| `POST` | `/apply` | `@Public()` | Public candidate application submission |
| `GET` | `/track/:applicationNo` | `@Public()` | Track status by application number |
| `GET` | `/programmes` | `@Public()` | Active DB programmes (no hardcoded fallback) |
| `GET` | `/meta/options` | `ADMISSIONS, ADMIN, PRINCIPAL, MANAGEMENT, SUPER_ADMIN, HOD` | Live DB departments, programmes, semesters, sections, academic years |
| `GET` | `/stats` | `ADMISSIONS, ADMIN, PRINCIPAL, MANAGEMENT, SUPER_ADMIN` | Pipeline stats |
| `GET` | `/export` | `ADMISSIONS, ADMIN, PRINCIPAL, MANAGEMENT, SUPER_ADMIN` | Formula-safe CSV export |
| `GET` | `/applicants` | `ADMISSIONS, ADMIN, PRINCIPAL, MANAGEMENT, SUPER_ADMIN, HOD` | Search/filter applicants |
| `GET` | `/applicants/:id` | `ADMISSIONS, ADMIN, PRINCIPAL, MANAGEMENT, SUPER_ADMIN, HOD` | Single applicant dossier |
| `POST` | `/applicants/draft` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Save draft (`workflowState: DRAFT`) |
| `POST` | `/applicants` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Staff-registered applicant |
| `PATCH` | `/applicants/:id` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Edit details (+ enrolled student sync) |
| `POST` | `/applicants/:id/submit` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | `DRAFT`/`CORRECTION_REQUIRED` → `SUBMITTED` |
| `PATCH` | `/applicants/:id/review` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Move to `UNDER_REVIEW` |
| `POST` | `/applicants/:id/request-correction` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Move to `CORRECTION_REQUIRED` (requires `reason`) |
| `POST` | `/applicants/:id/documents` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Upload validated file to private storage |
| `GET` | `/applicants/:id/documents/:docId/preview` | `ADMISSIONS, ADMIN, PRINCIPAL, MANAGEMENT, SUPER_ADMIN, HOD` | Authenticated inline file stream (`nosniff`) |
| `PATCH` | `/applicants/:id/documents/:docId/verify` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Verify or reject individual document |
| `PATCH` | `/applicants/:id/verify` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Mark applicant `VERIFIED` |
| `POST` | `/applicants/:id/reject` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Reject with required `reason` |
| `POST` | `/applicants/:id/approve` | `ADMISSIONS, ADMIN, PRINCIPAL, MANAGEMENT, SUPER_ADMIN` | Atomic enrollment + hashed single-use activation token |
| `POST` | `/applicants/:id/resend-activation` | `ADMISSIONS, ADMIN, SUPER_ADMIN` | Regenerate & resend activation link |

## Student Management Endpoints (`/api/students`)

| Method | Path | Auth / Roles | Purpose |
|---|---|---|---|
| `GET` | `/` | Staff roles (`HOD`/`FACULTY` dept-scoped) | Filtered & paginated (`page`, `limit`) roster |
| `GET` | `/stats` | `ADMIN, SUPER_ADMIN, PRINCIPAL, MANAGEMENT, ADMISSIONS` | Real DB counts (total, active, inactive, pending admissions, pending activation, dept/sem breakdown, recent 10) |
| `GET` | `/export` | `ADMIN, SUPER_ADMIN, PRINCIPAL, ADMISSIONS` | Formula-safe CSV export |
| `GET` | `/profile` | `STUDENT` | Authenticated student's own non-fabricated profile |
| `GET` | `/:id` | Ownership (`STUDENT`) / Dept (`HOD`,`FACULTY`) / Admin roles | Authorized single student profile |
| `POST` | `/:id/deactivate` | `ADMIN, SUPER_ADMIN` | Soft-deactivate student & user (preserves records) |

