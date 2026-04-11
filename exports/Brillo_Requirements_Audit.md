# Brillo — Requirements Audit

**Project**: Brillo (Sunrise Montessori School Management System)
**Date**: April 11, 2026
**Status**: In Progress

---

## Requirements Met

### Database Schema — COMPLETE
All 21 tables with every column from the PRD are implemented, including `subsidy_flag` on students, notification preferences on parents, `photo_expires_at` on activity posts, and all infant log fields (`sleep_position`, `nap_start`, `nap_end`, `feeding_type`, `diaper_type`, `health_note`).

### API Endpoints — COMPLETE
All 31 PRD-specified endpoints are built and working, plus several additional helper endpoints.

### Seed Data — COMPLETE
School, 4 classrooms, 8 students, 16 parents, 6 staff, billing plans, fee plans, attendance records, infant logs, activity posts, messages, announcements, clock records, and documents are all seeded.

### Design System — PARTIAL
| Item | Status |
|---|---|
| Warm cream/terracotta/sage color palette | Done |
| DM Sans + Fraunces fonts | Done |
| iOS-inspired cards, rounded corners, bottom tab navigation | Done |
| Status badges with consistent colors | Done |
| Skeleton loaders on most views | Done |
| Empty states on most list views | Done |
| Dollar amounts formatted as $X,XXX.XX | Done |
| Times in 12-hour AM/PM format | Done |
| Floating action buttons (FABs) | Pending |
| iOS-style form inputs with floating labels | Pending |
| Draggable bottom sheets with drag handle | Pending |
| Inline SVG empty state illustrations (warm-toned) | Pending |

### Role Switcher — MOSTLY COMPLETE
| Item | Status |
|---|---|
| "Brillo" wordmark left-aligned | Done |
| 5-role dropdown right-aligned | Done |
| Switching roles immediately re-renders the app | Done |
| Role persists in localStorage | Pending |

### Functional Rules
| Rule | Status |
|---|---|
| Photo privacy: parent feed returns only their child's posts | Done |
| Audit logging: clock record edits write to audit_log | Done |
| Document expiration alerts on admin dashboard | Done |
| Late pickup fee auto-creation on checkout | Pending |
| Photo expiration cleanup job (setInterval) | Pending |
| Elevated Teacher message scope validation | Pending |

---

## Requirements Still Pending

### Parent View

| # | Requirement | Status |
|---|---|---|
| 1 | Tab structure should be Home · Activity · Billing · Profile (currently Feed · Messages · Billing · Documents) | Pending |
| 2 | Child selector pills at top of Home for multi-child parents | Pending |
| 3 | Check-in / Check-out card with status badge, drop-off/pickup bottom sheets, authorized pickup list | Pending |
| 4 | Absence reason logger banner ("Log today's absence") with reason bottom sheet | Pending |
| 5 | Activity tab as a separate chronological photo/activity feed with full-screen photo modal | Pending |
| 6 | Billing plan summary card showing plan name, amount, next due date | Pending |
| 7 | Invoice detail modal with line items, total, due date, payment reference | Pending |
| 8 | Document upload button on billing tab | Pending |
| 9 | Profile tab with child info, linked parents, authorized pickups, notification toggles | Pending |

### Teacher View

| # | Requirement | Status |
|---|---|---|
| 10 | Tab structure should be My Room · Log · Hours · Profile (currently Attendance · InfantLogs · Activity · Clock) | Pending |
| 11 | My Room tab combining teacher clock-in/out + student attendance list in one screen | Pending |
| 12 | Log tab with quick-action buttons (Post Photo, Post Activity, Log Feeding, Log Diaper, Log Nap, Health Check) all in one screen | Pending |
| 13 | Post Photo flow — select students, upload photo, optional caption | Pending |
| 14 | Log Nap flow — start time, end time, sleep position selector | Pending |
| 15 | Log Diaper flow — type selector (Wet/BM/Both) + optional notes | Partial |
| 16 | Hours tab with weekly total, daily breakdown bar chart, previous 4 weeks summary | Pending |
| 17 | Profile tab — teacher name, role, classroom, contact info | Pending |

### Elevated Teacher View

| # | Requirement | Status |
|---|---|---|
| 18 | Messages compose new thread with student/parent selector filtered to their classroom | Pending |
| 19 | Unread badge on Messages tab icon | Pending |

### Administrator View

| # | Requirement | Status |
|---|---|---|
| 20 | Messages tab should be 5th tab with sub-tabs (Families / Staff / Announcements) — currently replaced by Documents | Pending |
| 21 | Dashboard sparkline on checked-in count | Pending |
| 22 | Student profile should have tabbed sub-views (Info · Billing · Documents · Activity) with editable authorized pickups | Partial |
| 23 | Add Student FAB (floating action button) with full form | Pending |
| 24 | Add Parent flow within student profile | Pending |
| 25 | Staff profile with editable role, clock record table with inline edit, weekly hours summary | Partial |
| 26 | Add Staff button with full form | Pending |
| 27 | Billing Plans management (list + add plan form) in Admin Billing | Pending |
| 28 | Fee Plans management (list + add fee form) in Admin Billing | Pending |
| 29 | Generate Invoice flow — select student + plan, create invoice with line items | Pending |
| 30 | CSV export for billing history | Pending |
| 31 | School Payment Settings field in billing | Pending |

### Super Admin View

| # | Requirement | Status |
|---|---|---|
| 32 | Audit log panel in School Settings showing who changed what, when, old/new values | Pending |

### Functional Rules

| # | Requirement | Status |
|---|---|---|
| 33 | Late pickup fee — auto-create invoice line item when checkout exceeds grace period | Pending |
| 34 | Photo expiration cleanup — setInterval job to delete expired photos | Pending |
| 35 | Elevated Teacher scope validation — messages restricted to their classroom's parents only | Pending |

### UX Polish

| # | Requirement | Status |
|---|---|---|
| 36 | Role persists in localStorage | Pending |
| 37 | Inline form validation with friendly error messages | Pending |
| 38 | Confirmation bottom sheets before destructive actions | Pending |
| 39 | Pull-to-refresh or manual refresh button on all lists | Pending |
| 40 | Draggable bottom sheets with drag handle | Pending |
| 41 | Floating action buttons (FABs) | Pending |
| 42 | iOS-style form inputs with floating labels | Pending |
| 43 | Inline SVG empty state illustrations (warm-toned) | Pending |
| 44 | File/photo upload via multer | Pending |

---

## Summary

| Category | Done | Partial | Pending | Total |
|---|---|---|---|---|
| Database Schema | 21 tables | 0 | 0 | 21 |
| API Endpoints | 31 | 0 | 0 | 31 |
| Seed Data | Complete | — | — | — |
| Design System | 8 | 0 | 4 | 12 |
| Role Switcher | 3 | 0 | 1 | 4 |
| Functional Rules | 3 | 0 | 3 | 6 |
| Parent View | 0 | 0 | 9 | 9 |
| Teacher View | 0 | 1 | 7 | 8 |
| Elevated Teacher View | 0 | 0 | 2 | 2 |
| Administrator View | 0 | 2 | 10 | 12 |
| Super Admin View | 0 | 0 | 1 | 1 |
| UX Polish | 0 | 0 | 9 | 9 |

**Overall**: Backend is complete (schema + API + seed). Frontend views exist but need significant restructuring and feature additions to match the PRD. ~44 pending items remain, primarily in the frontend UI layer and business logic rules.
