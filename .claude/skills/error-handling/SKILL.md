---
name: error-handling
description: Follow the backend's AppError and centralized Express error-handling conventions.
---

# Error Handling

- Consult `docs/error-handling.md` for the full error mapping and response behavior.
- Throw `AppError` for expected operational failures. Do not build HTTP error responses inside services or controllers.
- Use 4xx for request, validation, missing-resource, and permission problems; use 5xx for server-side failures.
- In controller handlers, forward errors through the established `next` / `catchAsync` pattern. In services and helpers, throw errors.
- Keep async handlers wrapped with the project's `catchAsync` convention; do not swallow errors in local catch blocks.
- Preserve the global error handler as the single response translation point. Register 404 middleware after routes and the global error handler last.
- Unexpected errors must not expose internal details in production.
- When adding database constraints or Prisma error mappings, update the existing adapter error helpers and relevant tests/docs.
- The documented global mapping is Prisma-specific. Do not assume TypeORM errors are translated equivalently; inspect the implementation before extending it.
- Never expose stack traces, SQL, credentials, tokens, or internal exception details in production responses.
