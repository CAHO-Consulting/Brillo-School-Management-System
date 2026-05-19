# Database Migrations

## Problem

The project uses `drizzle-kit push` to sync the schema directly to the database. This is destructive in production — it can drop columns or tables to match the schema without a recovery path. There is no migration history.

## Current State

- Schema defined in `lib/db/src/schema/`
- `lib/db/package.json` scripts:
  - `push` — runs `drizzle-kit push` (direct sync, no migration files)
  - `push-force` — same with `--force` flag
- No `migrations/` directory exists anywhere in the repo

## Proposed Approach

1. **Switch to migration-based workflow** using `drizzle-kit generate`:
   ```bash
   # Generate a migration file from the current schema diff
   pnpm --filter @workspace/db run generate

   # Apply pending migrations
   pnpm --filter @workspace/db run migrate
   ```

2. **Add scripts to `lib/db/package.json`:**
   ```json
   {
     "generate": "drizzle-kit generate",
     "migrate": "drizzle-kit migrate",
     "studio": "drizzle-kit studio"
   }
   ```

3. **Generate the initial migration** from the current schema state (baseline snapshot).

4. **Update the Dockerfile and docker-compose** to run migrations on startup instead of push:
   ```dockerfile
   CMD ["sh", "-c", "pnpm --filter @workspace/db run migrate && pnpm --filter @workspace/api-server run start"]
   ```

5. **Keep `push` for local dev only** — fast iteration without migration overhead. Document this clearly.

## Scope

Medium. Generating the initial migration is the tricky part — it must match the current DB state exactly to avoid phantom diffs. Test on a fresh DB before committing.

## Dependencies

None — can be done independently.

## Risk

Low once the initial baseline migration is verified. The main risk is the baseline migration diverging from an existing production DB if one exists.
