# APNA CAMPUS — Endpoint Authorization Coverage Report (Phase 0.2)

**Date:** 22 December 2026  
**Global Pipeline (`backend/src/app.module.ts`):** `APP_GUARD` → (1) `JwtAuthGuard` → (2) `RolesGuard` → (3) `PermissionsGuard`

---

## 1. Summary Metrics

| Metric | Count | Percentage |
|---|---:|---:|
| **Total Registered Controllers** | **30** | 100% |
| **Total Endpoints (incl. `@Sse`)** | **731** | 100% |
| **Explicitly `@Public()` Endpoints** | **25** | 3.4% |
| **Globally JWT-Protected Endpoints (`401` if unauthenticated)** | **706** | **100% of non-public (96.6% of total)** |
| **Declarative `@Roles(...)` Decorated Endpoints** | **243** | 34.4% of non-public |
| **Declarative `@Permissions(...)` Decorated Endpoints** | **49** *(incl. 7 class-level in `reports`)* | 6.9% of non-public |
| **Inline Controller/Service Role & Scope Checks** | Remaining endpoints across `exams`, `hostel`, `transport`, `enterprise`, `bonafide`, `internship`, `academics`, `timetables`, `class-notes`, `cms`, `complaints`, `notifications`, `calendar-notes` | — |

> **Classification Key:**
> 1. **Explicitly public** (`@Public()`)
> 2. **Authenticated** (JWT required via global `APP_GUARD`)
> 3. **Role restricted** (`@Roles(...)` enforced via global `RolesGuard`)
> 4. **Permission restricted** (`@Permissions(...)` enforced via global `PermissionsGuard`)
> 5. **Ownership / department / hostel restricted** (record-level service/controller scoping)

---

## 2. Per-Controller Authorization Matrix (All 30 Controllers)

| Controller | Routes | Public | JWT (Global) | `@Roles` | `@Permissions` | Classification & Notes |
|---|---:|---:|---:|---:|---:|---|
| `app.controller.ts` | 4 | 4 | 0 | 0 | 0 | **1. Explicitly public** (health/root probes) |
| `auth/auth.controller.ts` | 9 | 6 | 3 | 0 | 0 | **1 + 5.** Public login/logout/activation/reset; `me` & `preferences` strictly own `user.id` |
| `admin/admin.controller.ts` | 82 | 0 | 82 | **82** | **6** | **3 + 4.** Class-level `SUPER_ADMIN`/`ADMIN`/`PRINCIPAL`/`MANAGEMENT`; `users/*` → `users.manage`; `role`/`backup`/`settings` → `SUPER_ADMIN` only; fabricated `getActor` removed! |
| `admission/admission.controller.ts` | 11 | 3 | 8 | 1 | 1 | **1 + 3 + 4.** `apply`, `track/:no`, `programmes` public; directorate routes JWT + inline/declarative checks |
| `bonafide/bonafide.controller.ts` | 13 | 1 | 12 | 1 | 0 | **1 + 3 + 5.** `verify/:token` public; `queue` `@Roles`-guarded; cross-student `resolveStudent()` fallback removed! |
| `calendar-notes/calendar-notes.controller.ts` | 7 | 0 | 7 | 0 | 0 | **2 + 5.** JWT only; `x-user-id`/`x-user-role` removed; own-user scoped |
| `canteen/canteen.controller.ts` | 29 | 0 | 29 | **29** | 0 | **3.** Class-level `@Roles` (removed 23 unguarded routes & `super_admin` default!); `hostellers/fee-status` restricted to `SUPER_ADMIN`/`ADMIN`/`ACCOUNTS` |
| `chatbot/chatbot.controller.ts` | 2 | 1 | 1 | 0 | **1** | **1 + 4.** `suggestions` public; `POST query` JWT + `chatbot.query`, ignores `body.user`, password leak removed |
| `class-notes/class-notes.controller.ts` | 5 | 0 | 5 | 0 | 0 | **2.** Global JWT + inline role checks (needs `@Roles` + `'PENDING'` default in Phase 1) |
| `cms/cms.controller.ts` | 8 | 4 | 4 | 0 | 0 | **1 + 2.** `notices`, `holidays`, `blogs`, `feedback` public; writes require JWT + inline role check |
| `complaints/complaints.controller.ts` | 10 | 3 | 7 | 0 | 0 | **1 + 2 + 5.** `options`, `submit`, `track/:id` public; faculty/HOD views JWT + inline role check |
| `document-workflow/document-workflow.controller.ts` | 5 | 0 | 5 | **4** | **5** | **3 + 4 + 5.** `ownerUserId`/`status` spoofing removed; `queue`/`review`/`approvals` strictly guarded |
| `enterprise/enterprise.controller.ts` | 74 | 0 | 74 | 0 | 0 | **2.** Global JWT + inline role checks *(granular `@Roles` migration remaining)* |
| `exams/exams.controller.ts` | 16 | 0 | 16 | 0 | 0 | **2.** Global JWT + inline role checks *(granular `@Roles` migration remaining)* |
| `faculty/faculty.controller.ts` | 15 | 0 | 15 | **15** | 0 | **3 + 5.** Class-level `FACULTY`/`HOD`/`PRINCIPAL`/`ADMIN`/`SUPER_ADMIN` |
| `fees/fees.controller.ts` | 32 | 0 | 32 | **5** | **4** | **3 + 4 + 5.** `dashboard-stats`, `payment-verifications`, `approve`/`reject` guarded + audited; student `payment-proof` forced to own identity |
| `hod/hod.controller.ts` | 17 | 0 | 17 | **17** | 0 | **3 + 5.** Class-level `HOD`/`PRINCIPAL`/`MANAGEMENT`/`ADMIN`/`SUPER_ADMIN`; fail-closed department check on `getDashboard` |
| `hostel/hostel.controller.ts` | 116 | 0 | 116 | **1** | 0 | **2 + 3.** `PUT mess-menu` now `@Roles`-guarded; rest JWT + inline checks *(granular `@Roles` & `assignedHostel` DB scoping remaining)* |
| `internship/internship.controller.ts` | 13 | 1 | 12 | 0 | 0 | **1 + 2 + 5.** `verify/:token` public; `id-cards/:id/pdf` now JWT + ownership check |
| `laboratory/laboratory.controller.ts` | 18 | 0 | 18 | **18** | 0 | **3.** Full `RolesGuard` + `@Roles` |
| `management/management.controller.ts` | 20 | 0 | 20 | **20** | **20** | **3 + 4.** Class-level `MANAGEMENT`/`SUPER_ADMIN`/`PRINCIPAL` + `governance.read` |
| `marks/marks.controller.ts` | 10 | 0 | 10 | **3** | **3** | **3 + 4 + 5.** `ACCOUNTS` denied; field injection blocked; students see HOD-approved marks only; separation of duties + audit log |
| `notifications/notifications.controller.ts` | 23 | 2 | 21 | 0 | 0 | **1 + 2.** `metadata` & SSE `stream` (self-verifies JWT) marked `@Public()` |
| `principal/principal.controller.ts` | 7 | 0 | 7 | **7** | 0 | **3.** Class-level `PRINCIPAL`/`SUPER_ADMIN` |
| `reports/reports.controller.ts` | 7 | 0 | 7 | **7** | **7** | **3 + 4.** Class-level `@Roles` + `reports.read` (blocks `STUDENT`/`SECURITY`/`CANTEEN` exports) |
| `security/security.controller.ts` | 33 | 0 | 33 | **31** | 0 | **3 + 5.** Strict gate boundaries (`SECURITY` cannot approve/reject passes) |
| `students/students.controller.ts` | 8 | 0 | 8 | **2** | **2** | **3 + 4 + 5.** Fail-closed dept scope for `HOD`/`FACULTY`; self-only for `STUDENT`; `create`/`delete` guarded |
| `timetables/timetables.controller.ts` | 39 | 0 | 39 | 0 | 0 | **2.** Previously 16 unguarded GETs — now all 39 require JWT *(add granular `@Roles` next)* |
| `transport/transport.controller.ts` | 73 | 0 | 73 | 0 | 0 | **2 + 5.** `x-user-id`/`x-user-role` spoofing removed; `checkPermission` uses verified JWT |

---

## 3. Explicit Public Endpoint Inventory (25 Total)

- `AppController` (4): `GET /`, `GET /api`, `GET /health`, `GET /api/health`
- `AuthController` (6): `POST /auth/login`, `POST /auth/logout`, `GET /auth/verify-activation-token`, `POST /auth/activate-account`, `POST /auth/forgot-password`, `POST /auth/reset-password`
- `AdmissionController` (3): `POST /admission/apply`, `GET /admission/track/:applicationNo`, `GET /admission/programmes`
- `ComplaintsController` (3): `GET /complaints/options`, `POST /complaints/submit`, `GET /complaints/track/:trackingId`
- `CmsController` (4): `GET /cms/notices`, `GET /cms/holidays`, `GET /cms/blogs`, `POST /cms/feedback`
- `BonafideController` (1): `GET /bonafide/verify/:token`
- `InternshipController` (1): `GET /internship/id-cards/verify/:token`
- `ChatbotController` (1): `GET /chatbot/suggestions`
- `NotificationsController` (2): `GET /notifications/metadata`, `SSE /notifications/stream` *(performs its own JWT verification inside handler)*

---

## 4. Remaining Granular `@Roles` / `@Permissions` Work
Global `JwtAuthGuard` now protects **100% of non-public endpoints (706/706)**, eliminating unauthenticated access everywhere. Converting remaining inline role checks to declarative `@Roles`/`@Permissions` decorators is still recommended on:
- `enterprise.controller.ts` (74 routes — consolidate with `transport` first!)
- `hostel.controller.ts` (115 remaining routes — split student vs warden/admin sub-controllers)
- `transport.controller.ts` (73 routes)
- `timetables.controller.ts` (39 routes)
- `academics.controller.ts` (25 routes)
- `fees.controller.ts` (27 remaining routes)
- `exams.controller.ts` (16 routes)
- `notifications.controller.ts` (21 remaining routes)

