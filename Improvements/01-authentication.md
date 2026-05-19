# Authentication

## Problem

No real authentication exists. Role selection is a UI demo switcher (`RoleProvider` context). Any user can switch to any role at will. There is no concept of identity, session, or authorization.

## Current State

- `artifacts/brillo/src/lib/role.tsx` — stores role in `localStorage`, exposes `useRole()` hook
- `artifacts/api-server/src/routes/` — no auth middleware on any route
- CLAUDE.md: "No authentication middleware — role is a demo selector only"

## Proposed Approach

1. **Choose an auth strategy.** Options:
   - Session-based (cookie + server session store) — simpler, good for server-rendered or SPA
   - JWT (access + refresh tokens) — stateless, works well with the existing REST API shape
   - Third-party provider (Auth0, Clerk, Supabase Auth) — fastest to ship, offloads complexity

2. **Add auth middleware to Express.**
   - Protect all `/api/*` routes except `/api/seed` and `/api/health`
   - Attach decoded identity (`userId`, `role`, `schoolId`) to `req.user`

3. **Update the frontend.**
   - Replace `RoleProvider` demo switcher with real login/logout flow
   - Store session token (cookie or `localStorage`) and attach to API requests
   - Add a login page and redirect unauthenticated users

4. **Seed demo accounts.**
   - Create one account per persona (Parent, Teacher, Lead Teacher, Admin, Super Admin)
   - Document credentials in README for local dev

## Scope

Large. Touches every route on the API and every page on the frontend. Should be done before any other refactor since hardcoded IDs (#2) and authorization rules both depend on identity.

## Dependencies

None — this is the first refactor.

## Unlocks

- [02-hardcoded-ids.md](02-hardcoded-ids.md)
