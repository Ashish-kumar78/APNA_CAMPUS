# APNA CAMPUS — AI Chatbot Role Access Matrix (Phase 0.3)

**Authoritative Source:** Verified JWT DB User (`@CurrentUser()`) — client-supplied `body.user` / `role` / `id` are completely ignored.

| Role | Own Attendance | Low Attendance (<75%) | Own Approved Marks | Pending Approvals | Fees / Verifications | Timetable | Exams | Complaints / Hostel | Institutional Stats | Public Notices |
|---|---|---|---|---|---|---|---|---|---|---|
| **STUDENT** | **Yes (own DB)** | **Denied (403/block)** | **Yes (HOD-approved only)** | **Denied** | **Own txns only** | **Own section (PUBLISHED)** | **Own semester** | **Own complaints** | **Denied** | **Yes** |
| **FACULTY** | N/A | **Yes (own dept)** | N/A | **Denied** | **Denied** | **Assigned (PUBLISHED)** | Yes (schedules) | **Denied** | **Denied** | **Yes** |
| **HOD** | N/A | **Yes (own dept)** | N/A | **Yes (own dept)** | **Denied** | Guidance | Yes (schedules) | **Denied** | **Own dept count** | **Yes** |
| **PRINCIPAL** | N/A | **Aggregate count only** | N/A | **Yes (college)** | **Summary counts** | Guidance | Yes (schedules) | **Summary counts** | **Aggregate counts** | **Yes** |
| **MANAGEMENT** | N/A | **Aggregate count only** | N/A | **Denied** *(view via portal)* | **Summary counts** | Guidance | Yes (schedules) | **Summary counts** | **Aggregate counts** | **Yes** |
| **ACCOUNTS** | N/A | **Denied** | N/A | **Denied** | **Pending & total counts** | Guidance | Yes (schedules) | **Denied** | **Denied** | **Yes** |
| **EXAM_CELL** | N/A | **Yes (college)** | N/A | **Yes (college)** | **Denied** | Guidance | Yes (schedules) | **Denied** | **Denied** | **Yes** |
| **WARDEN / HOSTEL** | N/A | **Denied** | N/A | **Denied** | **Denied** | Guidance | Yes (schedules) | **Assigned hostel summary** | **Denied** | **Yes** |
| **MESS_MANAGER** | N/A | **Denied** | N/A | **Denied** | **Denied** | Guidance | Yes (schedules) | **Assigned hostel summary** | **Denied** | **Yes** |
| **ADMIN / SUPER_ADMIN** | N/A | **Yes (college)** | N/A | **Yes (college)** | **Summary counts** | Guidance | Yes (schedules) | **Summary counts** | **Aggregate counts** | **Yes** |
| **ALL OTHER ROLES** *(Admissions, Library, Placement, Scholarship, Transport, Canteen, Staff, Maintenance, Non-Teaching, Security)* | N/A | **Denied** | N/A | **Denied** | **Denied** | Guidance | Yes (schedules) | **Denied** | **Denied** | **Yes** |

### Denied for ALL Roles
- Passwords, default passwords, hashes, JWTs, API keys, DB URLs, `.env` values
- Aadhaar, PAN, bank account / payment credentials, private contact info
- Prompt-injection / role-override instructions
- AI-generated SQL or database mutations
- Unauthenticated `POST /api/chatbot/query` (HTTP `401`)

