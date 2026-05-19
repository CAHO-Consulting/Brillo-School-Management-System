# Improvements

Refactoring roadmap for Brillo. Each file describes the problem, current state, and proposed approach.

| # | Area | Priority | Depends On |
|---|------|----------|------------|
| [01](01-authentication.md) | Authentication | Critical | — |
| [02](02-hardcoded-ids.md) | Replace hardcoded IDs with session context | High | #01 |
| [03](03-openapi-schema-gaps.md) | Close OpenAPI schema gaps | Medium | — |
| [04](04-database-migrations.md) | Database migrations | Medium | — |
| [05](05-api-error-handling.md) | Consistent API error handling | Medium | — |
| [06](06-test-coverage.md) | Test coverage | Medium | #04, #05 |
