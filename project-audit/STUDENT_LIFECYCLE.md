# APNA CAMPUS — Student Account Lifecycle (Phase 1.1)

1. **Draft / Application (`DRAFT` → `SUBMITTED`)**
   - Unique `applicationNo` generated via `AdmissionSequence` inside a Prisma transaction (`APP-YYYY-XXXX`).
   - Duplicate `(email, academicYear)` blocked with HTTP `409`.
2. **Document Upload & Verification (`PENDING_VERIFICATION` → `VERIFIED` / `REJECTED`)**
   - Validated via `validateUploadBuffer()` (extension allowlist, MIME match, magic bytes, PE/ELF/SVG/double-extension rejection, MB caps).
   - Stored privately outside web root (`backend/private_uploads/admission_<id>/<uuid>.<ext>`).
   - Served exclusively through authenticated `GET /api/admission/applicants/:id/documents/:docId/preview`.
3. **Atomic Approval & Enrollment (`approveAndEnroll`)**
   - Single Prisma `$transaction` creates/links: `Student`, `Guardian`, `Address`, `Document`, `StudentEnrollment`, `User` (`role: STUDENT`, **`isActivated: false`**), and `AuditLog`.
   - Zero hardcoded passwords (`'Student@2026'` eliminated) — random unguessable initial hash until activation.
   - Zero fabricated defaults (`attendance: 0`, `cgpa: 0`, `walletBalance: 0`, `hostelName: null`).
4. **Single-Use Hashed Account Activation**
   - Generates 32-byte random token; stores **SHA-256 hash** in `User.activationToken` with configurable TTL (`ACTIVATION_TOKEN_TTL_HOURS`, default `48h`).
   - Delivered via `EmailService` (writes to gitignored `backend/.dev-mailbox/` in dev when SMTP is unset; never prints tokens in logs).
   - Student sets own bcrypt password (`12` rounds) via `POST /api/auth/activate`. Token cleared atomically (`updateMany`).
   - Admins/Admissions can regenerate via `POST /api/admission/applicants/:id/resend-activation`.
5. **Student Dashboard & Cross-Portal Visibility**
   - Authenticated `GET /api/students/profile` returns real DB fields only (`null` / `[]` with explicit `has*` flags when data does not exist).
   - `GET /api/students/:id` enforces self-only access for `STUDENT`, department scoping for `HOD`/`FACULTY`.
   - Soft deactivation (`POST /api/students/:id/deactivate`) sets `Student.status='Inactive'` and `User.isActive=false` without deleting academic records.

