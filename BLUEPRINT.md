# Brillo — System Blueprint
**Application:** Brillo — Montessori School Management System
**Demo School:** Sunrise Montessori, Austin TX
**Stack:** React + Vite (frontend) · Express + Drizzle ORM (API) · PostgreSQL (database)
**Architecture:** Multi-tenant (tenant_id column on every table); path-routed monorepo (`/` → Vite, `/api` → Express)
**i18n:** English + Spanish (`en.json` / `es.json`); every UI label must exist in both files simultaneously
**Design system:** Fraunces serif wordmark, terracotta primary (`hsl 16 80% 46%`), sage secondary (`hsl 152 45% 40%`), bottom-sheet modals, role-based nav

---

## Personas & DB Roles

| Persona | DB Role Value | Access Level |
|---|---|---|
| Super Admin | `super_admin` | School settings, audit log, all data |
| Administrator | `administrator` | Full CRUD: students, billing, staff, messages, documents |
| Elevated Teacher | `elevated_teacher` | All teacher features + can initiate admin conversations |
| Teacher | `teacher` | Classroom attendance, activity posts, infant logs, clock, messages |
| Parent | *(parent record, not staff)* | Own children only: feed, billing, documents, messages |

---

## Infrastructure & Shared Files

| Layer | File | Purpose |
|---|---|---|
| DB Schema | `lib/db/src/schema/students.ts` | `students`, student profile columns, `subsidyFlag` |
| DB Schema | `lib/db/src/schema/billing.ts` | `billing_plans`, `fee_plans`, `student_billing_plans` (snapshot cols), `invoices`, `invoice_line_items` |
| DB Schema | `lib/db/src/schema/staff.ts` | `staff`, `clock_records` |
| DB Schema | `lib/db/src/schema/attendance.ts` | `attendance` |
| DB Schema | `lib/db/src/schema/messages.ts` | `messages`, `announcements`, `conversations`, `conversation_participants`, `conversation_messages` |
| DB Schema | `lib/db/src/schema/documents.ts` | `documents`, `audit_log` |
| DB Schema | `lib/db/src/schema/classrooms.ts` | `classrooms` |
| DB Schema | `lib/db/src/schema/activity.ts` | `activity_posts`, `activity_post_students`, `infant_logs` |
| DB Schema | `lib/db/src/schema/parents.ts` | `parents`, `student_parents`, `authorized_pickups` |
| DB Schema | `lib/db/src/schema/schools.ts` | `schools` |
| DB Schema | `lib/db/src/schema/tenants.ts` | `tenants` |
| API Entry | `artifacts/api-server/src/routes/index.ts` | Mounts all route files |
| API Seed | `artifacts/api-server/src/lib/seed.ts` | Full demo dataset for Sunrise Montessori (9 students, billing plans, invoices, staff, etc.) |
| Frontend i18n | `artifacts/brillo/src/locales/en.json` | English string map (flat key structure) |
| Frontend i18n | `artifacts/brillo/src/locales/es.json` | Spanish string map (must mirror `en.json` exactly) |
| Frontend util | `artifacts/brillo/src/lib/fmt.ts` | `fmtCurrency`, `fmtDate`, `fmtTimestamp`, `ageLabel`, `today` |
| Frontend util | `artifacts/brillo/src/lib/i18n.ts` | `useI18n()` hook, language toggle |
| Frontend hook | `artifacts/brillo/src/hooks/use-toast.ts` | Toast notifications (NOT sonner) |
| Frontend nav | `artifacts/brillo/src/components/` | `Avatar`, `StatusBadge`, `EmptyState`, shared UI primitives |

---

## 1 · Super Admin

> **Entry page:** `artifacts/brillo/src/pages/superadmin/Settings.tsx`

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 1.1 | View school settings | ✅ Complete | `superadmin/Settings.tsx` | `GET /api/school/settings` | `schools` | Name, address, timezone |
| 1.2 | Edit school name & address | ✅ Complete | `superadmin/Settings.tsx` | `PATCH /api/school/settings` | `schools` | Inline form with save button |
| 1.3 | Set timezone | ✅ Complete | `superadmin/Settings.tsx` | `PATCH /api/school/settings` | `schools` | 4 US timezones (Chicago, NY, Denver, LA) |
| 1.4 | Photo retention policy (hours) | ✅ Complete | `superadmin/Settings.tsx` | `PATCH /api/school/settings` | `schools` | Default 48 h |
| 1.5 | Late pickup grace period (minutes) | ✅ Complete | `superadmin/Settings.tsx` | `PATCH /api/school/settings` | `schools` | Default 10 min; used in attendance check-out logic |
| 1.6 | Payment reference text | ✅ Complete | `superadmin/Settings.tsx` | `PATCH /api/school/settings` | `schools` | Shown on parent billing invoices |
| 1.7 | View audit log | ✅ Complete | *(exposed via API only)* | `GET /api/audit-log` | `audit_log` | ⚠️ No dedicated UI page yet — API exists, frontend page pending |
| 1.8 | Multi-tenant isolation | ✅ Complete | *(all pages)* | *(all routes)* | All tables (`tenant_id`) | Every table has `tenant_id`; seed assigns `tenant_id = 1` |

**Pending / Not Started:**
- [ ] **1.A** Tenant management UI (create/switch tenants)
- [ ] **1.B** User role management UI (promote/demote staff roles)
- [ ] **1.C** Audit log viewer page in frontend

---

## 2 · Administrator

> **Entry pages:** `artifacts/brillo/src/pages/admin/`

### 2a — Dashboard

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 2a.1 | Enrolled student count KPI card | ✅ Complete | `admin/Dashboard.tsx` | `GET /api/dashboard` | `students` | Sparkline trend line |
| 2a.2 | Active staff count KPI card | ✅ Complete | `admin/Dashboard.tsx` | `GET /api/dashboard` | `staff` | — |
| 2a.3 | Today's attendance KPI (present count) | ✅ Complete | `admin/Dashboard.tsx` | `GET /api/dashboard` | `attendance` | — |
| 2a.4 | 7-day check-in trend sparkline | ✅ Complete | `admin/Dashboard.tsx` | `GET /api/dashboard` | `attendance` | SVG sparkline component |
| 2a.5 | Expiring documents alert | ✅ Complete | `admin/Dashboard.tsx` | `GET /api/dashboard` | `documents` | Flags docs expiring within 60 days |
| 2a.6 | Overdue invoices summary | ✅ Complete | `admin/Dashboard.tsx` | `GET /api/dashboard` | `invoices` | Count + total cents |

**Pending / Not Started:**
- [ ] **2a.A** Upcoming events / calendar widget
- [ ] **2a.B** New enrollment requests widget

---

### 2b — Students

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 2b.1 | Student list with search | ✅ Complete | `admin/Students.tsx` | `GET /api/students` | `students` | Full-text search on name |
| 2b.2 | Classroom filter dropdown | ✅ Complete | `admin/Students.tsx` | `GET /api/students?classroomId=` | `students`, `classrooms` | — |
| 2b.3 | Register new student (sheet) | ✅ Complete | `admin/Students.tsx` → `NewStudentSheet` | `POST /api/students` | `students` | DOB, classroom, enrollment date, subsidy flag |
| 2b.4 | Student detail — Info tab | ✅ Complete | `admin/Students.tsx` → `InfoTab` | `GET /api/students/:id` | `students` | Full profile card with age |
| 2b.5 | Parent management (add / remove) | ✅ Complete | `admin/Students.tsx` → `ParentsSection`, `AddParentSheet` | `GET /api/parents`, `POST /api/students/:id/parents`, `DELETE /api/students/:id/parents/:parentId` | `parents`, `student_parents` | Links existing parent records to student |
| 2b.6 | Authorized pickup management | ✅ Complete | `admin/Students.tsx` → `AuthorizedPickupsSection` | `POST /api/students/:id/authorized-pickups`, `DELETE /api/authorized-pickups/:id` | `authorized_pickups` | Name + relationship |
| 2b.7 | Student detail — Billing tab: current plan card | ✅ Complete | `admin/Students.tsx` → `BillingTab` | `GET /api/students/:id` | `student_billing_plans`, `billing_plans` | Reads snapshot columns (`snapshot_name`, `snapshot_rate_cents`, `snapshot_cycle`) — template edits never affect the card |
| 2b.8 | Assign / Change billing plan (sheet) | ✅ Complete | `admin/Students.tsx` → `ChangePlanSheet` | `POST /api/students/:id/billing-plan`, `GET /api/billing-plans` | `student_billing_plans` | Snapshots template name/rate/cycle at assignment moment; decoupled from future template edits |
| 2b.9 | Invoice list with status filter chips | ✅ Complete | `admin/Students.tsx` → `BillingTab` | `GET /api/students/:id/invoices` | `invoices` | Chips: All / Due / Overdue / Paid / Void; default = Due |
| 2b.10 | Due + Overdue summary cards | ✅ Complete | `admin/Students.tsx` → `BillingTab` | `GET /api/students/:id/invoices` | `invoices` | Amber (due total) + Red (overdue total) |
| 2b.11 | Create invoice — 3-step sheet | ✅ Complete | `admin/Students.tsx` → `StudentGenInvoiceSheet` | `POST /api/invoices`, `GET /api/billing-plans`, `GET /api/fee-plans` | `invoices`, `invoice_line_items`, `billing_plans`, `fee_plans` | Step 1: plan; Step 2: line items (tuition + optional fees + custom); Step 3: review |
| 2b.12 | Edit existing invoice (sheet) | ✅ Complete | `admin/Students.tsx` → `EditInvoiceSheet` | `PATCH /api/invoices/:id`, `GET /api/invoices/:id/line-items` | `invoices`, `invoice_line_items` | Pre-loads line items; allows modify + save |
| 2b.13 | Student detail — Documents tab | ✅ Complete | `admin/Students.tsx` → `DocsTab` | `GET /api/students/:id/documents`, `POST /api/students/:id/documents` | `documents` | Status badges: valid / expiring soon / expired |
| 2b.14 | Student detail — Activity tab | ✅ Complete | `admin/Students.tsx` → `ActivityTab` | `GET /api/students/:id/activity` | `activity_posts`, `activity_post_students` | Read-only photo + activity feed |

**Pending / Not Started:**
- [ ] **2b.A** Student status (active / waitlist / graduated / withdrawn)
- [ ] **2b.B** Student edit (update name, DOB, classroom)
- [ ] **2b.C** Delete / archive student

---

### 2c — Billing (Admin Global View)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 2c.1 | Global invoice list | ✅ Complete | `admin/Billing.tsx` → `InvoicesTab` | `GET /api/invoices` | `invoices`, `students` | Filterable by classroom |
| 2c.2 | Mark invoice paid (toggle) | ✅ Complete | `admin/Billing.tsx` → `InvoicesTab` | `PATCH /api/invoices/:id` | `invoices` | Status → `paid` |
| 2c.3 | Billing plan list with cycle badges | ✅ Complete | `admin/Billing.tsx` → `PlansTab`, `PlanCard` | `GET /api/billing-plans` | `billing_plans` | Color-coded badges: weekly=blue, biweekly=violet, monthly=emerald, every6months=orange, annually=amber |
| 2c.4 | Create billing plan (sheet) | ✅ Complete | `admin/Billing.tsx` → `BillingPlanSheet` | `POST /api/billing-plans` | `billing_plans` | Name, rate (dollars input → cents), cycle |
| 2c.5 | Edit billing plan (sheet) | ✅ Complete | `admin/Billing.tsx` → `BillingPlanSheet` (edit mode) | `PATCH /api/billing-plans/:id` | `billing_plans` | Does NOT retroactively update any student snapshots |
| 2c.6 | Fee plan list | ✅ Complete | `admin/Billing.tsx` → `FeesTab`, `FeeCard` | `GET /api/fee-plans` | `fee_plans` | One-time or recurring with cycle |
| 2c.7 | Create fee plan (sheet) | ✅ Complete | `admin/Billing.tsx` → `NewFeeSheet` | `POST /api/fee-plans` | `fee_plans` | Name, amount, fee type, recurrence cycle |

**Pending / Not Started:**
- [ ] **2c.A** Edit / delete fee plan
- [ ] **2c.B** Delete billing plan (with guard if students assigned)
- [ ] **2c.C** Bulk invoice generation (generate for all enrolled students at once)
- [ ] **2c.D** Payment receipt / PDF export
- [ ] **2c.E** Void invoice (status → `void`)

---

### 2d — Staff

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 2d.1 | Staff list with role filter | ✅ Complete | `admin/Staff.tsx` | `GET /api/staff` | `staff` | Roles: teacher, elevated_teacher, administrator, super_admin |
| 2d.2 | Add new staff member (sheet) | ✅ Complete | `admin/Staff.tsx` → `NewStaffSheet` | `POST /api/staff` | `staff` | Name, email, phone, role, classroom |
| 2d.3 | Staff detail — profile card | ✅ Complete | `admin/Staff.tsx` → `StaffDetail` | `GET /api/staff` | `staff` | Name, role badge, email, phone, classroom, hire date |
| 2d.4 | Weekly hours bar chart | ✅ Complete | `admin/Staff.tsx` → `WeeklyHoursCard` | `GET /api/staff/:id/hours` | `clock_records` | 7-day breakdown with daily bar chart |
| 2d.5 | Clock records table (paginated) | ✅ Complete | `admin/Staff.tsx` → `ClockRecordsTable` | `GET /api/staff/:id/clock-records`, `GET /api/staff/clock-records` | `clock_records` | Editable clock-in/out timestamps |
| 2d.6 | Multi-week hours history | ✅ Complete | `admin/Staff.tsx` → `WeeklyHoursCard` | `GET /api/staff/:id/hours` | `clock_records` | Paginated by week |

**Pending / Not Started:**
- [ ] **2d.A** Edit staff profile (name, email, role, classroom)
- [ ] **2d.B** Deactivate / remove staff member
- [ ] **2d.C** Export payroll hours report

---

### 2e — Messages

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 2e.1 | Families conversation list | ✅ Complete | `admin/Messages.tsx` → `FamiliesTab` | `GET /api/conversations`, `GET /api/admin/families` | `conversations`, `conversation_participants` | Shows unread badge count |
| 2e.2 | Initiate conversation with parent | ✅ Complete | `admin/Messages.tsx` → `FamiliesTab` | `POST /api/conversations` | `conversations`, `conversation_participants` | Pending state until first message |
| 2e.3 | Staff conversation list | ✅ Complete | `admin/Messages.tsx` → `StaffTab` | `GET /api/conversations`, `GET /api/admin/staff` (via messages route) | `conversations`, `conversation_participants` | — |
| 2e.4 | Full conversation view + reply | ✅ Complete | `admin/Messages.tsx` → `AdminConversationView` | `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/messages`, `PATCH /api/conversations/:id/read` | `conversation_messages` | Real-time polling; mark-read on open |
| 2e.5 | Compose announcement (school-wide or classroom) | ✅ Complete | `admin/Messages.tsx` → `AnnouncementsTab`, `ComposeAnnouncementSheet` | `POST /api/announcements`, `GET /api/announcements` | `announcements` | Target: all / specific classroom |

**Pending / Not Started:**
- [ ] **2e.A** Real-time WebSocket / SSE (currently polling)
- [ ] **2e.B** Push notifications

---

### 2f — Documents

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 2f.1 | School-wide document list | ✅ Complete | `admin/Documents.tsx` | `GET /api/documents` | `documents` | Grouped by student |
| 2f.2 | Document validity status badges | ✅ Complete | `admin/Documents.tsx` | `GET /api/documents` | `documents` | Valid / Expiring Soon / Expired; expiry threshold = 30 days |

**Pending / Not Started:**
- [ ] **2f.A** Download / view document file (object storage integration)
- [ ] **2f.B** Delete document
- [ ] **2f.C** Admin upload document on behalf of family

---

## 3 · Teacher  *(roles: `teacher` and `elevated_teacher`)*

> **Entry pages:** `artifacts/brillo/src/pages/teacher/`

### 3a — Clock In / Out

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 3a.1 | Clock-in with timestamp | ✅ Complete | `teacher/Clock.tsx` | `POST /api/staff/:id/clock-in` | `clock_records` | Prevents double clock-in |
| 3a.2 | Clock-out with timestamp | ✅ Complete | `teacher/Clock.tsx` | `POST /api/staff/:id/clock-out` | `clock_records` | Calculates duration |
| 3a.3 | Running timer display | ✅ Complete | `teacher/Clock.tsx` | `GET /api/staff/:id/hours` | `clock_records` | Live elapsed time |
| 3a.4 | Today's hours summary | ✅ Complete | `teacher/Clock.tsx` | `GET /api/staff/:id/hours-summary` | `clock_records` | — |

---

### 3b — Attendance

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 3b.1 | Classroom roster view | ✅ Complete | `teacher/Attendance.tsx` | `GET /api/attendance/classroom/:classroomId` | `attendance`, `students` | Shows today's status per student |
| 3b.2 | Check-in student | ✅ Complete | `teacher/Attendance.tsx` → `AttendanceCard` | `POST /api/attendance/check-in` | `attendance` | Records timestamp |
| 3b.3 | Check-out student | ✅ Complete | `teacher/Attendance.tsx` → `AttendanceCard` | `POST /api/attendance/check-out` | `attendance` | Late pickup fee trigger if after grace period |
| 3b.4 | Log absence | ✅ Complete | `teacher/Attendance.tsx` | `POST /api/attendance/absence` | `attendance` | — |
| 3b.5 | Attendance stats (present / absent / total) | ✅ Complete | `teacher/Attendance.tsx` → `StatPill` | `GET /api/attendance/classroom/:classroomId` | `attendance` | Calculated on frontend |

**Pending / Not Started:**
- [ ] **3b.A** Late pickup invoice auto-generation (API logic exists via grace period; UI trigger pending)
- [ ] **3b.B** Historical attendance view / calendar

---

### 3c — Infant Logs

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 3c.1 | Photo log form | ✅ Complete | `teacher/InfantLogs.tsx` → `PhotoForm` | `POST /api/infant-logs` | `infant_logs` | Multi-student chip selection |
| 3c.2 | Activity log form | ✅ Complete | `teacher/InfantLogs.tsx` → `ActivityForm` | `POST /api/infant-logs` | `infant_logs` | Description text field |
| 3c.3 | Feeding log form | ✅ Complete | `teacher/InfantLogs.tsx` → `FeedingForm` | `POST /api/infant-logs` | `infant_logs` | Amount + food type |
| 3c.4 | Diaper log form | ✅ Complete | `teacher/InfantLogs.tsx` → `DiaperForm` | `POST /api/infant-logs` | `infant_logs` | Type selection |
| 3c.5 | Nap log form | ✅ Complete | `teacher/InfantLogs.tsx` → `NapForm` | `POST /api/infant-logs` | `infant_logs` | Duration in minutes → stored as start/end timestamps |
| 3c.6 | Health / wellness log form | ✅ Complete | `teacher/InfantLogs.tsx` → `HealthForm` | `POST /api/infant-logs` | `infant_logs` | Temperature + notes |
| 3c.7 | Today's logs card list | ✅ Complete | `teacher/InfantLogs.tsx` → `LogCard` | `GET /api/infant-logs/classroom/:classroomId` | `infant_logs` | Grouped by type with color coding |

**Pending / Not Started:**
- [ ] **3c.A** Edit / delete an infant log entry
- [ ] **3c.B** Historical log view (past dates)

---

### 3d — Activity (Teacher Profile + Posts)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 3d.1 | Teacher profile card | ✅ Complete | `teacher/Activity.tsx` → `TeacherProfileCard` | `GET /api/staff` | `staff` | Name, role, classroom, hire date |
| 3d.2 | Weekly hours bar chart (teacher self-view) | ✅ Complete | `teacher/Activity.tsx` → `HoursSection` | `GET /api/staff/:id/hours` | `clock_records` | Multi-week pagination |
| 3d.3 | Post activity / photo to classroom | ✅ Complete | `teacher/Activity.tsx` | `POST /api/activity`, `POST /api/activity-posts` | `activity_posts`, `activity_post_students` | Tags individual students |
| 3d.4 | Classroom activity feed | ✅ Complete | `teacher/Activity.tsx` → `PostCard` | `GET /api/activity/classroom/:classroomId` | `activity_posts`, `activity_post_students` | — |

---

### 3e — Messages (Teacher)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 3e.1 | Colleague (direct) conversations | ✅ Complete | `teacher/TeacherMessages.tsx` → `ColleagueDirectCard` | `GET /api/conversations` | `conversations`, `conversation_participants` | — |
| 3e.2 | Admin conversations | ✅ Complete | `teacher/TeacherMessages.tsx` → `ColleagueAdminCard` | `GET /api/conversations` | `conversations`, `conversation_participants` | — |
| 3e.3 | Initiate conversation with colleague | ✅ Complete | `teacher/TeacherMessages.tsx` → `InitiateColleagueCard` | `POST /api/conversations` | `conversations`, `conversation_participants` | — |
| 3e.4 | Initiate conversation with admin | ✅ Complete (`elevated_teacher` only) | `teacher/TeacherMessages.tsx` | `POST /api/conversations` | `conversations`, `conversation_participants` | Gated by `isElevatedTeacher` flag |
| 3e.5 | Full conversation view + reply | ✅ Complete | `teacher/TeacherMessages.tsx` → `ConversationView` | `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/messages`, `PATCH /api/conversations/:id/read` | `conversation_messages` | — |

---

## 4 · Parent

> **Entry pages:** `artifacts/brillo/src/pages/parent/`

### 4a — Feed

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 4a.1 | Today's announcements | ✅ Complete | `parent/Feed.tsx` | `GET /api/announcements` | `announcements` | School-wide and classroom-targeted |
| 4a.2 | Infant log highlights | ✅ Complete | `parent/Feed.tsx` → `InfantLogCard` | `GET /api/students/:id/infant-logs` | `infant_logs` | Summary cards (nap duration, feeding, diaper, etc.) |
| 4a.3 | Activity / photo posts | ✅ Complete | `parent/Feed.tsx` → `ActivityCard` | `GET /api/students/:id/activity` | `activity_posts` | Latest posts from classroom |

**Pending / Not Started:**
- [ ] **4a.A** Real-time feed refresh / push notification
- [ ] **4a.B** Multi-child feed interleaving (currently per-child)

---

### 4b — Activity

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 4b.1 | Per-child activity post feed | ✅ Complete | `parent/Activity.tsx` | `GET /api/students/:id/activity` | `activity_posts`, `activity_post_students` | Child filter tabs |
| 4b.2 | Date-grouped layout | ✅ Complete | `parent/Activity.tsx` → `groupByDate` | — | — | Groups posts by "Today / Yesterday / [date]" |
| 4b.3 | Photo lightbox modal | ✅ Complete | `parent/Activity.tsx` → `PhotoModal` | — | — | Prev/next navigation |

---

### 4c — Billing (Parent)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 4c.1 | Plan summary cards (per child) | ✅ Complete | `parent/Billing.tsx` → `PlanSummaryCard` | `GET /api/parents/:parentId/billing-summary` | `student_billing_plans`, `billing_plans`, `invoices` | Shows snapshotted plan name + rate + next due |
| 4c.2 | Invoice list (all statuses) | ✅ Complete | `parent/Billing.tsx` → `InvoiceCard` | `GET /api/students/:id/invoices` | `invoices` | Status badges + due date |
| 4c.3 | Invoice detail sheet with line items | ✅ Complete | `parent/Billing.tsx` → `InvoiceDetailSheet` | `GET /api/invoices/:id/line-items` | `invoice_line_items` | Payment reference from school settings |

**Pending / Not Started:**
- [ ] **4c.A** Online payment integration (Stripe / external)
- [ ] **4c.B** Payment history / receipt download

---

### 4d — Documents (Parent)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 4d.1 | Child document list with status | ✅ Complete | `parent/Documents.tsx` | `GET /api/students/:id/documents` | `documents` | Valid / Expiring Soon / Expired |
| 4d.2 | Upload new document (sheet) | ✅ Complete | `parent/Documents.tsx` → `UploadDocumentSheet` | `POST /api/students/:id/documents` | `documents` | Type: immunization, enrollment, physical, photo release, emergency, other |

**Pending / Not Started:**
- [ ] **4d.A** Download / view uploaded document file
- [ ] **4d.B** Delete / replace document

---

### 4e — Messages (Parent)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 4e.1 | Teacher conversation list | ✅ Complete | `parent/Messages.tsx` → `TeacherConvCard` | `GET /api/conversations` | `conversations`, `conversation_participants` | Per-classroom teacher contacts |
| 4e.2 | Admin conversation list | ✅ Complete | `parent/Messages.tsx` → `AdminConvCard` | `GET /api/conversations` | `conversations`, `conversation_participants` | — |
| 4e.3 | Initiate admin conversation | ✅ Complete | `parent/Messages.tsx` → `InitiateAdminCard` | `POST /api/conversations` | `conversations`, `conversation_participants` | Shows pending state if no reply yet |
| 4e.4 | Full conversation view + reply | ✅ Complete | `parent/Messages.tsx` → `ConversationView` | `GET /api/conversations/:id/messages`, `POST /api/conversations/:id/messages`, `PATCH /api/conversations/:id/read` | `conversation_messages` | — |

---

### 4f — Profile (Parent)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 4f.1 | Child summary cards (DOB, classroom, age) | ✅ Complete | `parent/Profile.tsx` | `GET /api/parents/:parentId/students` | `students`, `classrooms` | — |
| 4f.2 | Child detail sheet | ✅ Complete | `parent/Profile.tsx` → `ChildDetailSheet` | `GET /api/students/:id/documents` | `students`, `documents` | Shows enrolled docs |
| 4f.3 | Add authorized pickup | ✅ Complete | `parent/Profile.tsx` → `AddPickupSheet` | `POST /api/students/:id/authorized-pickups` | `authorized_pickups` | Name + relationship |
| 4f.4 | View / manage authorized pickups | ✅ Complete | `parent/Profile.tsx` | `DELETE /api/authorized-pickups/:id` | `authorized_pickups` | — |
| 4f.5 | Upload child document (shortcut) | ✅ Complete | `parent/Profile.tsx` → `UploadDocumentSheet` | `POST /api/students/:id/documents` | `documents` | Same sheet as Documents page |

---

### 4g — Settings (Parent)

| # | Feature / Capability | Status | Frontend File | API Endpoint(s) | DB Table(s) | Notes |
|---|---|---|---|---|---|---|
| 4g.1 | Notification preference toggles | ✅ Complete | `parent/Settings.tsx` | `PATCH /api/parents/:parentId/notifications` | `parents` | Toggle rows with on/off state |

**Pending / Not Started:**
- [ ] **4g.A** Language preference (EN/ES) persisted to DB (currently session-only)
- [ ] **4g.B** Parent profile edit (name, phone, email)

---

## API Surface Summary

| Route File | Endpoints | Router |
|---|---|---|
| `students.ts` | GET/POST `/students`, GET `/students/:id`, POST `/students/:id/billing-plan`, POST/DELETE `/students/:id/parents`, POST/DELETE `/students/:id/authorized-pickups`, PATCH `/parents/:parentId/notifications`, GET `/parents`, GET `/parents/:parentId/students`, GET `/parents/:parentId/staff-contacts`, GET `/classroom/:classroomId/contacts` | `/api` |
| `billing.ts` | GET/POST `/billing-plans`, PATCH `/billing-plans/:id`, GET/POST `/fee-plans`, GET/POST `/invoices`, PATCH `/invoices/:id`, GET `/invoices/:id/line-items`, GET `/students/:id/invoices`, GET `/parents/:parentId/billing-summary` | `/api` |
| `attendance.ts` | POST `/attendance/check-in`, POST `/attendance/check-out`, POST `/attendance/absence`, GET `/attendance/classroom/:classroomId`, GET `/attendance/student/:studentId`, GET `/attendance/today` | `/api` |
| `staff.ts` | GET/POST `/staff`, GET `/staff/:id/clock-records`, POST `/staff/:id/clock-in`, POST `/staff/:id/clock-out`, GET `/staff/:id/hours`, GET `/staff/:id/hours-summary`, GET `/staff/clock-records` | `/api` |
| `messages.ts` | GET `/messages/:userId`, POST `/messages`, GET `/messages/thread/:userId/:recipientId`, POST `/announcements`, GET `/announcements`, GET `/admin/students`, GET `/admin/families`, GET `/parents/:id/students` | `/api` |
| `conversations.ts` | GET/POST `/conversations`, GET/POST `/conversations/:id/messages`, PATCH `/conversations/:id/read` | `/api` |
| `activity.ts` | GET `/students/:id/activity`, GET `/activity`, GET `/activity/classroom/:classroomId`, POST `/activity`, POST `/activity-posts`, GET/POST `/infant-logs`, GET `/infant-logs/:studentId`, GET `/students/:id/infant-logs`, GET `/infant-logs/classroom/:classroomId` | `/api` |
| `documents.ts` | GET `/documents`, GET/POST `/students/:id/documents` | `/api` |
| `school.ts` | GET/PATCH `/school/settings`, GET `/audit-log` | `/api` |
| `classrooms.ts` | GET `/classrooms` | `/api` |
| `dashboard.ts` | GET `/dashboard` | `/api` |
| `health.ts` | GET `/healthz` | `/api` |

---

## Database Schema Summary

| Table | Schema File | Purpose |
|---|---|---|
| `tenants` | `tenants.ts` | Top-level multi-tenant isolation |
| `schools` | `schools.ts` | School profile, settings (timezone, grace minutes, photo retention, payment ref) |
| `classrooms` | `classrooms.ts` | Classroom definitions per school |
| `students` | `students.ts` | Student records; `subsidy_flag`, DOB, enrollment date |
| `parents` | `parents.ts` | Parent / guardian records |
| `student_parents` | `parents.ts` | Junction: students ↔ parents |
| `authorized_pickups` | `parents.ts` | Pickup people per student |
| `staff` | `staff.ts` | Staff members; role, classroom assignment |
| `clock_records` | `staff.ts` | Clock-in / clock-out records with timestamps |
| `attendance` | `attendance.ts` | Daily attendance per student; check-in / check-out timestamps |
| `billing_plans` | `billing.ts` | Template plans (name, rate_cents, cycle) — edits do NOT affect existing student snapshots |
| `fee_plans` | `billing.ts` | One-time or recurring fee templates |
| `student_billing_plans` | `billing.ts` | Student ↔ plan assignment; `snapshot_name`, `snapshot_rate_cents`, `snapshot_cycle` captured at assign time |
| `invoices` | `billing.ts` | Per-student invoices; status: `draft \| due \| paid \| overdue \| void` |
| `invoice_line_items` | `billing.ts` | Line items per invoice (tuition, fee, custom) |
| `messages` | `messages.ts` | Legacy direct messages |
| `announcements` | `messages.ts` | School-wide or classroom-targeted broadcast messages |
| `conversations` | `messages.ts` | Conversation threads (admin↔parent, teacher↔teacher, etc.) |
| `conversation_participants` | `messages.ts` | Participants per conversation |
| `conversation_messages` | `messages.ts` | Individual messages within a conversation thread |
| `documents` | `documents.ts` | Student documents with expiration date and type |
| `audit_log` | `documents.ts` | System audit trail |
| `activity_posts` | `activity.ts` | Classroom activity / photo posts |
| `activity_post_students` | `activity.ts` | Tags per post (which students are in the post) |
| `infant_logs` | `activity.ts` | Granular infant care logs (feeding, diaper, nap, health, photo, activity) |

---

## Global Pending Items (Cross-Persona)

| # | Item | Priority | Affects |
|---|---|---|---|
| G.1 | Real-time messaging (WebSocket / SSE) — currently polling | High | Admin, Teacher, Parent |
| G.2 | File object storage (upload / download actual files) | High | Admin, Parent (Documents) |
| G.3 | Authentication & session management (login screen, JWT/session) | High | All personas |
| G.4 | Role-based access control enforcement on API routes | High | All personas |
| G.5 | Push / email notifications | Medium | Parent, Teacher |
| G.6 | Audit log viewer (frontend page for Super Admin) | Medium | Super Admin |
| G.7 | Language preference persisted to DB | Low | Parent, Teacher |
| G.8 | Tenant management UI (create/switch schools) | Low | Super Admin |
| G.9 | Bulk invoice generation | Medium | Admin |
| G.10 | Payment integration (Stripe or similar) | Medium | Parent |
| G.11 | Student edit / archive / withdraw workflow | Medium | Admin |
| G.12 | Historical attendance calendar view | Low | Teacher, Admin |
| G.13 | Payroll hours export (CSV/PDF) | Low | Admin |
