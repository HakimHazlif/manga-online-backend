# Manga Online: Backend API

A REST API for a manga reading website: manga, chapters and pages, authors and categories, ratings, bookmarks, comments, posts, users with authentication (JWT and OAuth) and roles with permissions. The project is a **refactoring of an older website**, so it also contains the tools to migrate the old MySQL data to PostgreSQL.

**Tech stack**

| Area            | Technology                                                                                                                    |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Runtime         | Node.js 24, TypeScript 5.9, Express 5                                                                                         |
| Database access | Prisma 7 with the `@prisma/adapter-pg` driver adapter (PostgreSQL); a TypeORM 0.3 adapter; `mysql2` for the legacy MySQL data |
| Cache and queue | Redis (a dedicated instance for the cache), and BullMQ for the mail queue                                                     |
| Real time       | Socket.IO                                                                                                                     |
| Authentication  | JWT (`jsonwebtoken`), `bcrypt`, OAuth (Google and X)                                                                          |
| Validation      | `class-validator`, `class-transformer`, `reflect-metadata`                                                                    |
| Security        | `helmet`, `cors`, `hpp`, `express-rate-limit`, `cookie-parser`, DOMPurify with jsdom for sanitizing HTML                      |
| Uploads         | `multer` and `sharp`                                                                                                          |
| Mail            | `nodemailer`, Pug templates, `html-to-text`; SMTP providers (Brevo in production)                                             |
| HTTP client     | `axios`                                                                                                                       |
| Tests           | Jest 30, ts-jest, supertest                                                                                                   |
| Tooling         | Docker Compose, ESLint 10 with typescript-eslint, Prettier, nodemon, tsx, cross-env                                           |

**Architecture in one paragraph.** The application is layered (routes → controllers → services → repositories) and depends on ORM-agnostic contracts, so the ORM can be changed without touching the business logic. New features follow a fixed recipe built on base classes. Start with [Architecture](./docs/architecture.md) and [How to Add a New Feature](./docs/add-feature.md).

## Table of Contents

- [Documentation](#documentation)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Databases](#databases)
- [Environment Variables](#environment-variables)
  - [`.env`](#env)
  - [`.env.e2e`](#enve2e)
- [Docker Setup](#docker-setup)
- [Scripts](#scripts)
- [Testing](#testing)
- [Production Build](#production-build)
- [Mail](#mail)

## Documentation

All documents are in the [`docs/`](./docs) directory.

| Document                                                             | What it covers                                                                     |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| [Architecture](./docs/architecture.md)                               | ORM ports and adapters, the layered request lifecycle                              |
| [Repository Layer](./docs/repository-layer.md)                       | The `IBaseRepository` contract and the ORM adapters                                |
| [Service Layer](./docs/service-layer.md)                             | `BaseService`, business logic, loading relations                                   |
| [Controller Layer](./docs/controller-layer.md)                       | `BaseController`, handlers and middleware                                          |
| [FindOptions and FindOptionsBuilder](./docs/find-options-builder.md) | The ORM-agnostic query objects                                                     |
| [Query Parameters](./docs/query-params.md)                           | Filters, pagination and sorting                                                    |
| [How to Add a New Feature](./docs/add-feature.md)                    | Step-by-step guide for a new feature                                               |
| [Error Handling](./docs/error-handling.md)                           | `AppError`, `catchAsync` and the global error handler                              |
| [Response Handling](./docs/response-handling.md)                     | The response classes and the response format                                       |
| [Mail System](./docs/mail.md)                                        | The mail queue, worker, templates and how to add a new mail                        |
| [Caching](./docs/cache.md)                                           | The Redis cache: policies, versioned keys, invalidation, configuration and testing |
| [Aggregation](./docs/aggregation.md)                                 | Counts, sums, averages, minimums and maximums with `IBaseRepository.aggregate`     |
| [Transactions](./docs/transactions.md)                               | Running several writes atomically with `OrmModule.getTransactionManager()`         |
| [Testing Guide](./docs/testing.md)                                   | Unit tests, Jest configuration and the test scripts                                |
| [End-to-End Testing](./docs/e2e-testing.md)                          | The e2e test flow and lifecycle                                                    |
| [Data Migration](./docs/data-migration.md)                           | Migrating the legacy MySQL data to PostgreSQL with UUIDs                           |

Planned documents: the user feature (authentication and OAuth), the comment feature and the image uploaders.

## Prerequisites

| Tool    | Version                                      | Used for                                    |
| ------- | -------------------------------------------- | ------------------------------------------- |
| Node.js | 24 (enforced by `engines` in `package.json`) | Running the application and the scripts     |
| npm     | The version that ships with Node.js          | Installing packages and running the scripts |
| Docker  | Docker Engine with Compose v2                | PostgreSQL, MySQL and Redis containers      |
| Git     | any recent version                           | Cloning the repository                      |

## Quick Start

```bash
# 1. Get the code and the packages
git clone <repository-url>
cd <project-folder>
npm install

# 2. Create your environment file, then edit the values (see "Environment Variables")
cp .env.example .env

# 3. Start the databases and Redis
npm run docker:up
docker compose ps              # wait until the services are "healthy"

# 4. Generate the Prisma client and create the tables
npx prisma generate
npx prisma migrate deploy

# 5. Start the development server
npm run dev
```

On Windows without Git Bash, use `copy .env.example .env` for step 2.

Optional steps:

- Import the legacy data of the old website: see [Data Migration](./docs/data-migration.md).
- Run the tests: see [Testing](#testing).

## Project Structure

```
.
├── prisma/
│   ├── generated/            # the generated Prisma client
│   ├── migrations/           # Prisma migrations
│   └── schema/               # Prisma schema files
├── docs/                     # project documentation
├── database/                 # legacy MySQL data: SQL files and the seed script
└── src/
    ├── adapters/
    │   ├── prisma/           # Prisma repository adapter, PrismaManager, error handlers, data migration
    │   ├── redis/            # Redis cache store
    │   └── typeorm/          # TypeORM repository adapter and entities
    ├── common/               # shared base classes: filter.params.ts, pagination.params.ts, sorting.params.ts
    │   └── interfaces/       # HttpError.d.ts, HttpRequest.d.ts
    ├── config/               # configuration and instances (ormModule, ...)
    ├── core/
    │   ├── builders/         # FindOptionsBuilder
    │   ├── cache/            # CacheService, cache policies and key hashing
    │   ├── constants/
    │   ├── factory/          # OrmModuleFactory
    │   ├── ports/            # ORM contracts: IBaseRepository, OrmModule, RepoRegistry
    │   ├── controllers/      # BaseController
    │   └── services/         # BaseService
    ├── e2e/                  # end-to-end tests, their setup files and helpers
    ├── features/             # one directory per feature (see below)
    ├── middlewares/
    ├── queue/                # message queue (mail jobs)
    ├── utils/
    │   ├── error/            # AppError.ts, error.helper.ts
    │   ├── imageUploaders/
    │   ├── mail/             # SMTP providers and templates
    │   ├── response/         # OkResponse.ts, CreatedResponse.ts, ...
    │   └── ...               # other helper files
    ├── view/                 # Pug templates
    ├── app.ts                # the Express application
    └── server.ts             # starts the server
```

### Feature Directories

Every feature lives in its own directory under `src/features/` and follows the same rules:

```
src/features/<feature>/
├── dto/                      # DTOs
├── enums/                    # enums
├── utils/                    # utilities, only if the feature needs them
├── <feature>.controller.ts
├── <feature>.interface.d.ts
├── <feature>.module.ts
├── <feature>.route.ts
└── <feature>.service.ts
```

This structure is flexible: add any directory a feature needs, as long as it has a clear meaning (for example `providers/` inside `oauth`).

A feature can contain **sub-features**: the `user` directory has its own files plus the `auth` and `oauth` features, and `chapter` can contain `page`.

The `comment` feature is more special than the others, because it is more a structure than a simple feature. It will have its own document. The image uploaders in `src/utils/imageUploaders` will be documented separately as well.

To create a feature, follow [How to Add a New Feature](./docs/add-feature.md).

## Databases

The application uses **PostgreSQL** (through Prisma) with UUID primary keys. **MySQL** only holds the legacy data of the old website and is the source of the one-time data migration. See [Data Migration](./docs/data-migration.md) and [Docker Setup](#docker-setup).

## Environment Variables

The application needs a `.env` file; the end-to-end tests need a `.env.e2e` file. Both are read from the root directory.

### `.env`

1. Copy the committed template and edit it:

   ```bash
   cp .env.example .env
   ```

2. Replace every placeholder with your own value. Never commit real secrets.
3. Make sure Git ignores your real file but still tracks the templates:

   ```.gitignore
   node_modules/
   .env*
   !.env.example
   !.env.e2e.example
   *.log
   ```

4. Each time you change an environment variable, restart the application.

Notes:

- The ports in `DATABASE_URL` (`5433`) and `REDIS_URL` (`6380`) are the **host** ports published by Docker (see [Docker Setup](#docker-setup)), not the default `5432` and `6379`.
- Set `JWT_ACCESS_EXPIRATION` and `JWT_REFRESH_EXPIRATION` as **numbers**, because they are parsed with `parseInt` and the unit is appended by the application: minutes for the access token and days for the refresh token. For example, **15** becomes `15m` and `15d`.

| Variable                                                                     | Required             | Description                                                                                         | Development vs production                                                                                                                                  |
| ---------------------------------------------------------------------------- | -------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                                   | Yes                  | Environment mode: `development`, `production` or `e2e`                                              | `start:prod` sets `production` and the e2e scripts set `e2e`. In production (and `e2e`) the error handler hides unexpected errors behind a generic message |
| `PORT`                                                                       | Yes                  | The port the server listens on                                                                      | Any free port locally; the port your server or proxy expects in production                                                                                 |
| `CLIENT_URL`                                                                 | Yes                  | The address of the front end; used to build the links in e-mails (confirmation, password reset)     | `http://localhost:3000` locally; the public front-end address in production                                                                                |
| `DOCKER_IP`                                                                  | Docker               | The address the PostgreSQL and MySQL ports are bound to                                             | Keep `127.0.0.1`; never expose the databases publicly                                                                                                      |
| `REDIS_PASSWORD`                                                             | Docker               | Password of the Redis container                                                                     | Use a strong, different password in production                                                                                                             |
| `REDIS_URL`                                                                  | Yes                  | Redis connection URL (the mail queue)                                                               | Local: host port `6380`. Production: the URL of the production Redis                                                                                       |
| `CACHE_ENABLED`                                                              | No                   | `true` turns the cache on; anything else (or unset) leaves it off                                   | `true` in development and production; `false` in the e2e tests by default                                                                                  |
| `CACHE_REDIS_URL`                                                            | When the cache is on | URL of the Redis dedicated to the cache (see [Caching](./docs/cache.md))                            | Local: host port `6382`. Production: a separate Redis with `allkeys-lru`                                                                                   |
| `CACHE_REDIS_PASSWORD`                                                       | Docker               | Password of the `redis-cache` container                                                             | Use a strong password in production                                                                                                                        |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`                          | Docker               | Credentials and name of the PostgreSQL container                                                    | Strong credentials in production                                                                                                                           |
| `DATABASE_URL`                                                               | Yes                  | PostgreSQL connection URL used by Prisma (`connection_limit` and `pool_timeout` tune the pool)      | Local: host port `5433`. Production: the production database URL                                                                                           |
| `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` | Legacy data only     | The MySQL container and the connection used by the seed and migration scripts                       | Local only; MySQL is not used in production                                                                                                                |
| `MYSQL_DATABASE_URL`                                                         | Legacy data only     | MySQL connection URL                                                                                | Local only                                                                                                                                                 |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_VERIFICATION_SECRET`         | Yes                  | Secrets that sign the access, refresh and e-mail verification tokens                                | Use long random values, **different** for every environment                                                                                                |
| `JWT_ACCESS_EXPIRATION`                                                      | Yes                  | Access token lifetime, a number of **minutes**                                                      | Short in production                                                                                                                                        |
| `JWT_REFRESH_EXPIRATION`                                                     | Yes                  | Refresh token lifetime, a number of **days**                                                        |                                                                                                                                                            |
| `JWT_VERIFICATION_EXPIRATION`, `JWT_RESET_PASSWORD_EXPIRATION`               | Yes                  | Lifetime of the tokens sent in the verification and password-reset e-mails (the template uses `20`) |                                                                                                                                                            |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`            | OAuth only           | Google OAuth credentials and callback URL                                                           | The redirect URI must match the one registered with the provider: `localhost` locally, your domain in production                                           |
| `X_CLIENT_ID`, `X_CLIENT_SECRET`, `X_REDIRECT_URI`                           | OAuth only           | X OAuth credentials and callback URL                                                                | Same as Google                                                                                                                                             |
| `X_API_KEY`, `X_KEY_SECRET`, `X_BEARER_TOKEN`, `X_ACCESS_TOKEN_SECRET`       | X API only           | Credentials of the X API                                                                            |                                                                                                                                                            |
| `EMAIL_FROM`                                                                 | Yes                  | The sender address of the application's e-mails                                                     |                                                                                                                                                            |
| `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USERNAME`, `EMAIL_PASSWORD`               | Development          | SMTP provider used in development mode                                                              | Not used in production or in the e2e tests                                                                                                                 |
| `BREVO_HOST`, `BREVO_PORT`, `BREVO_USERNAME`, `BREVO_PASSWORD`               | Production           | Brevo SMTP provider used in production mode                                                         | Not used in development or in the e2e tests                                                                                                                |

### `.env.e2e`

The end-to-end tests read their own file, `.env.e2e`, which points to the **dedicated e2e containers** and uses throwaway secrets. Create it from the committed template:

```bash
cp .env.e2e.example .env.e2e
```

```env
NODE_ENV=e2e

# Dedicated e2e services (see "Docker Setup"). NEVER point these at dev or prod.
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5434/app_e2e"
REDIS_URL="redis://:redis_e2e@127.0.0.1:6381"

# Front-end address used to build the links in e-mails (nothing is sent in e2e mode)
CLIENT_URL=http://localhost:3000

# Cache: off by default in the e2e tests (the cache tests turn it on).
# It uses database 1 of the e2e Redis, away from the mail queue (database 0).
CACHE_ENABLED=false
CACHE_REDIS_URL="redis://:redis_e2e@127.0.0.1:6381/1"

# Throwaway secrets: never reuse real dev or prod secrets here.
JWT_ACCESS_SECRET=e2e-access-secret
JWT_ACCESS_EXPIRATION=1
JWT_REFRESH_SECRET=e2e-refresh-secret
JWT_REFRESH_EXPIRATION=1
JWT_VERIFICATION_SECRET=e2e-verification-secret
JWT_VERIFICATION_EXPIRATION=1
JWT_RESET_PASSWORD_EXPIRATION=1
```

| Variable                           | Value in the template                                     | Why                                                                                                            |
| ---------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                         | `e2e`                                                     | Enables the e2e mode (the npm scripts set it as well)                                                          |
| `DATABASE_URL`                     | `postgres-e2e` container, port `5434`, database `app_e2e` | The tests **truncate tables**. The database name must contain `e2e`: the safety guards refuse to run otherwise |
| `REDIS_URL`                        | `redis-e2e` container, port `6381`, password `redis_e2e`  | The tests empty the mail queue before every test, so they must never share the development Redis (port `6380`) |
| `CLIENT_URL`                       | `http://localhost:3000`                                   | The mail templates build their links with it, even though nothing is sent                                      |
| `CACHE_ENABLED`, `CACHE_REDIS_URL` | `false`, database 1 of `redis-e2e`                        | The cache is off unless a test turns it on; it never shares a database with the mail queue                     |
| `JWT_*_SECRET`                     | made-up values                                            | Test-only secrets                                                                                              |
| `JWT_*_EXPIRATION`                 | `1`                                                       | Short lifetimes: 1 minute for the access token, 1 day for the refresh token (see the units above)              |

No SMTP settings are needed: e-mails are not sent in e2e mode, and the tests read the tokens from the mail queue.

Start the e2e containers (`docker compose up -d postgres-e2e redis-e2e`) before running the tests. How the file is loaded, and the full test lifecycle, are described in [End-to-End Testing](./docs/e2e-testing.md).

## Docker Setup

The backing services (databases and Redis) run in Docker containers defined in `docker-compose.yml`, so the only thing you have to install on your machine is Docker.

### Requirements

- Docker Engine with Docker Compose v2 (the `docker compose` command)
- A `.env` file in the root directory (see [Environment Variables](#environment-variables)). Compose reads it automatically.

### Services

| Service        | Container                  | Host address        | Purpose                                                              | Data volume                                       |
| -------------- | -------------------------- | ------------------- | -------------------------------------------------------------------- | ------------------------------------------------- |
| `postgres`     | `manga_online`             | `${DOCKER_IP}:5433` | Main PostgreSQL database (used through Prisma)                       | `postgres_data`                                   |
| `mysql`        | `manga_online_mysql`       | `${DOCKER_IP}:3306` | MySQL database                                                       | none (data is lost when the container is removed) |
| `redis`        | `manga_online_redis`       | `127.0.0.1:6380`    | Redis: cache and mail queue                                          | `redis_data`                                      |
| `redis-cache`  | `manga_online_redis_cache` | `127.0.0.1:6382`    | Redis dedicated to the cache (`allkeys-lru`, 128 MB, no persistence) | none                                              |
| `postgres-e2e` | `manga_online_e2e`         | `127.0.0.1:5434`    | Isolated PostgreSQL database for e2e tests                           | `postgres_e2e_data`                               |
| `redis-e2e`    | `manga_online_redis_e2e`   | `127.0.0.1:6381`    | Isolated Redis for e2e tests                                         | none (persistence is disabled)                    |

> **Host ports and container ports.** Inside their containers PostgreSQL and Redis listen on their default ports (`5432`, `6379`). On your machine they are published on `5433` and `6380`, so they do not clash with a PostgreSQL or Redis already installed locally. Always use the **host** ports in connection URLs.

All published ports are bound to `127.0.0.1` (or to `DOCKER_IP`, which must be `127.0.0.1` unless you know what you are doing), so the services are reachable from your machine only. Never expose them publicly.

### Variables Used by Compose

| Variable                                            | Used by             | Notes                                                                                |
| --------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------ |
| `DOCKER_IP`                                         | `postgres`, `mysql` | The address the ports are bound to; use `127.0.0.1`                                  |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | `postgres`          | Credentials of the main database (also used by the health check)                     |
| `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`    | `mysql`             | `MYSQL_PASSWORD` is also used as the root password                                   |
| `REDIS_PASSWORD`                                    | `redis`             | The name must be exactly `REDIS_PASSWORD`; Redis refuses to start without a password |

The e2e services (`postgres-e2e`, `redis-e2e`) do **not** read `.env`: their credentials are fixed in `docker-compose.yml` (`postgres` / `postgres` / `app_e2e`, and the Redis password `redis_e2e`) because they only contain disposable test data and are reachable from your machine only. Never reuse these credentials anywhere else.

### Start the Services

```bash
npm run docker:up                      # start every service (docker compose up -d)
docker compose up -d postgres redis    # or start only what you need
docker compose ps                      # check the state of the services
```

`postgres`, `redis` and the e2e services have health checks: wait until `docker compose ps` shows them as `healthy` before starting the application. `mysql` has no health check, so give it a few seconds on the first start.

Typical first run:

1. Create the `.env` file.
2. `npm run docker:up`
3. Wait until the services are healthy.
4. Apply the database migrations (see below).
5. `npm run dev`

### Stop the Services

```bash
docker compose stop      # stop the containers, keep everything
docker compose down      # remove the containers, keep the data volumes
npm run docker:down      # docker compose down -v: removes the containers AND the data volumes
```

> **Warning:** `npm run docker:down` runs `docker compose down -v`, which **deletes the data volumes** (`postgres_data`, `redis_data`, `postgres_e2e_data`). Use `docker compose down` when you want to keep your data.

### Open a Database Shell

```bash
npm run docker:postgres:exec    # psql inside the manga_online container
npm run docker:mysql:exec       # mysql client inside the manga_online_mysql container
```

Both scripts read the credentials from `.env`, so they need a Bash-compatible shell (Linux, macOS, WSL or Git Bash).

### Database Scripts

| Script                          | What it does                                                                                                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run migrate:dev -- <name>` | Creates and applies a Prisma migration (`prisma migrate dev --name <name>`); the name is required                                                                                |
| `npm run migrate:uuid`          | Runs the data migration script `src/adapters/prisma/migration/migrate.ts`                                                                                                        |
| `npm run seed:mysql`            | Compiles and runs `database/uploadToDatabase.ts` to load the legacy data into MySQL. Add `-- --clean` to drop every table first (see [Data Migration](./docs/data-migration.md)) |

### Containers for E2E Tests

The end-to-end tests use their own database and Redis, so they never touch development data:

```bash
docker compose up -d postgres-e2e redis-e2e
npm run test:e2e
```

`npm run start:e2e` starts the server with `NODE_ENV=e2e`, which is useful to try the application manually against the e2e services. See [End-to-End Testing](./docs/e2e-testing.md) for the details.

### Troubleshooting

| Problem                                         | Cause and fix                                                                                                                                                    |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `port is already allocated`                     | Another program uses the host port (`5433`, `3306`, `6380`, `5434`, `6381`). Stop it or change the published port in `docker-compose.yml`                        |
| Redis container exits right after starting      | `REDIS_PASSWORD` is missing or misspelled in `.env`                                                                                                              |
| `Connection refused` from the application       | The service is not running or not healthy yet (`docker compose ps`), or the URL uses a container port (`5432`, `6379`) instead of the host port (`5433`, `6380`) |
| All data disappeared                            | `npm run docker:down` removes the volumes. MySQL has no volume at all, so its data is also lost when the container is removed                                    |
| `ERR unknown command 'FLUSHALL'` (or `FLUSHDB`) | Intended: both commands are disabled in the `redis` service to protect data                                                                                      |

## Scripts

| Group    | Script                                | What it does                                                                                             |
| -------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Run      | `npm run dev`                         | Starts the development server with automatic reload (`nodemon src/server.ts`)                            |
| Run      | `npm start`                           | Runs the compiled build (`node dist/server.js`); run `npm run build` first                               |
| Run      | `npm run start:prod`                  | Starts the server with `NODE_ENV=production` (from the TypeScript source)                                |
| Run      | `npm run start:e2e`                   | Starts the server with `NODE_ENV=e2e`, for trying the application manually against the e2e services      |
| Build    | `npm run build`                       | Compiles TypeScript to JavaScript in `dist/` (`tsc`)                                                     |
| Quality  | `npm run lint`                        | Checks the code with ESLint                                                                              |
| Quality  | `npm run lint:fix`                    | Checks the code and fixes what can be fixed automatically                                                |
| Quality  | `npm run format`                      | Formats the whole project with Prettier                                                                  |
| Test     | `npm test`                            | Runs the unit tests                                                                                      |
| Test     | `npm run test:e2e`                    | Runs all end-to-end tests with `NODE_ENV=e2e`, one file at a time                                        |
| Test     | `npm run test:e2e:auth`               | Runs only the e2e tests in `src/e2e/auth`                                                                |
| Test     | `npm run test:e2e:argument -- <args>` | Runs the e2e tests and forwards extra Jest arguments (a path, `-t "name"`, ...)                          |
| Docker   | `npm run docker:up`                   | Starts every container (`docker compose up -d`)                                                          |
| Docker   | `npm run docker:down`                 | Stops the containers **and deletes their data volumes** (`docker compose down -v`)                       |
| Docker   | `npm run docker:postgres:exec`        | Opens a `psql` shell in the PostgreSQL container                                                         |
| Docker   | `npm run docker:mysql:exec`           | Opens a `mysql` shell in the MySQL container                                                             |
| Database | `npm run migrate:dev -- <name>`       | Creates and applies a Prisma migration; the migration name is required                                   |
| Database | `npm run migrate:uuid`                | Migrates the legacy MySQL data to PostgreSQL with UUIDs (see [Data Migration](./docs/data-migration.md)) |
| Database | `npm run seed:mysql`                  | Loads the legacy SQL files into MySQL; add `-- --clean` to drop every table first                        |

## Testing

| Command                                   | What it runs                                          | Needs                                              |
| ----------------------------------------- | ----------------------------------------------------- | -------------------------------------------------- |
| `npm test`                                | Unit tests (`*.spec.ts`, next to the files they test) | Nothing                                            |
| `npm run test:e2e`                        | End-to-end tests (`src/e2e/**/*.e2e.spec.ts`)         | `.env.e2e`, `postgres-e2e` and `redis-e2e` running |
| `npm run test:e2e:auth`                   | The e2e tests of one feature folder                   | The same as above                                  |
| `npm run test:e2e:argument -- -t "reset"` | E2E tests filtered by a Jest argument                 | The same as above                                  |

```bash
# run the e2e tests
docker compose up -d postgres-e2e redis-e2e
cp .env.e2e.example .env.e2e      # first time only
npm run test:e2e
```

Details: [Testing Guide](./docs/testing.md) for the unit tests and the Jest configuration, and [End-to-End Testing](./docs/e2e-testing.md) for the e2e flow, helpers and how to write a test.

## Production Build

1. In `package.json`, specify the main file where the server will start:

```json
{
  "name": "backend",
  "version": "1.0.0",
  "description": "",
  "main": "dist/server.js"
  /* ... other properties */
}
```

- The main file should point to the compiled JavaScript output (usually in `dist/`), not the TypeScript source.

2. Ensure there are `"start": "node dist/server.js"` and `"build": "tsc"` scripts in `package.json`:

```json
{
  "name": "backend",
  "version": "1.0.0",
  "description": "",
  "main": "dist/server.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/server.js" /* start compiled JS */,
    "dev": "nodemon src/server.ts" /* development with TS */,
    "start:prod": "cross-env NODE_ENV=production nodemon src/server.ts"
    /* ... other scripts */
  }
  /* ... rest properties */
}
```

3. In the terminal, compile `TypeScript` to `JavaScript`:

```bash
npm run build
```

- This will generate the `dist/` folder containing the `JavaScript` files.

4. To run the server:

```bash
npm start
```

Also, you could run the `development` environment:

```bash
npm run dev
```

Or the `production` environment:

```bash
npm run start:prod
```

## Mail

E-mails (account confirmation, password reset, e-mail change) are sent **asynchronously**: a request handler adds a job to the mail queue (BullMQ on Redis) and a worker renders a Pug template and sends the message, so sending an e-mail never blocks a request. The worker runs inside the API process: `app.ts` starts it and `server.ts` closes it during the graceful shutdown.

| Part             | Location          | Notes                                                                                                               |
| ---------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------- |
| Mail module      | `src/utils/mail/` | `Mail.ts` (nodemailer), `MailProcessor.ts` (renders and sends), `MailTemplate.ts` (templates)                       |
| Queue and worker | `src/queue/`      | `mail.queue.ts` and `mail.worker.ts`                                                                                |
| Pug templates    | `src/view/email/` | One Pug file per mail                                                                                               |
| SMTP provider    | `.env`            | `EMAIL_*` variables in development, `BREVO_*` variables in production; the e2e tests send nothing (`jsonTransport`) |

To add a new mail template: create the Pug file, add its name to `TemplateNames`, write the template class, add a `case` in `MailProcessor.sendMail`, and queue the job from your handler. The full guide, with code, is in [Mail System](./docs/mail.md).
