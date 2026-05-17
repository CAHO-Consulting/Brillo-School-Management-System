# Brillo — Sunrise Montessori School Management System

## Overview

Full-stack Montessori school management app for Sunrise Montessori, Austin TX. Built as a pnpm monorepo with TypeScript.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (v4), drizzle-zod
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui
- **State**: TanStack Query (react-query)
- **Routing**: Wouter
- **Toasts**: shadcn useToast hook (`import { toast } from "@/hooks/use-toast"`)
- **Build**: esbuild (CJS bundle)

## App Architecture

### Artifacts
- `artifacts/api-server` — Express REST API on port 8080 (proxied to port 80 at `/api/`)
- `artifacts/brillo` — React + Vite frontend on port 24690 (proxied to port 80 at `/`)

### Shared Libraries
- `lib/db` — Drizzle ORM schema + DB client (used by api-server)
- `lib/api-client-react` — React Query hooks + TypeScript types generated from OpenAPI spec (used by brillo frontend); contains `openapi.yaml` and `orval.config.ts` for future codegen (`pnpm --filter @workspace/api-client-react run codegen`)

### API Server Schemas
- `artifacts/api-server/src/lib/schemas.ts` — Zod validation schemas for request/response bodies (local to api-server, not a shared lib)

### Responsive Layout
- **Desktop** (≥768px): Full-width layout with sidebar navigation, top header with page title, no bottom nav
- **Mobile** (<768px): Centered 430px-max container with bottom nav, mobile header with brillo branding
- Hook: `useIsDesktop()` in `src/hooks/useMediaQuery.ts`
- Components: `Shell` (responsive wrapper), `Sidebar` (desktop nav), `BottomNav` (mobile nav)
- All pages use `md:px-6 md:py-6` responsive padding and `max-w-*` content constraints

### Design System
- Fonts: Fraunces (serif brand), DM Sans (body)
- Colors: iOS-style light gray bg (`240 6% 97%`), white cards, terracotta primary (`16 80% 46%`), sage green (`152 45% 40%`)
- Mobile-first layout (~390px), iOS-inspired cards/nav
- **Custom Components**:
  - `FAB.tsx` — Floating action button with optional label (terracotta pill, fixed bottom-right)
  - `FloatingInput.tsx` — iOS-style floating label input, textarea, and select
  - `BottomSheet.tsx` — Vaul-based draggable bottom sheet with drag handle + X close
  - `EmptyState.tsx` — Inline SVG illustrations (terracotta/sage/amber) for 8 empty state types
- Section headers use bold terracotta uppercase text
- Role switcher navigates to `/` on role change to prevent cross-role 404s

## Persona / Demo IDs (after seed)

After `TRUNCATE ... RESTART IDENTITY CASCADE`, IDs reset to:

| Persona | Name | ID | Notes |
|---|---|---|---|
| Parent | Isabella Martinez | parentId=1, studentId=1 | Luna Martinez's mom |
| Teacher | Elena Voss | staffId=1, classroomId=1 | Infant I |
| Lead Teacher | Priya Sharma | staffId=3, classroomId=3 | Toddler |
| Admin | Diana Walsh | staffId=5 | Administrator |
| Super Admin | Sam Torres | staffId=6 | Super Admin |

**Classrooms**: Infant I=1, Infant II=2, Toddler=3, Primary=4
**Students**: Luna=1, Mateo=2, Sofia=3, Oliver=4, Daria=5, Finn=6, Amara=7, Noah=8

## Role-Based Views

| Role | Pages |
|---|---|
| Parent | Feed, Messages, Billing, Documents |
| Teacher | Attendance, InfantLogs, Activity, Clock |
| Lead Teacher | Attendance, InfantLogs, Activity, Messages, Clock |
| Admin | Dashboard, Students, Staff, Billing, Documents |
| Super Admin | Dashboard, Students, Staff, Billing, Settings |

## Key API Routes

- `GET /api/seed` — Truncate + reseed with demo data (IDs reset from 1)
- `GET /api/classrooms` — All classrooms with occupancy
- `GET /api/students?classroomId=X` — Students by classroom
- `GET /api/attendance/classroom/:classroomId?date=YYYY-MM-DD`
- `POST /api/attendance/check-in` — `{ studentId, dropOffPerson }`
- `POST /api/attendance/check-out` — `{ studentId, pickupPerson, pickupAuthorized }`
- `GET /api/activity?studentId=X` or `/api/activity/classroom/:classroomId`
- `GET /api/infant-logs/:studentId` or `/api/infant-logs/classroom/:classroomId`
- `POST /api/infant-logs`
- `GET /api/invoices?parentId=X&studentId=Y&status=Z`
- `GET /api/messages/:userId?userType=parent|staff`
- `GET /api/messages/thread/:userId/:recipientId?userType=X`
- `GET /api/staff` — All staff with clock-in status
- `GET /api/staff/:id/hours-summary?startDate=X&endDate=Y`
- `GET /api/staff/:id/clock-records?weeks=N`
- `GET /api/staff/clock-records?date=YYYY-MM-DD` — All staff for a date
- `POST /api/staff/:id/clock-in` / `POST /api/staff/:id/clock-out`
- `GET /api/dashboard` — Admin dashboard stats
- `GET /api/documents?studentId=X`
- `GET /api/announcements`

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## i18n Rule

**Every UI label must have both English and Spanish translations.**
- All text visible to users must use `t("key")` from `useI18n()` — never hardcode strings
- When adding new keys, always add them to **both** `src/locales/en.json` and `src/locales/es.json` in the same commit
- Key naming: `section.label` (e.g. `activity_feed.empty`, `absence.reason_sick`)
- Template vars use `{varName}` syntax: `t("key", { name: "Luna" })`

## Functional Rules

- **Photo privacy**: Parent feed only returns posts tagged with their child
- **Audit logging**: Clock record edits write to `audit_log` table
- **Document expiration alerts**: Admin dashboard shows expiring/expired documents
- **Late pickup fee auto-creation**: Checkout compares time against `closingHour` + `latePickupGraceMinutes`; creates invoice with "Late Pickup Fee" line item if late; idempotent (max one fee per student per day)
- **Photo expiration cleanup job**: `setInterval` runs every hour on server startup; nulls out `photoUrl` on activity posts where `photoExpiresAt < now()`
- **Elevated teacher message scope**: `POST /messages` validates elevated teachers can only message parents whose children are in their assigned classroom; returns 403 if out-of-scope or no classroom assignment

## Important Notes

- No auth — role switcher in header dropdown only
- Toast system: `import { toast } from "@/hooks/use-toast"` with `toast({ title: "..." })` or `toast({ title: "...", variant: "destructive" })`
- API server runs at port 8080, proxied to port 80 at `/api/`
- After any API changes: run `cd artifacts/api-server && pnpm run build`, then restart the "artifacts/api-server: API Server" workflow, then call `/api/seed`
- Seed uses TRUNCATE RESTART IDENTITY CASCADE to reset all IDs to 1 on every seed
- `closingHour` in schools table controls late fee cutoff (default 18 = 6 PM, validated 0-23)
