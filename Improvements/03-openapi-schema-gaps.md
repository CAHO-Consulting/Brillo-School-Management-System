# Close OpenAPI Schema Gaps

## Problem

The API returns fields that are not documented in the OpenAPI spec. To work around this, local intersection extension types were created in the frontend. These types will drift from reality and obscure the contract between API and frontend.

## Current State

Six local extension types exist in `artifacts/brillo/src/pages/`, each with the comment `// Fields returned by API but not yet documented in the OpenAPI spec`:

| File | Extension Type | Missing Fields |
|------|---------------|----------------|
| `teacher/Attendance.tsx` | `AttendanceRecordView` | `firstName`, `lastName` |
| `parent/Feed.tsx` | `InfantLogView` | `feedAmount`, `mood`, `napDuration` |
| `parent/Feed.tsx` | `ActivityPostView` | `studentCount` |
| `teacher/InfantLogs.tsx` | `InfantLogView` | `feedAmount`, `feedType`, `diaperType`, `napDuration`, `notes`, `studentName` |
| `parent/Profile.tsx` | `AuthorizedPickupView` | `idFileName` |
| `admin/Students.tsx` | `AuthorizedPickupExtended` | `idFileName` |

## Proposed Approach

For each missing field:

1. **Verify the field is actually returned by the API** (check the route handler and Drizzle query in `artifacts/api-server/src/routes/`).

2. **Add the field to the OpenAPI YAML spec** (`lib/api-spec/src/openapi.yaml`).

3. **Run codegen** to regenerate the React Query hooks and schema types:
   ```bash
   pnpm --filter @workspace/api-spec run codegen
   ```

4. **Delete the local extension type** in the frontend page file and update imports.

5. **Run typecheck** to confirm no regressions:
   ```bash
   pnpm --filter @workspace/brillo run typecheck
   ```

## Scope

Small-to-medium. Each field is a localized change to the YAML spec. The risk is discovering the field name or type in the spec differs from what the API actually returns — that would require also fixing the API route or Drizzle query.

## Dependencies

None — can be done independently of auth work.
