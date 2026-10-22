# End-to-End Testing

## Table of Contents

- [Overview](#overview)
- [The Test Lifecycle](#the-test-lifecycle)
  - [Phase by Phase](#phase-by-phase)
  - [Why the Environment Is Loaded Per File](#why-the-environment-is-loaded-per-file)
- [Preparing the Environment](#preparing-the-environment)
  - [The E2E Database](#the-e2e-database)
  - [Environment Variables](#environment-variables)
  - [Redis and the Mail Queue](#redis-and-the-mail-queue)
- [The Seeded Data](#the-seeded-data)
- [Directory Layout](#directory-layout)
- [Setup Files](#setup-files)
  - [`loadEnv.ts`](#loadenvts)
  - [`assertE2eDatabase.ts`](#asserte2edatabasets)
  - [`testLifecycle.ts`](#testlifecyclets)
  - [`resetAll.ts`](#resetallts)
  - [`waitForMailJob.ts`](#waitformailjobts)
  - [`reporter.ts`](#reporterts)
- [Helpers](#helpers)
  - [`db.helpers.ts`: cleaning up after a test](#dbhelpersts-cleaning-up-after-a-test)
  - [`auth.helpers.ts`](#authhelpersts)
  - [Feature helpers](#feature-helpers)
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

The database is **seeded once** before the run and is **not reset between tests**. A test reads the seeded rows it needs, creates its own extra rows through helpers, and removes them when it ends. See [The Seeded Data](#the-seeded-data) and [`db.helpers.ts`](#dbhelpersts-cleaning-up-after-a-test).

For the shared Jest configuration and unit tests see [Testing Guide](./testing.md).

## The Test Lifecycle

```mermaid
sequenceDiagram
    participant Dev as You
    participant DB as PostgreSQL e2e
    participant TF as Test file
    participant APP as Express app
    participant Q as Redis and mail queue

    Dev->>DB: npm run e2e:prepare (migrate, reset, seed)
    Dev->>TF: npm run test:e2e
    loop every *.e2e.spec.ts file
        TF->>TF: setupFiles loads .env.e2e
        TF->>TF: setupFilesAfterEnv registers the afterAll cleanup
        TF->>APP: import app
        TF->>APP: beforeAll: log in as seeded users
        loop every test
            TF->>DB: helpers create extra rows and register their removal
            TF->>APP: supertest request
            APP->>DB: read and write
            APP->>Q: queue a mail job
            Q-->>TF: waitForMailJob returns the job data
            TF->>TF: expect assertions
            TF->>DB: afterEach(runCleanups) removes the rows of the test
        end
        TF->>Q: afterAll close mail worker, caches and Redis
        TF->>DB: afterAll disconnect Prisma
    end
    Dev->>DB: npm run e2e:reset (optional, when no tests remain)
```

### Phase by Phase

| #   | Phase                | File / command                                  | Runs                          | What happens                                                                                                                                                         |
| --- | -------------------- | ----------------------------------------------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Prepare              | `npm run e2e:prepare` (`seed/e2e/seed.ts`)      | once, before the run          | Applies the migrations, empties the tables and seeds the reference data and the sample data (see [The Seeded Data](#the-seeded-data)). `npm run e2e:seed` only seeds |
| 2   | Start                | `npm run test:e2e`                              | once                          | Sets `NODE_ENV=e2e` and starts Jest with `jest.e2e.config.ts`, `--runInBand` and `--detectOpenHandles`. The config has **no** `globalSetup`                          |
| 3   | Environment per file | `setup/loadEnv.ts` (`setupFiles`)               | once per test file            | Loads `.env.e2e` **before** the test file imports anything, so the application connects to the e2e database                                                          |
| 4   | Lifecycle per file   | `setup/testLifecycle.ts` (`setupFilesAfterEnv`) | once per test file            | Registers a global `afterAll` that closes the mail worker, the cache, the view counter, Redis and Prisma                                                             |
| 5   | Imports              | the test file                                   | once per test file            | `import { app } from '../../app'` pulls in `config/ormModule.ts`, which creates the `PrismaManager` as a side effect                                                 |
| 6   | Logins               | the test file's `beforeAll`                     | once per test file            | `loginAsSeedAdmin()`, `loginAsSeedRegularUser()` or a helper such as `loginAsEditor()` give the cookies the tests send                                               |
| 7   | Test                 | the test file                                   | every test                    | Helpers prepare extra rows, supertest calls the app, `expect` checks the response and the database                                                                   |
| 8   | Cleanup              | the test file's `afterEach(runCleanups)`        | after every test              | Removes every row the test created, last created first                                                                                                               |
| 9   | Teardown per file    | `testLifecycle.ts` `afterAll`                   | after the last test of a file | Closes the worker, the caches, Redis and Prisma so Jest can exit                                                                                                     |
| 10  | Reporting            | `setup/reporter.ts`                             | after each test case          | Prints one coloured line per test: `✓` passed, `x` failed, `○` skipped, with the duration                                                                            |
| 11  | Reset                | `npm run e2e:reset` (`setup/resetAll.ts`)       | on demand                     | Empties every table except `_prisma_migrations`. Never call it from a test                                                                                           |

What the database looks like at each point:

| Moment              | State of the e2e database                                                                                            |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| After `e2e:prepare` | Migrated schema, roles, permissions, users, reference data and sample data present, exactly as `seed.ts` writes them |
| During a test       | The seed plus the rows that this test (and its `beforeAll`) created                                                  |
| After a test        | The seed again: `afterEach(runCleanups)` removed what the test created                                               |
| After `e2e:reset`   | Empty (only `_prisma_migrations` remains); run `npm run e2e:seed` before the next test run                           |

### Why the Environment Is Loaded Per File

`.env.e2e` is loaded by `loadEnv.ts` for **each test file**, before that file's imports resolve. This matters because `config/ormModule.ts` creates the `PrismaManager` the first time it is imported, and the manager reads `DATABASE_URL` at that moment. If the variable is not correct by then, the test would talk to the wrong database. The seed and reset scripts import `loadEnv` as their first line for the same reason.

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

Start it and prepare the data before running the tests:

```bash
docker compose up -d postgres-e2e redis-e2e
docker compose ps        # wait until the services are "healthy"
npm run e2e:prepare      # migrate, empty and seed (first time, and after a schema or seed change)
```

Because the volume persists, the seeded data survives between runs: tests remove their own rows, so you run `npm run e2e:prepare` again only when a migration or the seed changed, or when a failed run left rows behind (see [Troubleshooting](#troubleshooting)).

### Environment Variables

The e2e variables live in `.env.e2e` at the project root. The most important one is `DATABASE_URL`, which must point to the e2e container, for example:

```
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5434/app_e2e
```

`.env.e2e` also needs `CLIENT_URL` (the mail templates build the links of their e-mails with it, even though nothing is sent), the Redis URL and the throwaway JWT secrets and expirations. Start from `.env.e2e.example`. The cache is off by default (`CACHE_ENABLED=false`) and `CACHE_REDIS_URL` points to database 1 of the e2e Redis; see [Caching](./cache.md#testing). The search endpoints are rate limited (`SEARCH_RATE_LIMIT`, 30 requests per minute per IP by default): set it to a high value in `.env.e2e` so test runs are not throttled. The `ViewCounter` has its own `enabled` switch (from `CACHE_ENABLED` at startup): in e2e every view is counted, and a test of the deduplication calls `viewCounter.setEnabled(true)` (see [Caching](./cache.md#testing)).

Two guards protect against pointing the tests at the wrong database: the name of the database in `DATABASE_URL` must contain `e2e`, and the database the client is really connected to must contain `e2e` as well. See [`assertE2eDatabase.ts`](#asserte2edatabasets). They are the last line of defense, so still double-check `.env.e2e`.

`NODE_ENV=e2e` is set by the npm script. In this mode the global error handler behaves like production: errors that were not created with `AppError` become a generic 500 and no stack trace is sent. See [Error Handling](./error-handling.md#development-vs-production).

### Redis and the Mail Queue

Features that send mail (sign-up confirmation, password reset) add a job to the **mail queue**, which lives in Redis and is processed by the mail worker (see [Mail System](./mail.md)). Tests read the queue to obtain the verification and reset tokens that a real user would receive by e-mail. The worker starts when `app.ts` imports `mail.worker.ts`, exactly as in the real application, so it runs inside the test process; `testLifecycle.ts` closes it after each test file. In e2e mode the mail transport is nodemailer's `jsonTransport`, which accepts the message and resolves without any network call, so `.env.e2e` needs no SMTP settings and mail jobs complete quickly.

The tests must use their **own Redis**, never the development one, because `clearMailQueue()` removes every job (`obliterate({ force: true })`). The e2e Redis is the `redis-e2e` service:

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

## The Seeded Data

`npm run e2e:seed` (`src/seed/e2e/seed.ts`) writes a fixed data set, and `src/seed/e2e/seed.constants.ts` is the **single source of truth** for it: the seed writes the rows from the constants, and the tests read the same constants, so a test never hardcodes an id, a name or a count.

| Rule                    | Detail                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deterministic ids       | `seedId('manga', 3)` is always the same valid v4-shaped UUID, so a test can use it without querying the database first                                                                                                                                                                                                                                                                                                                                                                 |
| Ordering                | `createdAt` grows with the index (`seedDate(n)` is `n` minutes after 2024-01-01T00:00:00Z). The default sort is `createdAt DESC`, so the first item of a default list is the **last** seeded row                                                                                                                                                                                                                                                                                       |
| Names                   | `mangaName(n)` (`Seed Manga 05`), `mangaSlug(n)` (`seed-manga-05`), `categoryName(n)`, `authorName(n)`, `postTitle(n)`: padded to two digits, so alphabetical order equals numeric order                                                                                                                                                                                                                                                                                               |
| Counts                  | `SEED_COUNTS`: 3 roles, 55 users, 4 statuses, 5 comic types, 55 categories, 60 authors, 60 manga, 55 posts, 60 chapters for manga 1 and 2 for every other manga, 3 pages per chapter, 10 ratings on manga 1                                                                                                                                                                                                                                                                            |
| Roles and permissions   | `SEED_ROLES` (`Admin`, `User`, `Guest`) and `PERMISSION_ACTIONS`. The Admin role holds **every** permission (including the `*_any_*` ones that let a user act on anybody's rows); User and Guest hold none. A route that uses a new `restrictTo('...')` name needs it added to `PERMISSION_ACTIONS`. Permission ids come from the **position** in the list, so after adding or moving a name run `npm run e2e:prepare` (not only `e2e:seed`, which skips rows whose id already exists) |
| Users                   | `SEED_USERS.admin`, `.user` (verified, no permissions) and `.unverified`; the rest are `seedUser(n)`. They all share `SEED_PASSWORD`                                                                                                                                                                                                                                                                                                                                                   |
| Relations worth knowing | `SEED_HOT_SPOTS`: author 1 and category 1 are linked to **every** manga, manga 1 has many chapters (to test pagination). The regular user bookmarked manga 1 to 5 and favorited manga 1 to 3                                                                                                                                                                                                                                                                                           |

Because the seed is shared by every test, **a test never changes or deletes a seeded row**. To change or delete something, create your own row with a helper and work on that.

## Directory Layout

```
src/
├── seed/e2e/
│   ├── seed.ts                 # npm run e2e:seed
│   └── seed.constants.ts       # ids, names, counts: shared by the seed and the tests
└── e2e/
    ├── setup/                  # Jest lifecycle files and low-level tools
    │   ├── assertE2eDatabase.ts
    │   ├── loadEnv.ts
    │   ├── testLifecycle.ts
    │   ├── resetAll.ts         # npm run e2e:reset
    │   ├── waitForMailJob.ts
    │   └── reporter.ts
    ├── helpers/                # Reusable steps shared by test files
    │   ├── db.helpers.ts       # cleanup registry and small database helpers
    │   ├── auth.helpers.ts     # {feature}.helpers.ts
    │   ├── author.helpers.ts
    │   ├── category.helpers.ts
    │   ├── chapter.helpers.ts
    │   └── manga.helpers.ts
    ├── auth/                   # One directory per feature
    │   └── *.e2e.spec.ts
    ├── chapter/
    │   └── chapter.e2e.spec.ts
    └── manga/
        └── manga.e2e.spec.ts
```

## Setup Files

### `loadEnv.ts`

Listed in `setupFiles`, so it runs inside every test file's environment before the file's own imports. It only loads `.env.e2e`. The seed and reset scripts import it first as well. See [Why the Environment Is Loaded Per File](#why-the-environment-is-loaded-per-file).

### `assertE2eDatabase.ts`

Two safety checks, used by `seed.ts` and `resetAll.ts`. The reset truncates every table, so a wrong database here could erase real data.

| Function                               | Kind  | What it checks                                                                                                                                                                                      |
| -------------------------------------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `assertE2eEnvironment()`               | sync  | `NODE_ENV` is `e2e`, and the **database name** in `DATABASE_URL` contains `e2e` (only the name, not the whole URL, so a user or host called `e2e` does not pass by accident)                        |
| `assertConnectedToE2eDatabase(client)` | async | Asks PostgreSQL itself (`SELECT current_database()`) which database the client is connected to, and requires `e2e` in its name. The first success is remembered, so the query runs once per process |

The first check validates the **configuration**; the second validates the **real connection**, which can differ from the configuration if the environment was loaded in the wrong order. Both throw an error that names the offending value:

```
NODE_ENV is "development", expected "e2e". Run tests with npm run test:e2e.
Database "manga_prod" does not look like the e2e database. Check .env.e2e.
Connected to "manga_prod", which is not an e2e database. Refusing to truncate tables.
```

### `testLifecycle.ts`

Listed in `setupFilesAfterEnv`, so it is applied to every test file automatically; test files never import it. It registers one global `afterAll` that closes the resources the application opened on import:

1. `mailWorker.close()`
2. `cacheService.close()`
3. `viewCounter.close()`
4. `RedisManager.getInstance().close()`
5. `PrismaManager.getInstance().disconnect()`

Without it Jest would not exit, because the open connections keep the process alive. If you add a new long-lived resource to the application (another queue, a cache client, a socket), close it here as well.

### `resetAll.ts`

`npm run e2e:reset` empties the e2e database **once, when no tests remain**. It runs the guards first, reads the table names from `pg_tables` at runtime (so new tables are covered without editing a list) and runs `TRUNCATE ... RESTART IDENTITY CASCADE` on every table except `_prisma_migrations`. It preserves nothing else: roles, permissions and the rest are seeded again by `npm run e2e:seed`. It is **not** meant to be called from a test.

### `waitForMailJob.ts`

Two functions to work with the mail queue:

| Function                                                            | Purpose                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `waitForMailJob(predicate, timeoutMs = 5000, pollIntervalMs = 100)` | Polls the queue until a **completed** job whose data satisfies the predicate exists, and returns its data (`email`, `template`, `token`, ...). Rejects with `Timed out waiting for a matching mail job` |
| `clearMailQueue()`                                                  | Removes every job (`obliterate({ force: true })`). Call it in the `beforeEach` of a test file that reads mail                                                                                           |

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

Helpers apply the DRY principle: steps that many tests repeat (logging in, creating a manga, cleaning up) live in `src/e2e/helpers`, one file per feature, named `{feature}.helpers.ts`. When a helper is useful in more than one test, move it into a `helpers` file instead of copying it between test files.

### `db.helpers.ts`: cleaning up after a test

The database is not reset between tests, so **every row a test creates must be removed by that test**. `db.helpers.ts` keeps a registry of cleanup tasks for that:

| Export                          | Purpose                                                                                                                                                                                   |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onCleanup(task)`               | Registers a task to run after the current test. Last registered runs first, so children are removed before their parents                                                                  |
| `runCleanups()`                 | Runs and empties the registry. A failing task is reported with `console.warn` but does not stop the others. Use it as `afterEach(runCleanups)` in every test file that creates rows       |
| `trackCreated(repository, res)` | Registers the deletion of the row an API response just created (`data.id`). Call it right after the request and **before** the assertions, so the row is removed even when the test fails |
| `countRows(repository)`         | Number of rows of a repository (uses `findAndCount`, because `getCount({})` returns `0` without a `where`). Use it to prove that a rejected request created nothing                       |
| `uniq()`                        | A short unique suffix for names, slugs and e-mails created by a test                                                                                                                      |

Helpers that create rows register their own cleanup (`createAuthor()`, `createOwnedManga()`), so the test only needs `afterEach(runCleanups)`.

### `auth.helpers.ts`

| Export                                    | Purpose                                                                                                         |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `AUTH_BASE`                               | Base path of the auth endpoints (`/api/v4/auth`)                                                                |
| `TestUser`, `randomUser()`                | A user object with a unique username and e-mail, so tests never collide                                         |
| `validSignupBody()`                       | A valid sign-up request body with unique values                                                                 |
| `signupAndVerify(user?)`                  | Signs a user up, waits for the verification mail and confirms the account; returns the user                     |
| `signupVerifyAndLogin(user?)`             | The above plus a login; returns the user, a ready-to-use `cookieHeader` and the raw `setCookie` array           |
| `loginAsSeedUser(seedUser)`               | Logs in a **seeded** user with `SEED_PASSWORD`; returns a `cookieHeader`. Call it once per file, in `beforeAll` |
| `loginAsSeedAdmin()`                      | The seeded Admin: holds every seeded permission                                                                 |
| `loginAsSeedRegularUser()`                | The seeded regular user: verified, role User, no permissions (use it to expect a `403`)                         |
| `toCookieHeader(setCookie)`               | Converts a `Set-Cookie` response header into a `Cookie` request header value                                    |
| `getCookieValue(setCookie, name)`         | Reads one cookie value (for example `refreshToken`)                                                             |
| `craftToken(payload, secret, expiresIn?)` | Signs a JWT by hand, to test expired or forged tokens                                                           |
| `secrets()`                               | The JWT secrets from `Config` (access, refresh, verification)                                                   |

A login rewrites the user's `refreshToken` and `lastLogin`. So **never use a seeded user** in a test about refresh tokens, lockout, sessions, or changing the password, e-mail or username: sign up your own user with `signupVerifyAndLogin()` for those.

### Feature helpers

| File                 | Exports (main ones)                                                                                                                                                                                                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `author.helpers.ts`  | `AUTHOR_BASE`, `createAuthor()`, `createManga()` (owned by the seeded admin), `linkAuthorToManga()`                                                                                                                                                                                             |
| `chapter.helpers.ts` | `CHAPTER_BASE`, `PAGE_BASE`, `loginAsPlainUser()`, `loginAsAdminWithId()`, `loginAsEditor(permissionNames?)` (a user on a **new** role that holds exactly those permissions, so ownership checks apply to it), `createChapter()`, `createChapters()`, `createPage()`, request-body builders     |
| `manga.helpers.ts`   | `MANGA_BASE` (`/api/v4/manga`), `MANGA_PERMISSIONS` (the owner permissions; for the "any" permissions pass the names to `loginAsEditor([...])`), `unknownId()`, `validMangaBody(overrides?)`, `createOwnedManga(userId, overrides?)` (registers its own cleanup), `expectResourceNotFound(res)` |

`expectResourceNotFound(res)` asserts a `404` that comes from the **resource**. An unknown route also answers `404` (`Can't find ... on this server!`), so a wrong base path would make every "unknown id" test pass for the wrong reason.

## Writing an E2E Test

### Step by Step

1. **Pick the feature directory** under `src/e2e` (create it if it does not exist), for example `src/e2e/manga`.
2. **Create the file** with the suffix `.e2e.spec.ts`, for example `manga.e2e.spec.ts`. A file that ends only with `.spec.ts` is not run by any configuration.
3. **Import** `request` from `supertest`, `app` from `../../app`, `runCleanups` (and `trackCreated`, `countRows` when needed), the seed constants and the feature's helpers.
4. **Log in** once in `beforeAll` (a seeded user, or `loginAsEditor()` for a non-admin with permissions) and register `afterEach(runCleanups)`.
5. **Arrange** with the seed constants and helpers, **act** with supertest, **assert** on the response and, when it matters, on the database.
6. If something is missing, **add a helper** to `{feature}.helpers.ts`.

### Skeleton

```ts
import request from 'supertest'
import { app } from '../../app'
import {
  loginAsSeedAdmin,
  loginAsSeedRegularUser
} from '../helpers/auth.helpers'
import { runCleanups, trackCreated } from '../helpers/db.helpers'
import { MANGA_BASE, validMangaBody } from '../helpers/manga.helpers'
import { mangaRepository } from '../../features/manga/manga.module'
import { SEED_USERS } from '../../seed/e2e/seed.constants'

let adminCookie: string
let plainCookie: string

beforeAll(async () => {
  adminCookie = (await loginAsSeedAdmin()).cookieHeader
  plainCookie = (await loginAsSeedRegularUser()).cookieHeader
})

afterEach(runCleanups)

describe('POST /', () => {
  it('rejects a user without the add_manga permission with 403', async () => {
    const res = await request(app)
      .post(MANGA_BASE)
      .set('Cookie', plainCookie)
      .send(validMangaBody())

    expect(res.status).toBe(403)
  })

  it('creates a manga owned by the caller', async () => {
    const res = await request(app)
      .post(MANGA_BASE)
      .set('Cookie', adminCookie)
      .send(validMangaBody()) // arrange and act

    trackCreated(mangaRepository, res) // register the removal BEFORE the assertions

    expect(res.status).toBe(201) // assert
    const row = await mangaRepository.findOneById(res.body.data.id)
    expect(row?.userId).toBe(SEED_USERS.admin.id)
  })
})
```

### Patterns Used in the Existing Tests

| Pattern                              | Example                                                                                                             | Why                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Seeded users for roles               | `loginAsSeedAdmin()` for `restrictTo(...)` routes, `loginAsSeedRegularUser()` to expect a `403`                     | No signup per test; logged in once per file                                                                                     |
| Full user journey through helpers    | `signupVerifyAndLogin()` instead of inserting rows by hand                                                          | Exercises the real flow and keeps tests readable                                                                                |
| A role with exact permissions        | `loginAsEditor(MANGA_PERMISSIONS)`                                                                                  | A non-admin that passes `restrictTo` but is subject to the ownership checks                                                     |
| Read the seed through its constants  | `seedId('manga', 1)`, `mangaName(1)`, `SEED_COUNTS.mangas`                                                          | The test follows the seed when it changes                                                                                       |
| Own rows for anything that changes   | `createOwnedManga(userId)` and then PATCH or DELETE that row                                                        | The seeded rows are shared and must stay untouched                                                                              |
| Isolate a list with a filter         | `GET /manga?userId=<creator>` after creating rows for that user                                                     | The result contains exactly the rows of the test, whatever the seed holds                                                       |
| Prove "nothing happened"             | `countRows(repository)` before and after a rejected request; re-read the row after a rejected update                | A `4xx` status alone does not prove that no row was created or changed                                                          |
| Fixture changes through repositories | `userRepository.update({ where, data })` to move `updatedAt` outside a cooldown or to expire a reset token          | Some situations (time passing) cannot be produced through the API; changing the row is a deliberate shortcut for **setup only** |
| Read tokens from the mail queue      | `waitForMailJob(...)` returns the verification or reset token                                                       | The test receives what a real user would receive by e-mail                                                                      |
| Assert on the database               | Read the row with `repository.findOneById(...)` to check the owner, the defaults, or that only a **hash** is stored | Proves behavior that the response does not show                                                                                 |
| No mass assignment                   | Send `id`, `userId` and `views` in a create or update body and check that they were ignored                         | Guards the fields that only the server may set                                                                                  |
| Same response for different cases    | Unknown and unverified accounts get the same `202` as a valid account                                               | Prevents account enumeration                                                                                                    |
| Side effects of an action            | After a password reset the old refresh token stops working and the old password fails with `401`                    | Checks the whole effect of a feature, not just its status code                                                                  |
| Boundary values                      | A name of 250 characters is accepted, 251 is rejected; a password of exactly 8 characters is accepted               | Pins the validation rules                                                                                                       |
| Nothing sensitive in the response    | `JSON.stringify(res.body)` must not contain the new password                                                        | Guards against leaks                                                                                                            |
| Tables of cases                      | `it.each([[label, body], ...])` for invalid bodies and query strings                                                | One line per case, and each case reports on its own                                                                             |
| Unknown resource, really             | `expectResourceNotFound(res)`                                                                                       | A wrong route would also answer `404`                                                                                           |

Tests that cover caching turn the cache on for themselves (`cacheService.setEnabled(true)`); see [Caching](./cache.md#testing).

Use repositories and services only to **prepare** a situation or to **inspect** the result. The behavior under test itself must always go through HTTP.

## Running E2E Tests

```bash
# 1. start the dependencies once
docker compose up -d postgres-e2e redis-e2e

# 2. prepare the database (first time, and after a schema or seed change)
npm run e2e:prepare

# 3. run everything
npm run test:e2e

# 4. or run a part of it
npm run test:e2e:auth
npm run test:e2e:argument -- src/e2e/manga
npm run test:e2e:argument -- src/e2e/manga/manga.e2e.spec.ts
npm run test:e2e:argument -- -t "PATCH /:id"

# when a failed run left rows behind
npm run e2e:reset && npm run e2e:seed
```

The script adds `--runInBand` (test files run one after the other, which is required because they share one database) and `--detectOpenHandles` (Jest reports resources that were not closed).

The output shows one line per test:

```
✓ POST / › creates a manga owned by the caller ... (412 ms)
x PATCH /:id › rejects an empty body with 400 (95 ms)
○ ...
```

## Troubleshooting

| Symptom                                                                                              | Likely cause                                                                                               | Fix                                                                                                                   |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Login of the seeded user ... failed with <status>`                                                  | The database was not prepared, or was emptied with `e2e:reset` and not seeded again                        | `npm run e2e:prepare`                                                                                                 |
| `Timed out waiting for a matching mail job`                                                          | The predicate matches the wrong job or no job; the worker is not processing; Redis is down                 | Add `data.template === '...'` to the predicate, check the e-mail address, check that Redis and the worker are running |
| `NODE_ENV is "...", expected "e2e"` or `Database "..." does not look like the e2e database`          | `.env.e2e` is missing or points to another database, or the tests were not started with `npm run test:e2e` | Fix `DATABASE_URL` in `.env.e2e` and start the tests with `npm run test:e2e`                                          |
| `Connected to "...", which is not an e2e database`                                                   | The client connects to a different database than `DATABASE_URL` says                                       | Check which database `PrismaManager` really uses (see the order in which the environment is loaded)                   |
| Connection refused on port 5434                                                                      | The `postgres-e2e` container is not running or not healthy yet                                             | `docker compose up -d postgres-e2e` and wait for `healthy`                                                            |
| Jest does not exit / "did not exit one second after the test run"                                    | A resource was opened and never closed                                                                     | Close it in `testLifecycle.ts`; run with `--detectOpenHandles` to find it                                             |
| A list test finds extra rows, or a count is off by some rows                                         | A previous run failed before its cleanup, or a test forgot `afterEach(runCleanups)`, and left rows behind  | `npm run e2e:reset && npm run e2e:seed`; then add the missing cleanup (`trackCreated` before the assertions)          |
| A test passes alone but fails with the others                                                        | State leaks between tests (a missing cleanup, a changed seeded row, a seeded user used for a session test) | Register every created row for removal; never modify seeded rows; use your own user for session tests                 |
| Every "unknown id" test passes but nothing else does                                                 | The base path is wrong and the router answers `404` for everything                                         | Check the `*_BASE` constant against `app.ts`; use `expectResourceNotFound`                                            |
| A new test file never runs                                                                           | The file name does not end with `.e2e.spec.ts`, or it is outside `src/e2e`                                 | Rename it                                                                                                             |
| A test needs a permission that no role has, or `loginAsEditor` says `Permission "..." is not seeded` | The permission is not in `PERMISSION_ACTIONS`, or the list changed and the database was only re-seeded     | Add it to `seed.constants.ts`, then `npm run e2e:prepare`                                                             |
| Test times out after 30 seconds                                                                      | A hanging request, an unresolved promise, or a missing `await`                                             | Check the awaits and the application logs                                                                             |
| Unexpected generic 500 with no details                                                               | `NODE_ENV=e2e` makes the error handler hide unexpected errors                                              | Read the error printed by the server log (`ERROR:`)                                                                   |

## Rules of Thumb

- Never modify or delete a seeded row; create your own row with a helper and work on that.
- Register the removal of every row a test creates (`trackCreated`, `onCleanup`, or a helper that does it) and run `afterEach(runCleanups)`. Register it **before** the assertions.
- Create unique data (`randomUser()`, `uniq()`) in every test; never depend on the order of tests.
- Read ids, names and counts of the seed from `seed.constants.ts`, never hardcode them.
- Do not use fixed delays; wait for something observable (`waitForMailJob`).
- Keep the **behavior** under test on the HTTP side; use repositories only for setup and inspection.
- A rejected request must be shown to have changed nothing (`countRows`, or re-reading the row).
- Put repeated steps in `{feature}.helpers.ts`.
- Be specific in mail predicates (e-mail **and** template).
- Close every new long-lived resource in `testLifecycle.ts`.
- Never point `.env.e2e` at a development or production database: `e2e:reset` truncates tables. The guards in `assertE2eDatabase.ts` refuse to run against a database whose name does not contain `e2e`, but they are a safety net, not a replacement for a correct `.env.e2e`.

## Summary

- `npm run e2e:prepare` migrates, empties and seeds the e2e database once; `npm run test:e2e` runs the Jest e2e configuration with `NODE_ENV=e2e`, one test file at a time.
- `loadEnv` sets the environment for every test file before the application is imported; there is no `globalSetup`.
- The seed is shared and read-only for the tests. Each test creates its own extra rows through helpers and removes them in `afterEach(runCleanups)`.
- Tests log in as seeded users (or a purpose-built editor), drive the application through supertest, and read mail tokens with `waitForMailJob`.
- `testLifecycle` closes the worker, the caches, Redis and Prisma after each file, and `reporter` prints one line per test.
- Test files live in `src/e2e/<feature>/`, end with `.e2e.spec.ts`, and share steps through `src/e2e/helpers/{feature}.helpers.ts`.
