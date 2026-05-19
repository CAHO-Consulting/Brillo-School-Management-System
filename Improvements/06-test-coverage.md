# Test Coverage

## Problem

There are no tests. TypeScript is the only correctness mechanism, which catches type errors but not runtime logic errors, data shape mismatches between the API and DB, or regressions in business logic.

## Current State

From CLAUDE.md: "There are no tests. TypeScript is the primary correctness mechanism."

No test runner, no test files, no CI test step.

## Proposed Approach

### Priority 1 — API Integration Tests (highest value)

Test routes against a real database. These catch the class of bugs that mocked tests miss (schema mismatches, query errors, constraint violations).

**Recommended stack:** Vitest + a test database (Docker Compose service or `DATABASE_URL` pointing to a separate schema).

```ts
// Example: artifacts/api-server/src/routes/attendance.test.ts
it("POST /api/attendance/check-in creates a record", async () => {
  const res = await request(app).post("/api/attendance/check-in").send({
    studentId: 1, staffId: 1, dropOffPerson: "Parent"
  });
  expect(res.status).toBe(201);
  expect(res.body.checkInTime).toBeDefined();
});
```

**Setup:**
- Seed test DB before each test suite
- Truncate affected tables after each test
- Run via `pnpm --filter @workspace/api-server run test`

### Priority 2 — Business Logic Unit Tests

Pure functions in `lib/` that are worth testing in isolation:
- `lib/api-zod/` — Zod schema validation edge cases
- Date/time utilities in the API (clock-in/clock-out hour calculations)

### Priority 3 — Frontend Component Tests (lower priority)

React Testing Library for critical flows (attendance check-in, document upload). Lower priority because TanStack Query mocking adds complexity; integration tests on the API cover more ground per effort.

## Recommended Test DB Setup

Add a test DB service to `docker-compose.yml`:

```yaml
db-test:
  image: postgres:16
  environment:
    POSTGRES_DB: brillo_test
    POSTGRES_USER: brillo
    POSTGRES_PASSWORD: brillo
  ports:
    - "5433:5432"
```

Set `DATABASE_URL=postgresql://brillo:brillo@localhost:5433/brillo_test` in test environment.

## Scope

Large if done comprehensively. Start with the 5-10 most critical API routes (attendance, billing, auth once added). Expand incrementally.

## Dependencies

- [05-api-error-handling.md](05-api-error-handling.md) — consistent error shapes make assertions easier
- [04-database-migrations.md](04-database-migrations.md) — migrations enable reliable test DB setup/teardown
