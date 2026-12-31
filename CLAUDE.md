# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Brillo is a full-stack school management system for Sunrise Montessori. It is a pnpm monorepo with a React frontend, Express 5 REST API, and PostgreSQL via Drizzle ORM.

## Commands

### Development
```bash
# Start API server (port 8080)
pnpm --filter @workspace/api-server run dev

# Start frontend (port 24690)
pnpm --filter @workspace/brillo run dev
```

### Type Checking & Building
```bash
pnpm run typecheck          # Full TypeScript check across all packages
pnpm run build              # Typecheck + build all packages
pnpm --filter @workspace/api-server run typecheck
pnpm --filter @workspace/brillo run typecheck
```

### Database
```bash
pnpm --filter @workspace/db run push        # Push Drizzle schema to DB
pnpm --filter @workspace/db run push-force  # Force push
```

### Code Generation (API client)
```bash
pnpm --filter @workspace/api-client-react run codegen   # Regenerate React Query hooks from OpenAPI spec
```

### Tests & CI
```bash
pnpm run ci:checks                             # Typecheck, EN/ES key check, all tests. Run before opening a PR
pnpm --filter @workspace/brillo run test       # Frontend tests (Vitest + React Testing Library)
pnpm --filter @workspace/api-server run test   # API tests (Vitest)
```

Tests sit beside the code they cover (`*.test.ts`, `*.test.tsx`) and mock the database and network. CI (`.github/workflows/ci.yml`) also builds both apps, checks the generated client is current, and smoke-tests the API against a throwaway PostgreSQL.

`vite build` does not run directly on macOS (`pnpm-workspace.yaml` skips the Mac binaries). Use the Docker `web` container or CI.

## What to check by change type

- **Every change:** `pnpm run ci:checks`
- **Frontend:** add keys to both locale files; check the changed screen in both languages at phone and desktop width
- **API:** update `openapi.yaml`, run codegen, typecheck again; test invalid input; search the frontend for direct `fetch` calls to the changed route, since TypeScript does not check those
- **Database:** try the schema push on a throwaway database first; update the seed; check that existing rows survive new required columns. A rename can become drop + add and lose data, so never use `push-force` on real data

## Monorepo Structure

```
artifacts/          # Deployable apps
  api-server/       # Express 5 REST API
  brillo/           # React 19 + Vite frontend
lib/                # Shared packages
  db/               # Drizzle ORM schema + DB client
  api-client-react/ # OpenAPI spec, orval config, and generated React Query hooks (DO NOT hand-edit src/generated)
scripts/            # CI check scripts, post-merge hook
```

## Architecture

### Data Flow
1. `lib/db/` defines Drizzle schema (source of truth)
2. API routes validate requests with Zod schemas kept in each module (`src/modules/<module>/<module>.schemas.ts`)
3. `lib/api-client-react/openapi.yaml` holds the OpenAPI spec
4. Codegen runs Orval to generate `lib/api-client-react/src/generated/` (React Query hooks)
5. Frontend imports the generated hooks; some screens still call `fetch` directly

When adding a new API endpoint: update the OpenAPI spec, run codegen, then implement the route.

### API (artifacts/api-server)
- Express 5 with feature modules in `src/modules/` (routes, handlers, service), mounted in `src/routes/index.ts`
- No authentication middleware — role is a demo selector only
- Request validation in handlers, mostly via per-module Zod schemas
- Structured logging via Pino
- Seed endpoint: `GET /api/seed` (truncates all tables and reseeds with demo data)

### Frontend (artifacts/brillo)
- React 19 + Wouter (routing) + TanStack Query (server state)
- Pages organized by role: `src/pages/{parent,teacher,admin,superadmin}/`
- Role switching via `RoleProvider` context (no real auth)
- shadcn/ui components + Radix UI primitives + TailwindCSS v4
- Mobile-first design; `useIsDesktop()` hook for breakpoint (≥768px)
- Bottom nav on mobile, sidebar on desktop

### i18n
All UI text must have both English and Spanish translations. Add keys to both:
- `artifacts/brillo/src/locales/en.json`
- `artifacts/brillo/src/locales/es.json`

Use `useI18n()` hook: `const { t } = useI18n(); t("section.label")`

### Database
- PostgreSQL with Drizzle ORM — schema-first, no migration files
- Schema defined in `lib/db/src/schema/`
- Key tables: `students`, `staff`, `parents`, `classrooms`, `schools`, `attendance`, `activity`, `infant_logs`, `billing_plans`, `invoices`, `messages`, `documents`
- Use `drizzle-zod` to infer Zod schemas from Drizzle tables where appropriate

### Design System
- Brand fonts: Fraunces (headings), DM Sans (body)
- Primary color: terracotta `#E5604B`; secondary: sage green `#5B7B5A`
- iOS-style UI conventions: floating label inputs, bottom sheets via Vaul, FAB on mobile

## Environment Variables

Required:
- `DATABASE_URL` — PostgreSQL connection string
- `PORT` — API server port
- `NODE_ENV`
- `BASE_PATH` — Frontend base path (Vite)

## Demo Personas (after seed)

| Role | Name |
|------|------|
| Parent | Isabella |
| Teacher | Elena |
| Lead Teacher | Priya |
| Admin | Diana |
| Super Admin | Sam |
