# APNA CAMPUS — Admission & Student UI-to-API Mapping (Phase 1.1B)

| Feature | Frontend Component / Wrapper | Backend Endpoint | Database Table(s) | Status |
|---|---|---|---|---|
| New student admission | `AdmissionsPortal.jsx` / `api.createApplicant` | `POST /api/admission/applicants` | `Applicant`, `AdmissionSequence` | Connected |
| Save draft | `api.saveAdmissionDraft` | `POST /api/admission/applicants/draft` | `Applicant` (`workflowState: DRAFT`) | Backend + wrapper ready |
| Submit application | `api.submitAdmissionDraft` | `POST /api/admission/applicants/:id/submit` | `Applicant` | Backend + wrapper ready |
| Edit application | `UpdateStudentAdmissionModal.jsx` | `PATCH /api/admission/applicants/:id` | `Applicant`, `Student`, `User` | Connected (history preserved) |
| Dynamic academic options | `api.getAdmissionFormOptions` | `GET /api/admission/meta/options` | `Department`, `Programme`, `Semester`, `Section`, `AcademicYear` | Connected |
| Document upload | `api.uploadAdmissionDocument` | `POST /api/admission/applicants/:id/documents` | `Applicant.documents.list` + `backend/private_uploads/` | Backend + wrapper ready |
| Document preview | Authenticated fetch | `GET /api/admission/applicants/:id/documents/:docId/preview` | Private storage | Backend ready |
| Document verify/reject | `api.verifyAdmissionDocument` | `PATCH /api/admission/applicants/:id/documents/:docId/verify` | `Applicant.documents` | Backend + wrapper ready |
| Request correction | `api.requestAdmissionCorrection` | `POST /api/admission/applicants/:id/request-correction` | `Applicant.documents` | Backend + wrapper ready |
| Approve & enroll | `AdmissionsPortal.jsx` | `POST /api/admission/applicants/:id/approve` | `Student`, `User`, `StudentEnrollment`, `Guardian`, `Address`, `Document`, `AuditLog` | Connected |
| Reject application | `AdmissionsPortal.jsx` | `POST /api/admission/applicants/:id/reject` | `Applicant` | Connected |
| Resend activation | `api.resendAdmissionActivation` | `POST /api/admission/applicants/:id/resend-activation` | `User` + `.dev-mailbox/` | Backend + wrapper ready |
| Account activation | `AccountActivationModal.jsx` | `POST /api/auth/activate` | `User` (SHA-256 single-use token cleared) | Connected |
| Student login | `App.jsx` | `POST /api/auth/login` | `User` | Connected |
| Student profile | `StudentProfile.jsx` / `api.getProfile` | `GET /api/students/profile` | `Student`, `Guardian`, `Address`, `Document`, `AttendanceRecord`, `AssessmentMark`, `FeeTransaction` | Connected (zero fake backend defaults) |
| Admin student mgmt | `AdminPortal.jsx` / `api.getStudents`, `api.getStudentStats`, `api.deactivateStudent` | `GET /api/students`, `/stats`, `/:id`, `POST /:id/deactivate`, `GET /export` | `Student`, `User`, `Applicant` | Backend + wrappers ready |
| CSV export | Authorized download | `GET /api/admission/export`, `GET /api/students/export` | `Applicant`, `Student` | Connected (formula-escaped) |
| Cross-portal HOD view | `HodPortal.jsx` | `GET /api/students/:id` (dept-scoped) | `Student` | Backend enforced (`403` cross-dept) |

