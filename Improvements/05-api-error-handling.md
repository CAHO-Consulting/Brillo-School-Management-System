# Consistent API Error Handling

## Problem

API routes return inconsistent error shapes. The frontend cannot reliably distinguish error types (validation vs not found vs server error), and there is no global error middleware to catch unhandled exceptions.

## Current State

- Routes throw or return errors ad hoc — no standard error shape
- Frontend `onError` callbacks in TanStack mutations receive an `Error` object but cannot inspect the status code or structured error body
- Express 5 has built-in async error propagation (no need for `try/catch` in every route), but this is not being used consistently
- No global error handler registered in `artifacts/api-server/src/index.ts`

## Proposed Approach

### 1. Define a standard error response shape

```ts
// lib/api-zod/src/errors.ts
export interface ApiError {
  error: string;   // machine-readable code, e.g. "NOT_FOUND"
  message: string; // human-readable
  status: number;
}
```

### 2. Create a typed `AppError` class

```ts
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}
```

### 3. Register a global error handler in Express

```ts
// artifacts/api-server/src/middleware/errorHandler.ts
app.use((err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.code, message: err.message, status: err.status });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "VALIDATION_ERROR", message: err.message, status: 400 });
  }
  // Unhandled — log and return 500
  logger.error(err);
  res.status(500).json({ error: "INTERNAL_ERROR", message: "Internal server error", status: 500 });
});
```

### 4. Update the generated API client / frontend mutations

Use the standard error shape in `onError` to show typed error messages to the user.

## Scope

Medium. The global handler is small. The bigger effort is auditing each route to throw `AppError` consistently instead of ad hoc responses.

## Dependencies

None — can be done independently. Low risk, high value for debugging.
