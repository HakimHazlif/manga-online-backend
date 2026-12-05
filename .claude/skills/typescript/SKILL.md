---
name: typescript
description: Type-safe TypeScript implementation standards for the Manga Online backend.
---

# TypeScript Standards

- Follow the repository's TypeScript configuration and established conventions.
- Never use `any`; prefer concrete types, generics, `unknown`, and type narrowing.
- Avoid `as`, non-null assertions, and unsafe casts unless justified and no safe alternative is practical.
- Do not suppress errors with `@ts-ignore`, `@ts-nocheck`, or equivalent directives.
- Preserve public contracts and accurately model optional, nullable, and union values.
- Reuse project types and ORM-agnostic contracts; do not duplicate types or leak ORM-specific types across architectural boundaries.
- Avoid unnecessary generic parameters, overloads, abstractions, and complex conditional types.
- Fix type errors at their source; do not weaken types to make code compile.
