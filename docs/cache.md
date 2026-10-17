# Caching

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [How a Read Works](#how-a-read-works)
- [Keys, Versions and Invalidation](#keys-versions-and-invalidation)
- [Opting a Service In](#opting-a-service-in)
  - [What to Cache](#what-to-cache)
  - [Declaring Dependencies](#declaring-dependencies)
- [Using the Cache in a Route](#using-the-cache-in-a-route)
- [What `BaseService` Does](#what-baseservice-does)
- [Custom Methods and Outside Writes](#custom-methods-and-outside-writes)
- [The Views Counter](#the-views-counter)
- [Extending `BaseCacheService`](#extending-basecacheservice)
- [Behavior Details](#behavior-details)
- [Configuration](#configuration)
  - [Environment Variables](#environment-variables)
  - [The Cache Redis](#the-cache-redis)
- [Operations](#operations)
- [Testing](#testing)
- [Known Limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Summary](#summary)

## Overview

Read-heavy public data (manga, chapters, pages, authors, categories, ...) is served from **Redis** instead of the database when possible. The cache lives in the **service layer**, because that is where the application knows the table, the exact options of a query, and every write.

Principles:

- **Opt-in, twice.** A service is cached only if it declares a `cachePolicy`, and only the routes that add the `applyCache` middleware read through the cache.
- **Never wrong for long.** Every write replaces the **version** of its table, so older entries are no longer reachable at once. A TTL bounds anything that slips through.
- **Never a point of failure.** If Redis is down or slow, the request is served from the database (the cache _fails open_).
- **ORM-agnostic.** The core depends on a `CacheStore` port; Redis is an adapter, as the ORMs are.

## Architecture

```mermaid
graph LR
    A[Controller] --> B[BaseService]
    B -->|cached read| C[CacheService]
    B -->|miss| D[Repository]
    C -->|port| E[CacheStore]
    E --> F[RedisCacheStore]
    F --> G[(Redis for the cache)]
    D --> H[(PostgreSQL)]
```

| Part               | File                                    | Responsibility                                                                                                                                               |
| ------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CacheStore`       | `src/core/cache/cacheStore.ts`          | The port: `get`, `mget`, `set`, `setIfAbsent`, `deleteByPrefix`, `close`                                                                                     |
| `RedisCacheStore`  | `src/adapters/redis/redisCacheStore.ts` | The Redis adapter (ioredis). It **fails fast**: 250 ms command timeout, no offline queue                                                                     |
| `BaseCacheService` | `src/core/cache/base.cache.service.ts`  | Shared base: options, lazy store, `isEnabled` / `setEnabled`, `stats`, `flush`, `close`, fail-open error logging, JSON writes with size limit and TTL jitter |
| `CacheService`     | `src/core/cache/cache.service.ts`       | Extends the base: keys, versions, single-flight, `remember` / `invalidate`                                                                                   |
| `cacheKey`         | `src/core/cache/cacheKey.ts`            | Stable stringify and hash of the query parameters                                                                                                            |
| `CachePolicy`      | `src/core/cache/cachePolicy.ts`         | `cachePolicy(...)`, `REFERENCE_DATA_POLICY`, `CACHE_DISABLED`                                                                                                |
| `cacheService`     | `src/config/cache.ts`                   | The application's instance, built from the environment                                                                                                       |
| `ViewCounter`      | `src/core/cache/viewCounter.ts`         | Extends `BaseCacheService`: one view per viewer and hour (`setIfAbsent`); exported as `viewCounter` from `src/config/cache.ts`                               |
| `BaseService`      | `src/core/services/base.service.ts`     | Caches the read methods and invalidates on every write                                                                                                       |
| `applyCache`       | `src/middlewares/applyCache.ts`         | Route middleware that sets `req.cache = true`; the handlers then call the `read*` methods                                                                    |

### The `CacheStore` Port

```ts
export interface CacheStore {
  get(key: string): Promise<string | null>

  /** Reads several keys at once; a missing key is `null`. */
  mget(keys: string[]): Promise<(string | null)[]>

  /** Writes a value. Without `ttlSeconds` (or with 0) the key never expires. */
  set(key: string, value: string, ttlSeconds?: number): Promise<'OK' | null>

  /** Writes a value only when the key does not exist yet. */
  setIfAbsent(
    key: string,
    value: string,
    ttlSeconds?: number
  ): Promise<'OK' | null>

  /** Deletes every key that starts with `prefix`; returns how many were deleted. */
  deleteByPrefix(prefix: string): Promise<number>

  close(): Promise<void>
}
```

`set` and `setIfAbsent` resolve `'OK'` when the value was written and `null` when it was not (for `setIfAbsent`: the key already existed). The Redis adapter maps them to `SET key value [EX ttl] [NX]`.

### `CacheServiceOptions`

`CacheService` and `ViewCounter` take the same options (`BaseCacheService`):

| Option          | Default   | Meaning                                                                       |
| --------------- | --------- | ----------------------------------------------------------------------------- |
| `enabled`       | `true`    | Turns the cache off without removing the code; `isEnabled` also needs a store |
| `prefix`        | `cache`   | Start of every key; `flush()` deletes only the keys of this prefix            |
| `maxEntryBytes` | `1000000` | Entries larger than this are not cached                                       |
| `ttlJitter`     | `0.1`     | `0.1` = the TTL varies by +-10 %, so entries do not all expire together       |
| `logger`        | `console` | Receives the failures (one line per 10 seconds)                               |

`isEnabled` is a property (`cacheService.isEnabled`), not a method. The store factory is called once, the first time the cache is really used.

## How a Read Works

```mermaid
sequenceDiagram
    participant S as BaseService
    participant C as CacheService
    participant R as Redis
    participant D as Database

    S->>C: remember(table, kind, params, ttl, loader)
    C->>R: MGET version keys of the table and its dependencies
    C->>R: GET the entry key
    alt hit
        R-->>C: JSON
        C-->>S: the entity (dates revived)
    else miss
        C->>D: loader() (once for concurrent misses)
        D-->>C: result
        C->>R: SET entry with TTL
        C-->>S: result
    end
    Note over C,R: any Redis error: log, run the loader, answer from the database
```

## Keys, Versions and Invalidation

An entry key looks like this:

```
cache:{table}:{kind}:{versions}:{hash}

cache:manga:one:m3k9x2a1b2c3d4e5.m3k9x0f6a7b8c9d0:8f14e45fceea167a5a36dedd
```

| Part       | Meaning                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| `table`    | The table of the service that owns the entry (`this.table`)                                                           |
| `kind`     | `one` for a single entity, `list` for `findAll` and `findManyBy`                                                      |
| `versions` | The current version token of the table and of every table in `dependsOn`, joined by `.`                               |
| `hash`     | A hash of the query: `where`, `include`, `select`, `orderBy`, `skip`, `take`. The order of properties does not matter |

**Versions** are stored under `cache:ver:{table}`:

- **A write replaces the token** of its table with a new unique value. Every key built afterwards contains the new token, so the old entries are never read again and simply expire by TTL. There is no `SCAN` and no `DEL` on the hot path.
- **A missing version is replaced by a new unique token**, never by `0`. If Redis evicts a version key under memory pressure, entries written under an older token can therefore not come back to life.
- **A table's version is read in the same `MGET`** as the versions of its dependencies, so a read costs two Redis round trips (versions, then the entry).

**TTL** (seconds, spread by ±10 % so entries do not expire together):

| Kind                           | Default |
| ------------------------------ | ------- |
| list (`findAll`, `findManyBy`) | 60      |
| single entity                  | 300     |
| reference data                 | 3600    |

## Opting a Service In

A feature service declares a `cachePolicy`:

```ts
import {
  cachePolicy,
  REFERENCE_DATA_POLICY
} from '../../core/cache/cachePolicy'

export class MangaService extends BaseService<IManga> {
  protected readonly cachePolicy = cachePolicy({
    dependsOn: ['author', 'category', 'status', 'comictype'] // tables included in its reads
  })

  constructor(protected readonly mangaRepository: IBaseRepository<IManga>) {
    super(mangaRepository, { ...commonSelector, ...mangaSelector }, 'manga')
  }
}

export class StatusService extends BaseService<IStatus> {
  protected readonly cachePolicy = REFERENCE_DATA_POLICY // rarely changes: one hour

  constructor(protected readonly statusRepository: IBaseRepository<IStatus>) {
    super(statusRepository, { ...commonSelector, ...statusSelector }, 'status')
  }
}
```

| `CachePolicy` field | Default (`cachePolicy()`) | Meaning                                                                              |
| ------------------- | ------------------------- | ------------------------------------------------------------------------------------ |
| `enabled`           | `true`                    | `false` in `CACHE_DISABLED`, which is what `BaseService` uses unless you override it |
| `listTtl`           | `60`                      | Seconds a list stays cached                                                          |
| `oneTtl`            | `300`                     | Seconds a single entity stays cached                                                 |
| `dependsOn`         | `[]`                      | Tables whose changes must invalidate this service's reads                            |

### What to Cache

| Cache                                                                                     | Do not cache                                                                                                                                |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Public, read-heavy data: manga, chapters, pages, authors, categories, comic types, status | Anything that depends on the user: bookmarks, favorites, ratings of a user, the user feature (`UserService`, `AuthService`, `OAuthService`) |
| Data where a few seconds of staleness is fine                                             | Reads that must be exact, for example right before an update                                                                                |

### Declaring Dependencies

`dependsOn` lists the tables whose data appears in a service's cached reads, normally through `include`. The **reader** declares it; a writer needs to know nothing: every write bumps the version of its own table, and a reader's keys contain the versions of its dependencies.

| Reader (cached)  | `dependsOn`                                 | Because its reads include                        |
| ---------------- | ------------------------------------------- | ------------------------------------------------ |
| `MangaService`   | `author`, `category`, `status`, `comictype` | the author, the categories, the status, the type |
| `ChapterService` | `manga`                                     | the manga of a chapter                           |

A table that is missing from `dependsOn` is the usual cause of stale data. The writing service does **not** need a cache policy: it bumps its version anyway.

## Using the Cache in a Route

The cache needs **two opt-ins**: the service declares a `cachePolicy`, and the route adds the `applyCache` middleware. `applyCache` (a standalone middleware, imported from `middlewares/applyCache`) sets `req.cache = true` (`HttpRequest` declares `cache?: boolean`); the `BaseController` handlers then call the cached methods instead of the plain ones:

| Handler         | Without `applyCache` | With `applyCache` |
| --------------- | -------------------- | ----------------- |
| `findAll`       | `findAll`            | `readAll`         |
| `findOneById`   | `findOneById`        | `readOneById`     |
| `findOneBySlug` | `findOneBySlug`      | `readOneBySlug`   |

```ts
router.get(
  '/:id',
  validRequiredParams(),
  mangaController.includeRelations({ categories: true, status: true }),
  applyCache,
  mangaController.findOneById
)
```

- Add `applyCache` only to **public** GET routes. Never on a route behind authentication whose response depends on the user.
- A route **without** `applyCache` always reads the database, even if its service has a policy.
- A custom handler chooses for itself: call a `read*` method for a cached read, a `find*` method for a fresh one.

## What `BaseService` Does

Every read exists in two forms:

| Always the database | Cached read     | Notes                                                                  |
| ------------------- | --------------- | ---------------------------------------------------------------------- |
| `findAll`           | `readAll`       | A **list**; key from `where`, `select`, `orderBy`, `skip`, `take`      |
| `findOneById`       | `readOneById`   | A **single entity**; a missing entity throws a 404 and is never cached |
| `findOneBySlug`     | `readOneBySlug` | A single entity                                                        |
| `findOneBy`         | `readOneBy`     | A single entity                                                        |
| `findManyBy`        | `readManyBy`    | A **list**                                                             |

Use a `find*` method when the latest data is required (for example before an update). A `read*` method behaves like its `find*` twin when the service has no `cachePolicy`.

| Write                        | Cache behavior                                             |
| ---------------------------- | ---------------------------------------------------------- |
| `createOne`, `createMany`    | Bump the version of the table                              |
| `update`, `findOneAndUpdate` | Bump the version of the table (after the update succeeded) |
| `deleteById`, `deleteBy`     | Bump the version of the table                              |

The default model selection is part of the options, so it is part of the key.

## Custom Methods and Outside Writes

- **A custom read** in a feature service can use the same helper:

  ```ts
  getTrending() {
    return this.cached('list', { trending: true }, () => this.repository.find(/* ... */))
  }
  ```

- **A custom write** that talks to the repository directly must call `await this.invalidateCache()` afterwards. Writes that go through `BaseService` do it already.
- **A transaction** writes through transaction repositories, which bypass the service: call `await this.invalidateCache()` **after the transaction commits**, never before (see [Transactions](./transaction.md)).
- **Writes outside the services** (a repository used directly, SQL, `npm run migrate:uuid`, a manual change in the database) do **not** invalidate anything. Flush the cache afterwards (see [Operations](#operations)).

## The Views Counter

A feature that counts views does it in its own service method, with `incrementBy` (an atomic increment through `IBaseRepository.increment`). The chapter is the reference:

```ts
// ChapterController.findOneById
const result = await this.service.readOneBy({ where: { id } /* ... */ })

// Reached only when the chapter exists: readOneBy throws a 404 otherwise
const counted = await this.service.countView(id, viewerKey(req))

new OkResponse(
  res,
  counted ? { ...result, views: (result.views ?? 0) + 1 } : result
).send()
```

```ts
// ChapterService (viewCounter comes from injectIntoService: [viewCounter])
async countView(id: string, viewer: string): Promise<boolean> {
  if (!(await this.viewCounter.shouldCount(`chapter:${id}`, viewer)))
    return false

  try {
    await this.incrementBy({ where: { id }, field: 'views', value: 1 })
    return true
  } catch (error) {
    console.error('[views] could not increment the chapter views', error)
    return false
  }
}
```

**Deduplication with `ViewCounter`.** A public `GET` that writes is easy to inflate (refresh loops, crawlers, prefetch). `ViewCounter` (`src/core/cache/viewCounter.ts`) lets one viewer count once per resource and hour. Like `CacheService`, it extends `BaseCacheService`, so it gets the same lazy store, `enabled` switch, `isEnabled`, `setEnabled`, `close` and `flush`. It uses `CacheStore.setIfAbsent(key, '1', ttlSeconds)`, which resolves `'OK'` when the key was stored (count the view) and `null` when it already existed (do not count it).

It is built next to the `CacheService`, from the **same store factory and the same environment switch**, in `src/config/cache.ts`. The `prefix` keeps its keys apart from the entries of `CacheService`, so `viewCounter.flush()` only removes view keys:

```ts
export const cacheService = new CacheService(cacheStore, {
  enabled: process.env.CACHE_ENABLED === 'true'
})

export const viewCounter = new ViewCounter(cacheStore, {
  enabled: process.env.CACHE_ENABLED === 'true',
  prefix: 'cache:views'
})
```

| Aspect         | Detail                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Constructor    | `new ViewCounter(storeFactory \| null, options?, ttlSeconds = 3600)`; the options are the `CacheServiceOptions` of the base class                                                                      |
| Key            | `<prefix>:<resource>:<viewer>`. The default prefix is `cache`, so always pass `prefix: 'cache:views'`; it still starts with `cache:`, so `cacheService.flush()` (and `resetDatabase()`) removes it too |
| Viewer         | `viewerKey(req)`: the signed-in user's id, otherwise a hash of IP and user agent (behind a proxy, configure `trust proxy`)                                                                             |
| TTL            | One hour                                                                                                                                                                                               |
| Redis down     | Fails open: the view is counted                                                                                                                                                                        |
| Disabled       | Every view is counted: `isEnabled` is `false` when `enabled` is `false` (`CACHE_ENABLED` is not `true`) or when there is no store (no `CACHE_REDIS_URL`)                                               |
| Connection     | Its own store, created lazily on the first use (the factory is called once). Close it with `viewCounter.close()`                                                                                       |
| Where it lives | The cache Redis (`allkeys-lru`), never the mail queue Redis (`noeviction`)                                                                                                                             |
| Injection      | `composer.createModule('Chapter', ChapterService, ChapterController, { injectIntoService: [viewCounter] })`                                                                                            |

It is a brake, not a security control: someone with many IPs can still inflate a counter.

**Behavior to know**

- The `views` returned by a cached read can be as old as the TTL; the handler adds `1` to the value it read when the view was counted.
- Increments do not invalidate the cache (otherwise every view would erase the entry).
- A view of a chapter that does not exist is never counted.
- `views` is `Int @default(0)` (not nullable).
- The counter has its **own** switch, independent of `cacheService.setEnabled(...)`. In e2e (the cache is off) every view is counted; a test of the deduplication calls `viewCounter.setEnabled(true)`.

## Extending `BaseCacheService`

`BaseCacheService` (`src/core/cache/base.cache.service.ts`) holds everything a Redis-backed component needs and nothing about what is stored. `CacheService` (read-through entries) and `ViewCounter` (one count per viewer) are two subclasses; any other component with its own rules (a rate counter, a one-time token, ...) is another one. Each instance has its own prefix, options and connection, so several of them can live side by side.

### What the Base Class Provides

| Member                                                                   | Kind      | Purpose                                                                                                         |
| ------------------------------------------------------------------------ | --------- | --------------------------------------------------------------------------------------------------------------- |
| `constructor(storeFactory \| null, options)`                             | public    | Takes the store factory (called once, lazily) and the [`CacheServiceOptions`](#cacheserviceoptions)             |
| `isEnabled`                                                              | getter    | `true` when `enabled` is on **and** a store factory exists                                                      |
| `setEnabled(enabled)`                                                    | public    | Switches this instance on or off (tests use it)                                                                 |
| `stats()`                                                                | public    | `{ hits, misses, errors }` of this instance                                                                     |
| `flush()`                                                                | public    | Deletes every key that starts with `<prefix>:`                                                                  |
| `close()`                                                                | public    | Closes the store connection                                                                                     |
| `getStore()`                                                             | protected | The store, created on the first call. Always use it; never keep your own reference                              |
| `write(key, value, ttl)`                                                 | protected | Stores a JSON value: skips `null` and `undefined`, applies `maxEntryBytes` and the TTL jitter, reports failures |
| `withJitter(ttl)`                                                        | protected | The TTL varied by `ttlJitter`                                                                                   |
| `recordError(action, error)`                                             | protected | Counts the error and logs it (one line per 10 seconds)                                                          |
| `prefix`, `maxEntryBytes`, `ttlJitter`, `logger`, `counters`, `inflight` | protected | The resolved options and the shared state                                                                       |

### Writing a Subclass

```ts
import { CacheStore } from './cacheStore'
import { BaseCacheService, CacheServiceOptions } from './base.cache.service'

/** Answers true the first time a key is seen within the TTL. */
export class OnceCache extends BaseCacheService {
  constructor(
    storeFactory: (() => CacheStore) | null,
    options: CacheServiceOptions = {},
    private readonly ttlSeconds: number = 60
  ) {
    super(storeFactory, options)
  }

  async first(key: string): Promise<boolean> {
    if (!this.isEnabled) return true

    try {
      const stored = await this.getStore().setIfAbsent(
        `${this.prefix}:${key}`,
        '1',
        this.ttlSeconds
      )

      return stored === 'OK'
    } catch (error) {
      this.recordError('first', error)
      return true
    }
  }
}
```

Rules every subclass follows:

1. **Constructor.** Take the store factory and the options first and pass both to `super`; your own parameters come after them.
2. **Guard.** Start every public method with `if (!this.isEnabled)` and return the outcome that does not need the cache.
3. **Store.** Get it with `this.getStore()` only.
4. **Fail open.** Wrap the store calls in `try/catch`, report the failure with `this.recordError('<action>', error)` and return the outcome that does not need the cache. The cache must never be the reason a request fails.
5. **Keys.** Build them from `this.prefix`. Give each instance its own prefix, so `flush()` removes only its keys and instances never collide. A prefix that starts with `cache:` is also removed by `cacheService.flush()`, which is what `resetDatabase()` calls.
6. **Writes.** Use `this.write(...)` for JSON values. Call `getStore().set(...)` or `setIfAbsent(...)` directly when the TTL must be exact (windows, version tokens).

### Creating Instances

Instances share the store factory and differ in options. All of them are created in `src/config/cache.ts`:

```ts
const cacheStore = url ? () => new RedisCacheStore(url) : null
const enabled = process.env.CACHE_ENABLED === 'true'

export const cacheService = new CacheService(cacheStore, { enabled })

export const viewCounter = new ViewCounter(cacheStore, {
  enabled,
  prefix: 'cache:views'
})

// Another instance of an existing class, with its own options
export const searchCache = new CacheService(cacheStore, {
  enabled,
  prefix: 'cache:search',
  ttlJitter: 0.2,
  maxEntryBytes: 200_000
})
```

A feature service reads through a different instance by overriding the `cache` field of `BaseService`:

```ts
export class ChapterService extends BaseService<IChapter> {
  protected readonly cache = searchCache
}
```

For every new instance:

- Close it in `testLifecycle.ts` (`await searchCache.close()`): each instance owns its connection.
- A test that covers it turns it on with `setEnabled(true)`.
- Unit-test it with an in-memory `CacheStore` that you pass as the factory, like `cache.service.spec.ts` does.

## Behavior Details

| Behavior             | Detail                                                                                                                     |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Fails open           | Any Redis error (down, timeout, bad data) is logged (one line per 10 seconds) and the request is served from the database  |
| Single-flight        | Concurrent misses for the same key run the database query once in that process                                             |
| `null` / `undefined` | Never cached                                                                                                               |
| Large entries        | Not cached above 1 MB                                                                                                      |
| Dates                | JSON turns dates into strings; ISO date strings are turned back into `Date`, so a hit looks like a miss                    |
| User fields          | `applyUserSelection` runs before the key is built, so a cached entity never contains more user data than a normal response |
| Lazy connection      | Redis is not contacted until the cache is enabled and used for the first time                                              |

## Configuration

### Environment Variables

| Variable               | Required             | Description                                                         |
| ---------------------- | -------------------- | ------------------------------------------------------------------- |
| `CACHE_ENABLED`        | No (default `false`) | `true` turns the cache on. Anything else (or unset) leaves it off   |
| `CACHE_REDIS_URL`      | When enabled         | Connection URL of the cache Redis (host port `6382` in development) |
| `CACHE_REDIS_PASSWORD` | Docker only          | Password of the `redis-cache` container                             |

In the e2e tests the cache is off by default: `.env.e2e` sets `CACHE_ENABLED=false` and points `CACHE_REDIS_URL` at database 1 of the e2e Redis.

### The Cache Redis

Use a Redis **dedicated to the cache**, not the one of the mail queue:

| Need            | Mail queue (`redis`)                     | Cache (`redis-cache`)                                  |
| --------------- | ---------------------------------------- | ------------------------------------------------------ |
| Eviction        | `noeviction`: jobs must never be dropped | `allkeys-lru` with `maxmemory` (128 MB in development) |
| Persistence     | Needed                                   | Not needed (`--save "" --appendonly no`)               |
| Command timeout | BullMQ waits for Redis                   | Fails fast (250 ms)                                    |

Sharing one instance forces a bad compromise: either the queue keys can be evicted, or the cache fills the memory and starts failing. In production use a separate instance with the same settings.

```bash
docker compose up -d redis-cache
```

## Operations

| Task                                  | How                                                                                                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Turn the cache off                    | `CACHE_ENABLED=false` and restart the application                                                                                                         |
| See the hit rate                      | `cacheService.stats()` returns `{ hits, misses, errors }` for the process                                                                                 |
| Flush everything                      | `await cacheService.flush()` (deletes only keys that start with `cache:`) or `docker compose exec redis-cache redis-cli -a $CACHE_REDIS_PASSWORD FLUSHDB` |
| After a data migration                | Flush the cache: the migration writes through Prisma and bypasses the services                                                                            |
| After a manual change in the database | Flush the cache, or wait for the TTL                                                                                                                      |

## Testing

**Unit tests.** `cache.service.spec.ts` tests the `CacheService` with an in-memory `CacheStore`, so it needs no Redis. It covers hits and misses, invalidation, `dependsOn`, single-flight, failing stores (fail-open), date revival, `null` results, entry size, TTL jitter, evicted version keys, a disabled cache and `flush`. To test a service, pass it a `cache` built on the same fake store, or leave the policy off. `ViewCounter` is tested the same way: pass it a factory that returns the fake store.

**E2E tests.** The cache is off by default, so existing tests are not affected. `resetDatabase()` also flushes the cache, and `testLifecycle.ts` closes its connection. A test that covers caching turns it on for itself (and the route under test must have `applyCache`):

```ts
import { cacheService } from '../../config/cache'

describe('GET /manga/:id with the cache on', () => {
  beforeAll(() => cacheService.setEnabled(true))
  afterAll(() => cacheService.setEnabled(false))

  beforeEach(async () => {
    await resetDatabase() // empties the tables and flushes the cache
  })

  it('shows the new name after an update', async () => {
    // create a manga, GET it twice (the second read is a hit),
    // PATCH its name, then GET it again and expect the new name
  })
})
```

A test of the views deduplication also calls `viewCounter.setEnabled(true)`: the counter has its own switch and its own store connection, so `testLifecycle.ts` closes it too (`viewCounter.close()`).

## Known Limitations

- **A failed invalidation leaves stale entries** until their TTL expires (Redis was down during the write). The TTL bounds the damage.
- **Writes outside the services are invisible to the cache** (see above).
- **The `views` of a cached read can be stale** by up to the TTL (the handler adds `1` when it counts a view; see [The Views Counter](#the-views-counter)).
- **`dependsOn` is manual.** Forgetting a table gives stale data when that table changes.
- **Single-flight is per process.** With several instances, each one may run the same query once.
- **An entry bigger than 1 MB is never cached.**

## Troubleshooting

| Symptom                                             | Likely cause and fix                                                                                                                       |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Data is stale after a change                        | The table is missing from the reader's `dependsOn`, the write bypassed the services, or a custom write forgot `invalidateCache()`          |
| Nothing is cached                                   | `CACHE_ENABLED` is not `true`, `CACHE_REDIS_URL` is missing, the service has no `cachePolicy`, or the route has no `applyCache` middleware |
| `[cache] read failed, falling back to the database` | Redis is down, the password or URL is wrong, or a command took longer than 250 ms                                                          |
| Hit rate is low                                     | The TTL is very short, the keys are too specific (many different filters), or `maxmemory` is too small and entries are evicted             |
| Memory keeps growing                                | The `redis-cache` instance has no `maxmemory` / `allkeys-lru`                                                                              |
| E2E test sees data from an earlier test             | The test writes through a repository and the cache is on: call `resetDatabase()` or `cacheService.flush()`                                 |

## Summary

- Caching lives in `BaseService`, behind a `CacheStore` port with a Redis adapter, and a service must opt in with `cachePolicy`.
- Keys contain per-table version tokens; a write replaces the token, so stale entries are never read again.
- Readers declare `dependsOn` for the tables included in their data.
- The cache fails open, coalesces concurrent misses, and runs on its own Redis with `allkeys-lru`.
- Writes outside the services need a manual flush.
- New cache components extend `BaseCacheService`, which provides the lazy store, the `enabled` switch, fail-open error reporting, `flush` and `close`.
