# Brillo — School Management System

Full-stack school management system for Sunrise Montessori. pnpm monorepo: React frontend, Express 5 API, PostgreSQL via Drizzle ORM.

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)

## Getting Started

```bash
# Start all services (PostgreSQL, API on :8080, frontend on :5173)
docker compose up

# Seed the database with demo data
curl http://localhost:8080/api/seed
```

Open http://localhost:5173

Source code is mounted into the containers — edits hot-reload without restarting.

## Demo Personas

After seeding, use the role switcher in the app:

| Role | Name |
|------|------|
| Parent | Isabella |
| Teacher | Elena |
| Lead Teacher | Priya |
| Admin | Diana |
| Super Admin | Sam |

## Common Commands

```bash
pnpm run typecheck                          # TypeScript check across all packages
pnpm --filter @workspace/db run push        # Push Drizzle schema to DB
pnpm --filter @workspace/api-spec run codegen  # Regenerate React Query hooks from OpenAPI spec
```

## Project Structure

```
artifacts/
  api-server/   # Express 5 REST API
  brillo/       # React 19 + Vite frontend
lib/
  db/           # Drizzle ORM schema + DB client
  api-zod/      # Zod validation schemas
  api-spec/     # OpenAPI YAML spec + orval config
  api-client-react/  # Generated React Query hooks (do not hand-edit)
scripts/        # Seed and utility scripts
```
