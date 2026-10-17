# End-to-End Testing

## Table of Contents

- [Overview](#overview)
- [The Test Lifecycle](#the-test-lifecycle)
  - [Phase by Phase](#phase-by-phase)
  - [Why the Environment Is Loaded Twice](#why-the-environment-is-loaded-twice)
- [Preparing the Environment](#preparing-the-environment)
  - [The E2E Database](#the-e2e-database)
  - [Environment Variables](#environment-variables)
  - [Redis and the Mail Queue](#redis-and-the-mail-queue)
- [Directory Layout](#directory-layout)
- [Setup Files](#setup-files)
  - [`globalSetup.ts`](#globalsetupts)
  - [`assertE2eDatabase.ts`](#asserte2edatabasets)
  - [`loadEnv.ts`](#loadenvts)
  - [`testLifecycle.ts`](#testlifecyclets)
  - [`resetDatabase.ts`](#resetdatabasets)
  - [`waitForMailJob.ts`](#waitformailjobts)
  - [`reporter.ts`](#reporterts)
- [Helpers](#helpers)
- [Writing an E2E Test](#writing-an-e2e-test)
  - [Step by Step](#step-by-step)
  - [Skeleton](#skeleton)
  - [Patterns Used in the Existing Tests](#patterns-used-in-the-existing-tests)
- [Running E2E Tests](#running-e2e-tests)
- [Troubleshooting](#troubleshooting)
- [Rules of Thumb](#rules-of-thumb)
- [Summary](#summary)

## Overview

An e2e test sends a real HTTP request to the Express `app` (through **supertest**) and checks the response and, when needed, the database. Nothing between the route and the database is mocked:

```mermaid
graph LR
    A[Test file] -->|supertest| B[Express app]
    B --> C[Routes and middleware]
    C --> D[Controllers]
    D --> E[Services]
    E --> F[Repositories]
    F --> G[(PostgreSQL e2e)]
    E --> H[Mail queue]
    H --> I[(Redis)]
```

The tests use the **Prisma** adapter against an isolated PostgreSQL container, run with `NODE_ENV=e2e`, and execute one test file after the other (`--runInBand`) so that they never fight over the same database.

For the shared Jest configuration and unit tests see [Testing Guide](./testing.md).

## The Test Lifecycle

```mermaid
sequenceDiagram
    participant CLI as npm run test:e2e
    participant GS as globalSetup
    participant TF as Test file
    participant APP as Express app
    participant DB as PostgreSQL e2e
    participant Q as Redis and mail queue

    CLI->>GS: start Jest with NODE_ENV=e2e
    GS->>GS: load .env.e2e and assertE2eEnvironment
    GS->>DB: assertConnectedToE2eDatabase
    GS->>DB: prisma migrate deploy
    GS->>DB: seed roles and permissions
    loop every *.e2e.spec.ts file
        TF->>TF: setupFiles loads .env.e2e
        TF->>TF: setupFilesAfterEnv registers the afterAll cleanup
        TF->>APP: import app
        loop every test
            TF->>DB: beforeEach resetDatabase
            TF->>Q: beforeEach clearMailQueue
            TF->>APP: supertest request
            APP->>DB: read and write
            APP->>Q: queue a mail job
            Q-->>TF: waitForMailJob returns the job data
            TF->>TF: expect assertions
        end
        TF->>Q: afterAll close mail worker and Redis
        TF->>DB: afterAll disconnect Prisma
    end
```

### Phase by Phase

| #   | Phase                | File                                            | Runs                          | What happens                                                                                                                                                                                                                                                |
| --- | -------------------- | ----------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Start                | `package.json`                                  | once                          | `npm run test:e2e` sets `NODE_ENV=e2e` and starts Jest with `jest.e2e.config.ts`, `--runInBand` and `--detectOpenHandles`                                                                                                                                   |
| 2   | Global setup         | `setup/globalSetup.ts`                          | once, before all tests        | Loads `.env.e2e`, runs the safety guards (`assertE2eEnvironment`, `assertConnectedToE2eDatabase`), runs `prisma migrate deploy`, seeds the reference data (base roles `Admin`, `User`, `Guest`, the permissions and the role–permission links), disconnects |
| 3   | Environment per file | `setup/loadEnv.ts` (`setupFiles`)               | once per test file            | Loads `.env.e2e` **before** the test file imports anything, so the application connects to the e2e database                                                                                                                                                 |
| 4   | Lifecycle per file   | `setup/testLifecycle.ts` (`setupFilesAfterEnv`) | once per test file            | Registers a global `afterAll` that closes the mail worker, Redis and Prisma                                                                                                                                                                                 |
| 5   | Imports              | the test file                                   | once per test file            | `import { app } from '../../app'` pulls in `config/ormModule.ts`, which creates the `PrismaManager` as a side effect                                                                                                                                        |
| 6   | Reset                | the test file's `beforeEach`                    | before every test             | `resetDatabase()` empties the tables (and flushes the cache) and `clearMailQueue()` empties the queue                                                                                                                                                       |
| 7   | Test                 | the test file                                   | every test                    | Helpers prepare state, supertest calls the app, `expect` checks the response and the database                                                                                                                                                               |
| 8   | Teardown per file    | `testLifecycle.ts` `afterAll`                   | after the last test of a file | Closes the worker, Redis and Prisma so Jest can exit                                                                                                                                                                                                        |
| 9   | Reporting            | `setup/reporter.ts`                             | after each test case          | Prints one coloured line per test: `✓` passed, `x` failed, `○` skipped, with the duration                                                                                                                                                                   |

What the database looks like at each point:

| Moment                   | State of the e2e database                                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| After global setup       | Migrated schema, roles, permissions and role–permission links present, everything else empty or as left by the last run |
| After every `beforeEach` | All tables empty except the preserved ones (`roles`, `permissions`, `permission_role`, `_prisma_migrations`)            |
| During a test            | Only the rows that this test created                                                                                    |
| After a test             | Left as is; the next `beforeEach` cleans it                                                                             |

### Why the Environment Is Loaded Twice

`.env.e2e` is loaded in two places on purpose, and each load does a different job:

- **`globalSetup.ts`** runs once, in a process **separate** from the one that runs the tests. Its load only serves its own work: the migration command and the seeding.
- **`loadEnv.ts`** runs for **each test file**, before that file's imports resolve. This matters because `config/ormModule.ts` creates the `PrismaManager` the first time it is imported, and the manager reads `DATABASE_URL` at that moment. If the variable is not correct by then, the test would talk to the wrong database.

Never rely on `globalSetup` to provide environment variables to test files.

## Preparing the Environment

### The E2E Database

The e2e tests use their own PostgreSQL container, `postgres-e2e`, so they can never touch development data. It is defined in `docker-compose.yml`:

| Setting         | Value                                                  |
| --------------- | ------------------------------------------------------ |
| Service         | `postgres-e2e` (container `manga_online_e2e`)          |
| Image           | `postgres:16-alpine`                                   |
| User / password | `postgres` / `postgres`                                |
| Database        | `app_e2e`                                              |
| Port            | `127.0.0.1:5434` on the host (bound to localhost only) |
| Volume          | `postgres_e2e_data` (data survives container restarts) |
| Health check    | `pg_isready -U postgres -d app_e2e` every 10 seconds   |

Start it before running the tests:

```bash
docker compose up -d postgres-e2e
docker compose ps        # wait until the service is "healthy"
```

Because the volume persists, the schema is **not** rebuilt for every run. `globalSetup` only applies new migrations (`prisma migrate deploy`), and `resetDatabase` empties the tables before each test.

### Environment Variables

The e2e variables live in `.env.e2e` at the project root. The most important one is `DATABASE_URL`, which must point to the e2e container, for example:

```
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5434/app_e2e
```

`.env.e2e` also needs `CLIENT_URL` (the mail templates build the links of their e-mails with it, even though nothing is sent), the Redis URL and the throwaway JWT secrets and expirations. Start from `.env.e2e.example`. The cache is off by default (`CACHE_ENABLED=false`) and `CACHE_REDIS_URL` points to database 1 of the e2e Redis; see [Caching](./cache.md#testing). The search endpoint is rate limited (`SEARCH_RATE_LIMIT`, 30 requests per minute per IP by default): set it to a high value in `.env.e2e` so test runs are not throttled. The `ViewCounter` has its own `enabled` switch (from `CACHE_ENABLED` at startup): in e2e every view is counted, and a test of the deduplication calls `viewCounter.setEnabled(true)` (see [Caching](./cache.md#testing)).

Two guards protect against pointing the tests at the wrong database: the name of the database in `DATABASE_URL` must contain `e2e`, and the database the client is really connected to must contain `e2e` as well. See [`assertE2eDatabase.ts`](#asserte2edatabasets). They are the last line of defense, so still double-check `.env.e2e`.

`NODE_ENV=e2e` is set by the npm script. In this mode the global error handler behaves like production: errors that were not created with `AppError` become a generic 500 and no stack trace is sent. See [Error Handling](./error-handling.md#development-vs-production).

### Redis and the Mail Queue

Features that send mail (sign-up confirmation, password reset) add a job to the **mail queue**, which lives in Redis and is processed by the mail worker (see [Mail System](./mail.md)). Tests read the queue to obtain the verification and reset tokens that a real user would receive by e-mail. The worker starts when `app.ts` imports `mail.worker.ts`, exactly as in the real application, so it runs inside the test process; `testLifecycle.ts` closes it after each test file. In e2e mode the mail transport is nodemailer's `jsonTransport`, which accepts the message and resolves without any network call, so `.env.e2e` needs no SMTP settings and mail jobs complete quickly.

The tests must use their **own Redis**, never the development one, because `clearMailQueue()` removes every job (`obliterate({ force: true })`) before each test. The e2e Redis is the `redis-e2e` service:

| Setting      | Value                                                            |
| ------------ | ---------------------------------------------------------------- |
| Service      | `redis-e2e` (container `manga_online_redis_e2e`)                 |
| Image        | `redis:7-alpine`                                                 |
| Port         | `127.0.0.1:6381` on the host (the development Redis uses `6380`) |
| Persistence  | Disabled (`--save "" --appendonly no`); the data is disposable   |
| Health check | `redis-cli ping`                                                 |

```yaml
redis-e2e:
  image: redis:7-alpine
  container_name: manga_online_redis_e2e
  restart: unless-stopped
  command: redis-server --requirepass redis_e2e --save "" --appendonly no
  ports:
    - '127.0.0.1:6381:6379'
  healthcheck:
    test: ['CMD', 'redis-cli', '-a', 'redis_e2e', 'ping']
    interval: 10s
    timeout: 5s
    retries: 5
```

Start it with `docker compose up -d redis-e2e`, and make sure the Redis settings in `.env.e2e` point to it (host `127.0.0.1`, port `6381`, password `redis_e2e`).

## Directory Layout

```
src/e2e/
├── setup/                      # Jest lifecycle files and low-level tools
│   ├── globalSetup.ts
│   ├── assertE2eDatabase.ts
│   ├── loadEnv.ts
│   ├── testLifecycle.ts
│   ├── resetDatabase.ts
│   ├── waitForMailJob.ts
│   └── reporter.ts
├── helpers/                    # Reusable steps shared by test files
│   └── auth.helpers.ts         # {feature}.helpers.ts
└── auth/                       # One directory per feature
    └── *.e2e.spec.ts
```

## Setup Files

### `globalSetup.ts`

Runs once, before any test file. It loads `.env.e2e`, runs the safety guards (`assertE2eEnvironment()`, then `assertConnectedToE2eDatabase(client)`) **before** touching the schema, applies the migrations with `npx prisma migrate deploy`, then seeds the reference data with `upsert`, so running it repeatedly is safe: the base roles (`Admin`, `User`, `Guest`), the permissions (for example `add_manga`, `edit_chapter`) and the links between them (`permission_role`). Seeding here is what allows `resetDatabase` to keep these tables untouched, and what lets routes protected with `restrictTo('...')` work in tests. The migration command runs with the environment already loaded from `.env.e2e`: `prisma.config.ts` imports `dotenv/config`, which never overrides a variable that is already set, so Prisma uses the e2e `DATABASE_URL` and not the one from `.env`.

### `assertE2eDatabase.ts`

Two safety checks, used by `globalSetup.ts` and by `resetDatabase.ts`. The e2e tests truncate tables, so a wrong database here could erase real data.

| Function                               | Kind  | What it checks                                                                                                                                                                                        |
| -------------------------------------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assertE2eEnvironment()`               | sync  | `NODE_ENV` is `e2e`, and the **database name** in `DATABASE_URL` contains `e2e` (only the name, not the whole URL, so a user or host called `e2e` does not pass by accident)                          |
| `assertConnectedToE2eDatabase(client)` | async | Asks PostgreSQL itself (`SELECT current_database()`) which database the client is connected to, and requires `e2e` in its name. The first success is remembered, so the query runs once per test file |

The first check validates the **configuration**; the second validates the **real connection**, which can differ from the configuration if the environment was loaded in the wrong order. Both throw an error that names the offending value:

```
NODE_ENV is "development", expected "e2e". Run tests with npm run test:e2e.
Database "manga_prod" does not look like the e2e database. Check .env.e2e.
Connected to "manga_prod", which is not an e2e database. Refusing to truncate tables.
```

### `loadEnv.ts`

Listed in `setupFiles`, so it runs inside every test file's environment before the file's own imports. It only loads `.env.e2e`. See [Why the Environment Is Loaded Twice](#why-the-environment-is-loaded-twice).

### `testLifecycle.ts`

Listed in `setupFilesAfterEnv`, so it is applied to every test file automatically; test files never import it. It registers one global `afterAll` that closes the resources the application opened on import:

1. `mailWorker.close()`
2. `cacheService.close()`
3. `RedisManager.getInstance().close()`
4. `PrismaManager.getInstance().disconnect()`

Without it Jest would not exit, because the open connections keep the process alive. If you add a new long-lived resource to the application (another queue, a cache client, a socket), close it here as well.

### `resetDatabase.ts`

`resetDatabase()` gives a test a clean database. Call it from `beforeEach`.

- It first runs the guards (`assertE2eEnvironment()` and `assertConnectedToE2eDatabase(client)`), so it can never truncate a database that is not an e2e database.
- It flushes the application cache (`cacheService.flush()`), so entries cached by an earlier test cannot describe rows that no longer exist (a no-op when the cache is not configured).
- It reads the table names from `pg_tables` **at runtime**, so new tables are covered without editing a list.
- It truncates every table in the `public` schema **except** the preserved ones, and runs `TRUNCATE ... RESTART IDENTITY CASCADE`.
- The preserved tables are `roles`, `permissions`, `permission_role` and `_prisma_migrations`: reference data that the application needs and that migrations create.

If you add another reference table that tests rely on (for example a table of fixed categories), add it to `PRESERVED_TABLES`; otherwise it is emptied before every test.

### `waitForMailJob.ts`

Two functions to work with the mail queue:

| Function                                                            | Purpose                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `waitForMailJob(predicate, timeoutMs = 5000, pollIntervalMs = 100)` | Polls the queue until a **completed** job whose data satisfies the predicate exists, and returns its data (`email`, `template`, `token`, ...). Rejects with `Timed out waiting for a matching mail job` |
| `clearMailQueue()`                                                  | Removes every job (`obliterate({ force: true })`). Call it in `beforeEach` together with `resetDatabase()`                                                                                              |

Two details matter in practice:

- Only jobs in the `completed` state are inspected, so the mail worker must really process the job. A job that is still waiting, active or failed is never returned.
- One user can have several mail jobs: signing up queues a verification mail, requesting a password reset queues another one. A predicate that only compares the e-mail address may return the **wrong** job. Be specific:

```ts
const mailJob = await waitForMailJob(
  (data) => data.email === user.email && data.template === 'passwordReset'
)
```

The `template` value is one of `passwordReset`, `confirmSignup` and `confirmUpdateEmail` (the `TemplateNames` enum; see [Mail System](./mail.md#templates)).

### `reporter.ts`

A small custom Jest reporter, added next to the default one. For every test case it prints a coloured line with the full test name (describe blocks joined with `›`) and the duration, so a long e2e run is easy to follow.

## Helpers

Helpers apply the DRY principle: steps that many tests repeat (creating a user, logging in, reading a cookie) live in `src/e2e/helpers`, one file per feature, named `{feature}.helpers.ts` (`auth.helpers.ts`, `manga.helpers.ts`, ...).

The existing `auth.helpers.ts`:

| Export                                    | Purpose                                                                                               |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `AUTH_BASE`                               | Base path of the auth endpoints (`/api/v4/auth`)                                                      |
| `TestUser`, `randomUser()`                | A user object with a unique username and e-mail, so tests never collide                               |
| `validSignupBody()`                       | A valid sign-up request body with unique values                                                       |
| `signupAndVerify(user?)`                  | Signs a user up, waits for the verification mail and confirms the account; returns the user           |
| `signupVerifyAndLogin(user?)`             | The above plus a login; returns the user, a ready-to-use `cookieHeader` and the raw `setCookie` array |
| `toCookieHeader(setCookie)`               | Converts a `Set-Cookie` response header into a `Cookie` request header value                          |
| `getCookieValue(setCookie, name)`         | Reads one cookie value (for example `refreshToken`)                                                   |
| `craftToken(payload, secret, expiresIn?)` | Signs a JWT by hand, to test expired or forged tokens                                                 |
| `secrets()`                               | The JWT secrets from `Config` (access, refresh, verification)                                         |

When a helper is useful in more than one test, move it into a `helpers` file instead of copying it between test files.

## Writing an E2E Test

### Step by Step

1. **Pick the feature directory** under `src/e2e` (create it if it does not exist), for example `src/e2e/auth`.
2. **Create the file** with the suffix `.e2e.spec.ts`, for example `password-reset.e2e.spec.ts`. A file that ends only with `.spec.ts` is not run by any configuration.
3. **Import** `request` from `supertest`, `app` from `../../app`, `resetDatabase` and, if the feature sends mail, `clearMailQueue` / `waitForMailJob`, and the feature's helpers.
4. **Reset the state** in `beforeEach`.
5. **Arrange** with helpers (and, when needed, repositories or services), **act** with supertest, **assert** on the response and, when it matters, on the database.
6. If something is missing, **add a helper** to `{feature}.helpers.ts`.

### Skeleton

```ts
import request from 'supertest'
import { app } from '../../app'
import { resetDatabase } from '../setup/resetDatabase'
import { clearMailQueue, waitForMailJob } from '../setup/waitForMailJob'
import { AUTH_BASE, signupAndVerify } from '../helpers/auth.helpers'

describe('POST /password-forget', () => {
  beforeEach(async () => {
    await resetDatabase()
    await clearMailQueue()
  })

  it('returns 202 and queues a reset email for an existing verified account', async () => {
    const user = await signupAndVerify() // arrange

    const res = await request(app) // act
      .post(`${AUTH_BASE}/password-forget`)
      .send({ email: user.email })

    expect(res.status).toBe(202) // assert

    const mailJob = await waitForMailJob(
      (data) => data.email === user.email && data.template === 'passwordReset'
    )
    expect(mailJob.token).toBeTruthy()
  })
})
```

### Patterns Used in the Existing Tests

| Pattern                              | Example                                                                                                    | Why                                                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Full user journey through helpers    | `signupVerifyAndLogin()` instead of inserting rows by hand                                                 | Exercises the real flow and keeps tests readable                                                                                |
| Read tokens from the mail queue      | `waitForMailJob(...)` returns the verification or reset token                                              | The test receives what a real user would receive by e-mail                                                                      |
| Fixture changes through repositories | `userRepository.update({ where, data })` to move `updatedAt` outside a cooldown or to expire a reset token | Some situations (time passing) cannot be produced through the API; changing the row is a deliberate shortcut for **setup only** |
| Assert on the database               | Read the row with `userRepository.findOne(...)` to check that only a **hash** of the token is stored       | Proves behavior that the response does not show                                                                                 |
| Same response for different cases    | Unknown and unverified accounts get the same `202` as a valid account                                      | Prevents account enumeration                                                                                                    |
| Side effects of an action            | After a password reset the old refresh token stops working and the old password fails with `401`           | Checks the whole effect of a feature, not just its status code                                                                  |
| Boundary values                      | A password of exactly 8 characters is accepted, 3 characters is rejected                                   | Pins the validation rules                                                                                                       |
| Nothing sensitive in the response    | `JSON.stringify(res.body)` must not contain the new password                                               | Guards against leaks                                                                                                            |
| One test, one user                   | Each test creates its own user with `randomUser()`                                                         | Tests stay independent                                                                                                          |

Tests that cover caching turn the cache on for themselves (`cacheService.setEnabled(true)`); see [Caching](./cache.md#testing).

Use repositories and services only to **prepare** a situation or to **inspect** the result. The behavior under test itself must always go through HTTP.

## Running E2E Tests

```bash
# 1. start the dependencies once
docker compose up -d postgres-e2e redis-e2e

# 2. run everything
npm run test:e2e

# 3. or run a part of it
npm run test:e2e:auth
npm run test:e2e:argument -- src/e2e/manga
npm run test:e2e:argument -- src/e2e/auth/password-reset.e2e.spec.ts
npm run test:e2e:argument -- -t "password reset"
```

The script adds `--runInBand` (test files run one after the other, which is required because they share one database) and `--detectOpenHandles` (Jest reports resources that were not closed).

The output shows one line per test:

```
✓ POST /password-forget › returns 202 and queues a reset email ... (412 ms)
x PATCH /password-reset/:token › rejects an expired token with 400 (95 ms)
○ ...
```

## Troubleshooting

| Symptom                                                                                     | Likely cause                                                                                               | Fix                                                                                                                   |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Timed out waiting for a matching mail job`                                                 | The predicate matches the wrong job or no job; the worker is not processing; Redis is down                 | Add `data.template === '...'` to the predicate, check the e-mail address, check that Redis and the worker are running |
| `NODE_ENV is "...", expected "e2e"` or `Database "..." does not look like the e2e database` | `.env.e2e` is missing or points to another database, or the tests were not started with `npm run test:e2e` | Fix `DATABASE_URL` in `.env.e2e` and start the tests with `npm run test:e2e`                                          |
| `Connected to "...", which is not an e2e database`                                          | The client connects to a different database than `DATABASE_URL` says                                       | Check which database `PrismaManager` really uses (see the order in which the environment is loaded)                   |
| Connection refused on port 5434                                                             | The `postgres-e2e` container is not running or not healthy yet                                             | `docker compose up -d postgres-e2e` and wait for `healthy`                                                            |
| Jest does not exit / "did not exit one second after the test run"                           | A resource was opened and never closed                                                                     | Close it in `testLifecycle.ts`; run with `--detectOpenHandles` to find it                                             |
| A test passes alone but fails with the others                                               | State leaks between tests (missing `resetDatabase`, shared users, a changed reference table)               | Reset in `beforeEach`, create data per test with `randomUser()`                                                       |
| A new test file never runs                                                                  | The file name does not end with `.e2e.spec.ts`, or it is outside `src/e2e`                                 | Rename it                                                                                                             |
| A test needs reference rows (roles, permissions) and finds none                             | The table is not seeded, or it is not in `PRESERVED_TABLES`                                                | Seed it in `globalSetup.ts` and add it to `PRESERVED_TABLES`                                                          |
| Test times out after 30 seconds                                                             | A hanging request, an unresolved promise, or a missing `await`                                             | Check the awaits and the application logs                                                                             |
| Unexpected generic 500 with no details                                                      | `NODE_ENV=e2e` makes the error handler hide unexpected errors                                              | Read the error printed by the server log (`ERROR:`)                                                                   |

## Rules of Thumb

- Reset the database and the mail queue in `beforeEach`, not once per file.
- Create unique data (`randomUser()`) in every test; never depend on the order of tests.
- Do not use fixed delays; wait for something observable (`waitForMailJob`).
- Keep the **behavior** under test on the HTTP side; use repositories only for setup and inspection.
- Put repeated steps in `{feature}.helpers.ts`.
- Be specific in mail predicates (e-mail **and** template).
- Close every new long-lived resource in `testLifecycle.ts`.
- Never point `.env.e2e` at a development or production database: the tests truncate tables. The guards in `assertE2eDatabase.ts` refuse to run against a database whose name does not contain `e2e`, but they are a safety net, not a replacement for a correct `.env.e2e`.

## Summary

- `npm run test:e2e` runs the Jest e2e configuration with `NODE_ENV=e2e`, one test file at a time.
- `globalSetup` migrates the e2e database and seeds the base roles once; `loadEnv` sets the environment for every test file before the application is imported.
- Each test starts with `resetDatabase()` and `clearMailQueue()`, drives the application through supertest, and reads mail tokens with `waitForMailJob`.
- `testLifecycle` closes the worker, Redis and Prisma after each file, and `reporter` prints one line per test.
- Test files live in `src/e2e/<feature>/`, end with `.e2e.spec.ts`, and share steps through `src/e2e/helpers/{feature}.helpers.ts`.
