# End-to-End Testing

## Table of Contents

- [Overview](#overview)
- [The Test Lifecycle](#the-test-lifecycle)
  - [Phase by Phase](#phase-by-phase)
  - [Why `loadEnv` Is Imported First](#why-loadenv-is-imported-first)
- [Preparing the Environment](#preparing-the-environment)
  - [The E2E Database](#the-e2e-database)
  - [Environment Variables](#environment-variables)
  - [Redis and the Mail Queue](#redis-and-the-mail-queue)
- [Directory Layout](#directory-layout)
- [Setup Files](#setup-files)
  - [`loadEnv.ts`](#loadenvts)
  - [`assertE2eDatabase.ts`](#asserte2edatabasets)
  - [`seed.constants.ts`](#seedconstantsts)
  - [`seed.ts`](#seedts)
  - [`resetAll.ts`](#resetallts)
  - [`testLifecycle.ts`](#testlifecyclets)
  - [`waitForMailJob.ts`](#waitformailjobts)
  - [`reporter.ts`](#reporterts)
- [The Seed Data](#the-seed-data)
  - [What Is Seeded](#what-is-seeded)
  - [Deterministic Ids and Ordering](#deterministic-ids-and-ordering)
  - [Relations Built for Pagination](#relations-built-for-pagination)
  - [Seeded Users](#seeded-users)
  - [Changing the Seed](#changing-the-seed)
- [Helpers](#helpers)
- [Writing an E2E Test](#writing-an-e2e-test)
  - [The Shared-Data Rules](#the-shared-data-rules)
  - [Step by Step](#step-by-step)
  - [Skeleton: a Read-Only Test](#skeleton-a-read-only-test)
  - [Skeleton: a Test That Writes](#skeleton-a-test-that-writes)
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

The database is **seeded once** before the whole run and **emptied once** after it. Tests do **not** reset it: the seed is shared by every test file, which is what makes pagination, sorting and filtering tests possible (the seed holds at least 50 rows of every paginated entity). The price is a set of rules for tests that write (see [The Shared-Data Rules](#the-shared-data-rules)).

For the shared Jest configuration and unit tests see [Testing Guide](./testing.md).

## The Test Lifecycle

There is no Jest `globalSetup`. Preparing and cleaning the database are separate **npm scripts** that run before and after Jest:

```mermaid
sequenceDiagram
    participant CLI as npm run test:e2e:full
    participant P as e2e:prepare
    participant DB as PostgreSQL e2e
    participant J as Jest (test:e2e)
    participant TF as Test file
    participant APP as Express app
    participant Q as Redis and mail queue
    participant R as e2e:reset

    CLI->>P: start
    P->>DB: prisma migrate deploy
    P->>DB: reset (empty every table)
    P->>DB: seed (roles, permissions, users, manga, ...)
    CLI->>J: start Jest with NODE_ENV=e2e
    loop every *.e2e.spec.ts file
        TF->>TF: setupFiles loads .env.e2e
        TF->>TF: setupFilesAfterEnv registers the afterAll cleanup
        TF->>APP: import app
        loop every test
            TF->>Q: beforeEach clearMailQueue (only tests that use mail)
            TF->>APP: supertest request
            APP->>DB: read the seed, write own rows
            APP->>Q: queue a mail job
            Q-->>TF: waitForMailJob returns the job data
            TF->>TF: expect assertions
            TF->>DB: remove the rows the test created
        end
        TF->>Q: afterAll close mail worker, cache and Redis
        TF->>DB: afterAll disconnect Prisma
    end
    CLI->>R: when Jest passed
    R->>DB: empty every table
```

### Phase by Phase

| #   | Phase                | File / script                                   | Runs                             | What happens                                                                                                                           |
| --- | -------------------- | ----------------------------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Migrate              | `npm run e2e:migrate`                           | once, before Jest                | `prisma migrate deploy` with `.env.e2e`, so the schema is current                                                                      |
| 2   | Reset                | `setup/resetAll.ts` (`npm run e2e:reset`)       | once, before Jest                | Runs the safety guards, then empties every table except `_prisma_migrations`. This is what makes a run independent of the previous one |
| 3   | Seed                 | `setup/seed.ts` (`npm run e2e:seed`)            | once, before Jest                | Runs the safety guards, then inserts the seed data (see [The Seed Data](#the-seed-data))                                               |
| 4   | Start Jest           | `package.json`                                  | once                             | `npm run test:e2e` sets `NODE_ENV=e2e` and starts Jest with `jest.e2e.config.ts`, `--runInBand` and `--detectOpenHandles`              |
| 5   | Environment per file | `setup/loadEnv.ts` (`setupFiles`)               | once per test file               | Loads `.env.e2e` **before** the test file imports anything, so the application connects to the e2e database                            |
| 6   | Lifecycle per file   | `setup/testLifecycle.ts` (`setupFilesAfterEnv`) | once per test file               | Registers a global `afterAll` that closes the mail worker, the cache, Redis and Prisma                                                 |
| 7   | Imports              | the test file                                   | once per test file               | `import { app } from '../../app'` pulls in `config/ormModule.ts`, which creates the `PrismaManager` as a side effect                   |
| 8   | Test                 | the test file                                   | every test                       | Helpers prepare state, supertest calls the app, `expect` checks the response and the database. A test that writes removes its own rows |
| 9   | Teardown per file    | `testLifecycle.ts` `afterAll`                   | after the last test of a file    | Closes the worker, the cache, Redis and Prisma so Jest can exit                                                                        |
| 10  | Reporting            | `setup/reporter.ts`                             | after each test case             | Prints one coloured line per test: `✓` passed, `x` failed, `○` skipped, with the duration                                              |
| 11  | Final reset          | `npm run e2e:reset`                             | once, after Jest (only if green) | Empties every table. After a failed run the data is kept for debugging; the next `e2e:prepare` starts clean anyway                     |

What the database looks like at each point:

| Moment                        | State of the e2e database                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------------ |
| After `e2e:prepare`           | Migrated schema plus the complete seed, nothing else                                       |
| During a test                 | The seed, plus the rows created by the tests that already ran and did not clean up (a bug) |
| After a test                  | The seed again: the test removed what it created                                           |
| After a green `test:e2e:full` | Empty tables (the schema stays)                                                            |
| After a failed run            | Whatever the run left, kept for inspection                                                 |

### Why `loadEnv` Is Imported First

`.env.e2e` has to be loaded **before** anything creates the Prisma client, because `config/ormModule.ts` creates the `PrismaManager` the first time it is imported and the manager reads `DATABASE_URL` at that moment. Two mechanisms guarantee it:

- **Test files:** `loadEnv.ts` is listed in `setupFiles`, so it runs for each test file before the file's imports resolve.
- **Scripts:** `seed.ts` and `resetAll.ts` start with `import './loadEnv'`. It must stay the **first** import, otherwise the Prisma client may be created with the wrong `DATABASE_URL`.

`e2e:migrate` uses `dotenv-cli` (`dotenv -e .env.e2e -- prisma migrate deploy`) for the same reason: `prisma.config.ts` imports `dotenv/config`, which never overrides a variable that is already set, so Prisma uses the e2e `DATABASE_URL` and not the one from `.env`.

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

Because the volume persists, the schema is **not** rebuilt for every run: `e2e:migrate` only applies new migrations, and `e2e:reset` empties the tables.

### Environment Variables

The e2e variables live in `.env.e2e` at the project root. The most important one is `DATABASE_URL`, which must point to the e2e container, for example:

```
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5434/app_e2e
```

`.env.e2e` also needs `CLIENT_URL` (the mail templates build the links of their e-mails with it, even though nothing is sent), the Redis URL and the throwaway JWT secrets and expirations. Start from `.env.e2e.example`. The cache is off by default (`CACHE_ENABLED=false`) and `CACHE_REDIS_URL` points to database 1 of the e2e Redis; see [Caching](./cache.md#testing).

Two guards protect against pointing the tests at the wrong database: the name of the database in `DATABASE_URL` must contain `e2e`, and the database the client is really connected to must contain `e2e` as well. See [`assertE2eDatabase.ts`](#asserte2edatabasets). Both the seed and the reset run them before touching anything. They are the last line of defense, so still double-check `.env.e2e`.

`NODE_ENV=e2e` is set by the npm scripts. In this mode the global error handler behaves like production: errors that were not created with `AppError` become a generic 500 and no stack trace is sent. See [Error Handling](./error-handling.md#development-vs-production).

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

The seed does not use Redis. Mail jobs are created only by the tests, and the tests that read them clear the queue first.

## Directory Layout

```
src/e2e/
├── setup/                      # Lifecycle files, seed and low-level tools
│   ├── loadEnv.ts
│   ├── assertE2eDatabase.ts
│   ├── seed.constants.ts       # ids, counts and credentials of the seed
│   ├── seed.ts                 # npm run e2e:seed
│   ├── resetAll.ts             # npm run e2e:reset
│   ├── testLifecycle.ts
│   ├── waitForMailJob.ts
│   └── reporter.ts
├── helpers/                    # Reusable steps shared by test files
│   └── auth.helpers.ts         # {feature}.helpers.ts
└── auth/                       # One directory per feature
    └── *.e2e.spec.ts
```

## Setup Files

### `loadEnv.ts`

Listed in `setupFiles`, so it runs inside every test file's environment before the file's own imports. It only loads `.env.e2e`. The seed and reset scripts import it as their first line. See [Why `loadEnv` Is Imported First](#why-loadenv-is-imported-first).

### `assertE2eDatabase.ts`

Two safety checks, used by `seed.ts` and `resetAll.ts`. The reset truncates tables and the seed writes hundreds of rows, so a wrong database here could erase or pollute real data.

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

### `seed.constants.ts`

The single source of truth of the seed. `seed.ts` writes the rows from it and the test files read the same values from it, so a test never hardcodes an id, a count or a password. It exports:

| Export                                                        | Purpose                                                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `seedId(entity, n)`                                           | The deterministic UUID of row `n` (starting at 1) of an entity, for example `seedId('manga', 1)` |
| `SEED_COUNTS`, `TOTAL_CHAPTERS`, `TOTAL_PAGES`                | How many rows of each entity exist                                                               |
| `SEED_USERS`, `seedUser(n)`, `SEED_PASSWORD`                  | The named users, any generated user, and the plain-text password shared by all of them           |
| `SEED_ROLES`                                                  | The ids, names and slugs of `Admin`, `User` and `Guest`                                          |
| `PERMISSION_RESOURCES`, `PERMISSION_ACTIONS`                  | The permissions that are seeded (`<action>_<resource>`)                                          |
| `mangaName(n)`, `mangaSlug(n)`, `categoryName(n)`, ...        | The name, slug or title of row `n`                                                               |
| `chapterIndex(manga, number)`, `chapterSeedId(manga, number)` | The global index and the id of chapter `number` of manga `manga`                                 |
| `seedDate(n)`, `pad(n)`                                       | The `createdAt` of row `n` and zero-padding                                                      |
| `SEED_HOT_SPOTS`                                              | The ids of the author, category and manga that were built for pagination tests                   |

### `seed.ts`

Inserts the seed with the Prisma client in dependency order (roles, permissions, users, reference data, categories, authors, mangas, links, chapters, pages, posts, ratings, bookmarks, favorites) and logs how many rows each table received. It runs the safety guards first.

- Every table uses `createMany` with `skipDuplicates: true`. Running the seed twice therefore does no harm, but the clean way to start over is `npm run e2e:reset` followed by `npm run e2e:seed` (which is what `e2e:prepare` does).
- All users share one bcrypt hash of `SEED_PASSWORD` (hashing 55 passwords one by one would only slow the seed down).
- It uses the Prisma client directly, not the services, so it **bypasses** `BaseService`, the cache and the validation. That keeps it fast and exact; it also means the cache knows nothing about the seed (see [Troubleshooting](#troubleshooting)).

### `resetAll.ts`

Empties the database with `TRUNCATE ... RESTART IDENTITY CASCADE`. The table list is read from `pg_tables` **at runtime**, so a new table is covered without editing anything. It preserves only `_prisma_migrations`: roles, permissions and the other reference data are not kept, because `e2e:seed` creates them again. It runs the safety guards first and is **not** meant to be called from a test: the old per-test `resetDatabase()` no longer exists, because it would erase the seed that every other test depends on.

### `testLifecycle.ts`

Listed in `setupFilesAfterEnv`, so it is applied to every test file automatically; test files never import it. It registers one global `afterAll` that closes the resources the application opened on import:

1. `mailWorker.close()`
2. `cacheService.close()`
3. `RedisManager.getInstance().close()`
4. `PrismaManager.getInstance().disconnect()`

Without it Jest would not exit, because the open connections keep the process alive. If you add a new long-lived resource to the application (another queue, a cache client, a socket), close it here as well.

### `waitForMailJob.ts`

Two functions to work with the mail queue:

| Function                                                            | Purpose                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `waitForMailJob(predicate, timeoutMs = 5000, pollIntervalMs = 100)` | Polls the queue until a **completed** job whose data satisfies the predicate exists, and returns its data (`email`, `template`, `token`, ...). Rejects with `Timed out waiting for a matching mail job` |
| `clearMailQueue()`                                                  | Removes every job (`obliterate({ force: true })`). Call it in `beforeEach` of the tests that read mail jobs                                                                                             |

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

## The Seed Data

### What Is Seeded

| Entity                            | Rows          | Notes                                                                                                                                                                   |
| --------------------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| roles                             | 3             | `Admin`, `User`, `Guest`                                                                                                                                                |
| permissions                       | 24            | `add_`, `edit_` and `delete_` plus `author`, `category`, `chapter`, `comictype`, `manga`, `page`, `post`, `status`; **Admin has all of them**, User and Guest have none |
| users                             | 55            | 3 named users plus 52 generated ones (see [Seeded Users](#seeded-users))                                                                                                |
| statuses / comic types            | 4 / 5         | Reference data                                                                                                                                                          |
| categories                        | 55            | `Seed Category 01`, `seed-category-01`, ...                                                                                                                             |
| authors                           | 60            | `Seed Author 01`, ...                                                                                                                                                   |
| mangas                            | 60            | `Seed Manga 01`, `seed-manga-01`, ...; status and type rotate over the reference data; every 10th is `hot`                                                              |
| author-manga links                | 3 per manga   | Each manga has its own Author, author #1 as Author, and the next author as Artist                                                                                       |
| category-manga links              | 1-2 per manga | Category #1 plus one own category                                                                                                                                       |
| chapters                          | 178           | Manga #1 has 60, every other manga has 2                                                                                                                                |
| pages                             | 534           | 3 per chapter                                                                                                                                                           |
| posts                             | 55            | Written by the admin; the first 55 are linked to a manga; `status` alternates 0 and 1                                                                                   |
| ratings                           | 10            | Users 1 to 10 rate manga #1 (scores 1 to 5), for aggregation tests                                                                                                      |
| manga bookmarks / manga favorites | 5 / 3         | Belong to the regular user, on mangas 1 to 5 and 1 to 3                                                                                                                 |

The permission list is an assumption of the form `<action>_<resource>`, taken from `restrictTo('add_category')`. When a route uses `restrictTo` with a name that is not seeded, add its resource to `PERMISSION_RESOURCES`.

### Deterministic Ids and Ordering

- Every id is a fixed UUID built by `seedId(entity, n)`. The same row has the same id on every run, so a test can use `seedId('manga', 1)` without querying first. The ids are valid for `@IsUUID()`.
- `createdAt` of row `n` is `n` minutes after `2024-01-01T00:00:00Z`: **row 1 is the oldest and row N the newest**. The default sort is `createdAt DESC`, so the first item of a default list is the **last** seeded row. `sortOrder=ASC` returns row 1 first.
- Names, slugs and titles are zero-padded (`Seed Manga 07`) so that an alphabetical sort and a numeric sort agree.

### Relations Built for Pagination

With the default `limit` of 20 and 60 rows, a list has exactly 3 pages. The following relations were built so that nested lists can be paginated too (`SEED_HOT_SPOTS`):

| Scenario                              | What the seed provides                             |
| ------------------------------------- | -------------------------------------------------- |
| `/author/:authorId/type/Author/manga` | Author #1 is the Author of all 60 mangas           |
| `/category/:id/manga`                 | Category #1 holds all 60 mangas                    |
| Chapters of a manga                   | Manga #1 has 60 chapters (3 pages)                 |
| Last page that is not full            | 55 users, 55 categories and 55 posts: 20 + 20 + 15 |

### Seeded Users

| User                            | Role  | Verified | Use                                                                                   |
| ------------------------------- | ----- | -------- | ------------------------------------------------------------------------------------- |
| `SEED_USERS.admin`              | Admin | yes      | Routes behind `restrictTo(...)`; owns the mangas and chapters                         |
| `SEED_USERS.user`               | User  | yes      | A logged-in user without permissions (expect `403`); owns the bookmarks and favorites |
| `SEED_USERS.unverified`         | User  | no       | A login that must be refused                                                          |
| `seedUser(4)` to `seedUser(55)` | User  | yes      | Filler rows for user lists                                                            |

All of them share `SEED_PASSWORD`. It is a test-only credential: it exists only in a database whose name contains `e2e`.

### Changing the Seed

1. Add the constants (a count, a name function, an id) to `seed.constants.ts`.
2. Add the `createMany` to `seed.ts` **after** the tables its foreign keys point to.
3. Keep at least 50 rows for an entity whose list is paginated.
4. Run `npm run e2e:prepare` and check the logged counts.
5. Remember that adding rows changes totals: re-check the tests that assert `total`, `pages` or the first item of a default list.

When a schema change makes the seed fail (a new required column, a renamed table), fix `seed.ts` in the same commit as the migration.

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

To act as a **seeded** user (an admin for `restrictTo` routes, for example) add a helper that logs in through the same endpoint `signupVerifyAndLogin` uses, with the e-mail from `SEED_USERS` and `SEED_PASSWORD`, and returns the `cookieHeader`. Do not sign a new user up when the test only needs an existing one: a seeded login is faster and gives the user the role you need.

When a helper is useful in more than one test, move it into a `helpers` file instead of copying it between test files.

## Writing an E2E Test

### The Shared-Data Rules

Every test file sees the same seed, in the same database, one file after the other. These rules keep the files independent:

1. **Never reset the database from a test.** The seed has to survive the whole run.
2. **A read-only test may assert on the seed** (`total === SEED_COUNTS.mangas`, the first item of a default list, the ids of `seedId(...)`). Take the numbers from `seed.constants.ts`, never from a literal.
3. **A test that writes removes what it created**, in `afterEach` (or `afterAll` when one record serves the whole file), through the service or the repository and by id. Track the ids as the test creates them. Cleanup must not depend on the assertions passing.
4. **Do not change or delete a seeded row.** Create your own row and change that. If a test must touch a seeded row, restore it in `afterEach`.
5. **Give created rows names that cannot collide** with the seed or with other tests (unique suffix, and never the `Seed ` prefix). Unique columns (`slug`, `username`, `email`, `name` of categories) make a collision a `409`/`400`.
6. **Assert totals only against the seed.** A test that writes may leave the total off by one for the files that run after it if it forgets to clean up, which is exactly the failure rule 3 prevents. When a test needs a count while it holds its own rows, compare with the count taken before it started.
7. **Use `randomUser()` for users that a test creates**, as before. Sign-up tests leave users behind; they are emptied by the final reset and never counted by an assertion.
8. **A file whose behavior depends on the order of the others is broken.** Run it alone (`npm run test:e2e:argument -- <file>`) to check.

### Step by Step

1. **Pick the feature directory** under `src/e2e` (create it if it does not exist), for example `src/e2e/auth`.
2. **Create the file** with the suffix `.e2e.spec.ts`, for example `password-reset.e2e.spec.ts`. A file that ends only with `.spec.ts` is not run by any configuration.
3. **Import** `request` from `supertest`, `app` from `../../app`, the constants from `../setup/seed.constants` and, if the feature sends mail, `clearMailQueue` / `waitForMailJob`, plus the feature's helpers.
4. **Decide read-only or writing.** A read-only file needs no setup at all. A writing file declares the cleanup (see below).
5. **Arrange** with the seed constants and helpers, **act** with supertest, **assert** on the response and, when it matters, on the database.
6. If something is missing, **add a helper** to `{feature}.helpers.ts`; if the seed lacks a case, [extend the seed](#changing-the-seed).

### Skeleton: a Read-Only Test

No `beforeEach`, no cleanup: the seed is the arrange step.

```ts
import request from 'supertest'
import { app } from '../../app'
import { SEED_COUNTS, mangaName } from '../setup/seed.constants'

describe('GET /manga', () => {
  it('returns the first page of the default sort (newest first)', async () => {
    const res = await request(app).get('/api/v4/manga')

    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(20)
    expect(res.body.data[0].name).toBe(mangaName(SEED_COUNTS.mangas))
    expect(res.body.metadata).toMatchObject({
      page: 1,
      resultsNumber: 20,
      pages: 3,
      total: SEED_COUNTS.mangas
    })
  })

  it('returns the last page with the remaining rows', async () => {
    const res = await request(app).get('/api/v4/manga?page=3&limit=25')

    expect(res.status).toBe(200)
    expect(res.body.data).toHaveLength(SEED_COUNTS.mangas - 50)
  })

  it('rejects a limit above 100', async () => {
    const res = await request(app).get('/api/v4/manga?limit=101')

    expect(res.status).toBe(400)
  })
})
```

### Skeleton: a Test That Writes

The test creates through HTTP, asserts, and removes its own row whatever the outcome.

```ts
import request from 'supertest'
import { app } from '../../app'
import { categoryService } from '../../features/category/category.module'
import { SEED_COUNTS } from '../setup/seed.constants'
import { loginAsSeedAdmin } from '../helpers/auth.helpers' // a helper you add (see Helpers)

describe('POST /category', () => {
  const createdIds: string[] = []

  afterEach(async () => {
    // cleanup does not depend on the assertions passing
    for (const id of createdIds.splice(0)) {
      await categoryService.deleteById(id).catch(() => undefined)
    }
  })

  it('creates a category and lists it with the seeded ones', async () => {
    const { cookieHeader } = await loginAsSeedAdmin()
    const name = `Created ${Date.now()}`

    const created = await request(app)
      .post('/api/v4/category')
      .set('Cookie', cookieHeader)
      .send({ name, slug: `created-${Date.now()}` })

    expect(created.status).toBe(201)
    createdIds.push(created.body.data.id)

    const list = await request(app).get('/api/v4/category')

    expect(list.body.metadata.total).toBe(SEED_COUNTS.categories + 1)
  })
})
```

The count in the last assertion is valid because the test removes its row afterwards and nothing else runs in parallel (`--runInBand`).

### Patterns Used in the Existing Tests

| Pattern                              | Example                                                                                                       | Why                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Seed constants instead of literals   | `SEED_COUNTS.mangas`, `seedId('manga', 1)`, `mangaName(3)`                                                    | The test follows the seed when it changes                                                                                       |
| Full user journey through helpers    | `signupVerifyAndLogin()` instead of inserting rows by hand                                                    | Exercises the real flow and keeps tests readable                                                                                |
| Seeded login for permissions         | Log in as `SEED_USERS.admin` for a `restrictTo` route, as `SEED_USERS.user` to expect `403`                   | Gives the user the role the test needs without a sign-up flow                                                                   |
| Read tokens from the mail queue      | `waitForMailJob(...)` returns the verification or reset token                                                 | The test receives what a real user would receive by e-mail                                                                      |
| Fixture changes through repositories | `userRepository.update({ where, data })` to move `updatedAt` outside a cooldown or to expire a reset token    | Some situations (time passing) cannot be produced through the API; changing the row is a deliberate shortcut for **setup only** |
| Cleanup in `afterEach`               | Delete the rows the test created, by id                                                                       | The seed must be identical for the next test                                                                                    |
| Assert on the database               | Read the row with `userRepository.findOne(...)` to check that only a **hash** of the token is stored          | Proves behavior that the response does not show                                                                                 |
| Same response for different cases    | Unknown and unverified accounts get the same `202` as a valid account                                         | Prevents account enumeration                                                                                                    |
| Side effects of an action            | After a password reset the old refresh token stops working and the old password fails with `401`              | Checks the whole effect of a feature, not just its status code                                                                  |
| Boundary values                      | A password of exactly 8 characters is accepted, 3 characters is rejected; `limit=100` works, `101` is a `400` | Pins the validation rules                                                                                                       |
| Nothing sensitive in the response    | `JSON.stringify(res.body)` must not contain the new password                                                  | Guards against leaks                                                                                                            |
| One test, one created user           | A test that needs its own user creates it with `randomUser()`                                                 | Tests stay independent                                                                                                          |

Tests that cover caching turn the cache on for themselves (`cacheService.setEnabled(true)`) and flush it themselves; see [Caching](./cache.md#testing).

Use repositories and services only to **prepare** a situation, to **inspect** the result or to **clean up**. The behavior under test itself must always go through HTTP.

## Running E2E Tests

```bash
# 1. start the dependencies once
docker compose up -d postgres-e2e redis-e2e

# 2. the whole cycle: migrate, reset, seed, run all tests, reset
npm run test:e2e:full

# 3. or prepare once and run parts of it as often as you want
npm run e2e:prepare
npm run test:e2e
npm run test:e2e:auth
npm run test:e2e:argument -- src/e2e/manga
npm run test:e2e:argument -- src/e2e/auth/password-reset.e2e.spec.ts
npm run test:e2e:argument -- -t "password reset"

# 4. when you are done
npm run e2e:reset
```

| Script                  | What it does                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `npm run e2e:migrate`   | `prisma migrate deploy` against the e2e database                                            |
| `npm run e2e:seed`      | Inserts the seed (idempotent, but see [`seed.ts`](#seedts))                                 |
| `npm run e2e:reset`     | Empties every table except `_prisma_migrations`                                             |
| `npm run e2e:prepare`   | `e2e:migrate`, then `e2e:reset`, then `e2e:seed`: a clean, seeded database                  |
| `npm run test:e2e`      | Runs Jest only; it does **not** prepare the database                                        |
| `npm run test:e2e:full` | `e2e:prepare`, `test:e2e`, then `e2e:reset` (the final reset runs only when the tests pass) |

The test script adds `--runInBand` (test files run one after the other, which is required because they share one database) and `--detectOpenHandles` (Jest reports resources that were not closed). `test:e2e` needs a prepared database: run `e2e:prepare` first, or the pagination tests find nothing.

The output shows one line per test:

```
✓ POST /password-forget › returns 202 and queues a reset email ... (412 ms)
x PATCH /password-reset/:token › rejects an expired token with 400 (95 ms)
○ ...
```

## Troubleshooting

| Symptom                                                                                     | Likely cause                                                                                               | Fix                                                                                                                   |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Lists are empty, `total` is `0`, a seeded login returns `401`                               | The database was not seeded (Jest was started directly), or it was reset after a green run                 | `npm run e2e:prepare`, then run the tests again                                                                       |
| A `total` is off by one (or more) and only after some other file ran                        | An earlier test created a row and did not remove it                                                        | Add the cleanup (rule 3); run `e2e:prepare` to get a clean database again                                             |
| Everything is empty in the middle of a run                                                  | A test (or an old `beforeEach`) still calls `resetDatabase()`, or runs a truncate                          | Remove the call: the database is only emptied by `e2e:reset`                                                          |
| `e2e:seed` fails with a unique constraint error                                             | The database already holds rows that conflict with the seed (a test left a row with a seeded slug or name) | `npm run e2e:prepare` (it resets first). Never give a test row a seeded name                                          |
| `e2e:seed` fails with a foreign key or a missing column error                               | The schema changed and the seed did not follow, or the migration was not applied                           | Run `npm run e2e:migrate`, then update `seed.ts` and `seed.constants.ts`                                              |
| `Timed out waiting for a matching mail job`                                                 | The predicate matches the wrong job or no job; the worker is not processing; Redis is down                 | Add `data.template === '...'` to the predicate, check the e-mail address, check that Redis and the worker are running |
| `NODE_ENV is "...", expected "e2e"` or `Database "..." does not look like the e2e database` | `.env.e2e` is missing or points to another database, or the script was not started through npm             | Fix `DATABASE_URL` in `.env.e2e` and use the npm scripts                                                              |
| `Connected to "...", which is not an e2e database`                                          | The client connects to a different database than `DATABASE_URL` says                                       | Check that `import './loadEnv'` is the first import of the script, and which database `PrismaManager` really uses     |
| Connection refused on port 5434                                                             | The `postgres-e2e` container is not running or not healthy yet                                             | `docker compose up -d postgres-e2e` and wait for `healthy`                                                            |
| Jest does not exit / "did not exit one second after the test run"                           | A resource was opened and never closed                                                                     | Close it in `testLifecycle.ts`; run with `--detectOpenHandles` to find it                                             |
| A test passes alone but fails with the others                                               | State leaks between tests (no cleanup, a changed seeded row, shared users)                                 | Apply the [shared-data rules](#the-shared-data-rules)                                                                 |
| A cached read shows old data (a test with the cache on)                                     | The cache holds entries of an earlier test or run, and the seed bypasses the services                      | Call `await cacheService.flush()` in the `beforeEach` and `afterAll` of that test file                                |
| A new test file never runs                                                                  | The file name does not end with `.e2e.spec.ts`, or it is outside `src/e2e`                                 | Rename it                                                                                                             |
| A test needs reference rows (roles, permissions) and finds none                             | The row is not in the seed                                                                                 | Add it to `seed.constants.ts` and `seed.ts`                                                                           |
| Test times out after 30 seconds                                                             | A hanging request, an unresolved promise, or a missing `await`                                             | Check the awaits and the application logs                                                                             |
| Unexpected generic 500 with no details                                                      | `NODE_ENV=e2e` makes the error handler hide unexpected errors                                              | Read the error printed by the server log (`ERROR:`)                                                                   |

## Rules of Thumb

- Prepare the database once (`e2e:prepare`), reset it once (`e2e:reset`); never inside a test.
- Take counts, ids, names and credentials from `seed.constants.ts`.
- A test that writes removes its own rows in `afterEach`, by id, even when it fails.
- Never modify or delete a seeded row; create your own.
- Clear the mail queue in the `beforeEach` of the tests that use it; do not use fixed delays, wait for something observable (`waitForMailJob`).
- Keep the **behavior** under test on the HTTP side; use repositories only for setup, inspection and cleanup.
- Put repeated steps in `{feature}.helpers.ts`.
- Be specific in mail predicates (e-mail **and** template).
- Close every new long-lived resource in `testLifecycle.ts`.
- Keep `import './loadEnv'` as the first line of every script that touches the database.
- Never point `.env.e2e` at a development or production database: the reset truncates tables. The guards in `assertE2eDatabase.ts` refuse to run against a database whose name does not contain `e2e`, but they are a safety net, not a replacement for a correct `.env.e2e`.
- The seed password is a test credential. Never reuse it, and never run the application in `e2e` mode on a reachable server.

## Summary

- `npm run test:e2e:full` migrates, resets and seeds the e2e database, runs Jest with `NODE_ENV=e2e`, one test file at a time, and resets the database when everything passed.
- There is no `globalSetup`: `seed.ts` and `resetAll.ts` run as npm scripts and share the safety guards with the tests; `loadEnv` sets the environment before anything creates the Prisma client.
- The seed holds at least 50 rows of every paginated entity, with deterministic ids and `createdAt` that grows with the index; `seed.constants.ts` is the only place tests read ids, counts and credentials from.
- Tests share the seed: read-only tests assert on it, tests that write clean up their own rows by id and never touch seeded rows.
- `testLifecycle` closes the worker, the cache, Redis and Prisma after each file, and `reporter` prints one line per test.
- Test files live in `src/e2e/<feature>/`, end with `.e2e.spec.ts`, and share steps through `src/e2e/helpers/{feature}.helpers.ts`.
