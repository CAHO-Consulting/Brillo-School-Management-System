# Replace Hardcoded IDs with Session Context

## Problem

User identity values are hardcoded as constants in frontend page files. This means every user sees the same data regardless of who is logged in.

## Current State

Hardcoded constants found across `artifacts/brillo/src/pages/`:

| File | Constants |
|------|-----------|
| `parent/Feed.tsx` | `PARENT_ID = 1` |
| `parent/Documents.tsx` | `PARENT_ID = 1`, `STUDENT_ID = 1` |
| `parent/Profile.tsx` | `PARENT_ID = 1`, `STUDENT_ID = 1` |
| `parent/Settings.tsx` | `PARENT_ID = 1`, `STUDENT_ID = 1` |
| `teacher/Attendance.tsx` | `CLASSROOM_IDS`, `STAFF_IDS` (role-keyed lookup) |
| `teacher/Activity.tsx` | `CLASSROOM_IDS`, `STAFF_IDS` (role-keyed lookup) |
| `teacher/InfantLogs.tsx` | `CLASSROOM_ID = 1`, `STAFF_ID = 1` |
| `teacher/Clock.tsx` | `STAFF_ID = 1` |

## Proposed Approach

1. **Extend the auth session payload** to include the user's linked entity IDs:
   - Parents: `parentId`, array of `studentIds`
   - Teachers: `staffId`, `classroomId`
   - Admins: `staffId`, `schoolId`

2. **Expose via a `useSession()` hook** (or extend `useRole()`):
   ```ts
   const { staffId, classroomId } = useSession();
   ```

3. **Replace all hardcoded constants** in page files with hook values.

4. **Validate on the API side** that the authenticated user is authorized to access the requested resource (e.g., a parent can only fetch their own students).

## Scope

Medium. Mechanical substitution once auth is in place. The role-keyed lookup maps (`CLASSROOM_IDS`, `STAFF_IDS`) are already a step toward dynamic values — they just need to read from the session instead of a static map.

## Dependencies

- [01-authentication.md](01-authentication.md) must be complete first
