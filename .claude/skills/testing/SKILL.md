---
name: testing
description: Create and maintain tests for the Manga Online backend, especially HTTP end-to-end tests.
---

# Backend Testing

- Inspect the existing test configuration, neighboring tests, helpers, and the relevant testing guide before writing tests. Follow the project's established Jest conventions.
- For end-to-end tests, exercise the real Express application through `supertest`; do not mock the route-to-database path. Keep the behavior under test on the HTTP side.
- Put feature tests in `src/e2e/<feature>/` and name them `<feature>.e2e.spec.ts`. Put reusable steps in `src/e2e/helpers/{feature}.helpers.ts`.
- Read seeded IDs, names, and counts from `src/seed/e2e/seed.constants.ts`; never hardcode seed values. Treat seeded rows as shared, read-only fixtures. Create separate rows for anything a test modifies or deletes.
- Every test-created row must register cleanup (`trackCreated`, `onCleanup`, or a helper that does so). Use `afterEach(runCleanups)` and register cleanup immediately after creation, before assertions. Keep test data unique and tests independent of execution order.
- Use seeded users for ordinary role/permission cases. Create a dedicated user for tests that change sessions, refresh tokens, lockout state, passwords, e-mail, or usernames.
- Use repositories/services only to arrange test state or inspect persisted results. Use HTTP requests to trigger the behavior being tested.
- Assert side effects and persistence where relevant; a rejected status alone does not prove that nothing changed. Check row counts or re-read affected records. Verify sensitive values are not exposed.
- For mail-related tests, use `waitForMailJob` and match both the recipient and template. Clear the mail queue only in tests that read it; do not use fixed sleeps when an observable condition can be awaited.
- Keep E2E environment isolation intact: `.env.e2e` must target the dedicated E2E PostgreSQL and Redis services. Never point it at development or production. Do not run `e2e:reset` from a test.
- Run E2E files serially as configured (`--runInBand`). Preserve the environment-loading order: `.env.e2e` must load before importing the application/ORM module.
- If adding a long-lived application resource, close it in `src/e2e/setup/testLifecycle.ts` so Jest can exit.
- When a test needs a new seeded permission, update `PERMISSION_ACTIONS` in `seed.constants.ts` and run `npm run e2e:prepare`; reseeding alone does not update existing permission IDs.
- Consult `docs/end-to-end-testing.md` for the exact lifecycle, helpers, seed data, commands, and troubleshooting. Consult `docs/testing.md` for shared Jest configuration and unit-test conventions.
