---
name: architecture
description: Apply the Manga Online backend's layered architecture and ORM-independent repository design.
---

# Backend Architecture

- Follow the documented flow: Routes → Middleware → Controllers → Services → Repository Contracts → ORM Adapters → Database.
- Keep HTTP concerns in routes/controllers/middleware; business rules and use cases in services; persistence in repositories/adapters.
- Services depend on ORM-agnostic contracts from `src/core/ports/`, never directly on Prisma or TypeORM APIs.
- Keep ORM-specific behavior inside `src/adapters/<orm>/`; do not leak ORM-specific types or query objects into core business code.
- Preserve route middleware order: authentication/authorization, DTO validation, query parsing (filters/pagination/sorting), then controller handler, as required by the endpoint.
- Controllers handle request extraction, service invocation, and response formatting. Put business decisions in services.
- Inspect the feature and neighboring implementations before changing architecture. Consult `docs/architecture.md` and the relevant detailed feature guide.
- Do not add layers, ports, abstractions, or ORM dependencies without a demonstrated requirement.
