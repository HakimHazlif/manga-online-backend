# Transactions

## Table of Contents

- [Overview](#overview)
- [The Contract](#the-contract)
- [Using a Transaction in a Service](#using-a-transaction-in-a-service)
- [Lifecycle](#lifecycle)
- [Rules](#rules)
- [Options](#options)
- [Transactions and the Rest of the Application](#transactions-and-the-rest-of-the-application)
- [How an Adapter Implements It](#how-an-adapter-implements-it)
  - [Example: the Prisma Adapter](#example-the-prisma-adapter)
  - [Checklist for Another ORM](#checklist-for-another-orm)
- [Testing](#testing)
- [Current Limitations](#current-limitations)
- [Troubleshooting](#troubleshooting)
- [Summary](#summary)

## Overview

A **transaction** makes several writes succeed or fail **together**: if any step throws, everything done before it is rolled back. Use one when an operation changes more than one row or table and a half-finished result would be wrong, for example creating a manga together with its author and category links.

Like the rest of the persistence layer, transactions are **ORM-agnostic**. The core defines a `TransactionManager` port; each ORM adapter provides an implementation, and a service reaches it through `OrmModule`.

## The Contract

```ts
export interface TransactionContext {
  /**
   * Returns a repository scoped to this transaction: reads and writes
   * through it share the same commit or rollback.
   */
  getRepository<TEntity>(entityName: string): IBaseRepository<TEntity>
}

export interface TransactionRunOptions {
  maxWait?: number
  timeout?: number
}

export interface TransactionManager {
  /**
   * Runs `work` inside a single transaction. Commits if `work` resolves,
   * rolls back if it throws (the rejection propagates to the caller
   * either way). Returns whatever `work` returns.
   */
  run<T>(
    work: (ctx: TransactionContext) => Promise<T>,
    options?: TransactionRunOptions
  ): Promise<T>
}

export interface OrmModule<DataSourceEquivalent = any> {
  getDataSource(): DataSourceEquivalent
  sqlQuery(query: string, parameters?: any[]): Promise<any>
  close(): Promise<void>
  getTransactionManager(): TransactionManager
}
```

| Part                                     | Role                                                                                     |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| `OrmModule.getTransactionManager()`      | The entry point: returns the manager of the active ORM                                   |
| `TransactionManager.run(work, options?)` | Opens the transaction, runs `work`, commits or rolls back                                |
| `TransactionContext.getRepository(name)` | A repository bound to the open transaction (an `IBaseRepository`, with the same methods) |
| `TransactionRunOptions`                  | `maxWait` and `timeout`, in milliseconds (see [Options](#options))                       |

## Using a Transaction in a Service

A service gets the `OrmModule` through injection (`injectIntoService: [ormModule]`, see [How to Add a New Feature](./add-feature.md)), asks it for the manager, and does all the writes of the operation inside `run`:

```ts
export class MangaService extends BaseService<IManga> {
  constructor(
    protected readonly mangaRepository: IBaseRepository<IManga>,
    private readonly ormModule: OrmModule
  ) {
    super(mangaRepository, { ...commonSelector, ...mangaSelector }, 'manga')
  }

  async createWithAuthors(mangaData: Partial<IManga>, authorIds: string[]) {
    const manga = await this.ormModule
      .getTransactionManager()
      .run(async (ctx) => {
        const mangaRepo = ctx.getRepository<IManga>('manga')
        const linkRepo = ctx.getRepository<IAuthorManga>('authorManga')

        const manga = await mangaRepo.createOne({ data: mangaData })

        await linkRepo.createMany({
          data: authorIds.map((authorId) => ({
            mangaId: manga.id,
            authorId,
            type: 'Author'
          }))
        })

        return manga // the transaction commits when this function returns
      })

    // After the commit, never before
    await this.invalidateCache()

    return manga
  }
}
```

- If `createOne` or `createMany` throws, the transaction is rolled back, the error reaches the caller (and the global error handler), and nothing was saved.
- `run` returns what `work` returns.

## Lifecycle

```mermaid
sequenceDiagram
    participant S as Service
    participant M as TransactionManager
    participant D as Database

    S->>M: run(work, options)
    M->>D: BEGIN
    M->>S: work(ctx)
    S->>M: ctx.getRepository('manga')
    S->>D: writes through the transaction repositories
    alt work resolves
        M->>D: COMMIT
        M-->>S: the value returned by work
    else work throws
        M->>D: ROLLBACK
        M-->>S: the error is rethrown
    end
```

## Rules

1. **Use the repositories of the context, not the service.** `ctx.getRepository(...)` is bound to the transaction. The service's own repository (and the methods of `BaseService`) run **outside** it: they would commit independently and could not be rolled back.
2. **The entity name is adapter-specific.** For the Prisma adapter it is the camelCase model name of the generated client (`'chapter'`, `'authorManga'`), **not** the PascalCase `RepoRegistry` key (`'Chapter'`) used by `composer.createModule`. Check the convention of each adapter.
3. **The transaction repositories bypass `BaseService`.** No default selection, no `applyUserSelection`, no 404 for a missing entity, no cache invalidation, no view counting. Do those yourself, or use the repository methods directly.
4. **Keep it short.** A transaction holds a database connection and locks. Do no slow work inside: no HTTP calls, no e-mails, no file uploads.
5. **Do side effects after the commit.** Invalidate the cache, add mail jobs and emit events after `run` has returned, otherwise they would describe changes that may still be rolled back.
6. **Let errors propagate.** Do not catch an error inside `work` unless you rethrow it: a swallowed error means the transaction commits a half-finished operation.
7. **No nested transactions.** Do not call `run` from inside `work`.

## Options

| Option    | Meaning                                                                     | Default (Prisma) |
| --------- | --------------------------------------------------------------------------- | ---------------- |
| `maxWait` | Milliseconds to wait for a connection to start the transaction              | 2000             |
| `timeout` | Milliseconds the transaction may run before it is rolled back automatically | 5000             |

```ts
await this.ormModule
  .getTransactionManager()
  .run(work, { maxWait: 5000, timeout: 20000 })
```

Raise `timeout` only for operations that are legitimately long (a bulk import), not to hide a slow query.

## Transactions and the Rest of the Application

| Feature        | What to do                                                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cache          | Call `await this.invalidateCache()` of every affected service **after** the commit (see [Caching](./cache.md)). Invalidating before the commit lets a reader cache the old data again |
| Mail queue     | Add the job after the commit. A job added inside the transaction could be processed before the data exists, or for a change that is rolled back                                       |
| Error handling | An error thrown inside `work` rolls back and propagates unchanged, so the global handler sees it (see [Error Handling](./error-handling.md))                                          |
| Views counter  | `increment` through a transaction repository is part of the transaction                                                                                                               |
| Aggregation    | `aggregate` through a transaction repository sees the uncommitted changes of the same transaction (see [Aggregation](./aggregation.md))                                               |

## How an Adapter Implements It

### Example: the Prisma Adapter

The Prisma adapter is only one implementation of the contract.

| Class                       | Role                                                                                                                              |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `PrismaTransactionManager`  | Implements `TransactionManager` with `client.$transaction(async (tx) => ...)`, passing `options` as the options of `$transaction` |
| `PrismaTransactionProvider` | A `PrismaRepositoryAdapter` whose model delegate comes from the transaction client `tx` instead of the global client              |
| `PrismaClientProvider`      | A tiny interface (`getClient()`) that lets the repository adapter take its client from either place                               |

How `run` works:

1. `$transaction` opens an interactive transaction and gives the callback a client `tx`.
2. A `TransactionContext` is created whose `getRepository(name)` builds a `PrismaTransactionProvider` for that model, bound to `tx`, and **caches it for the duration of the transaction** (one repository per entity).
3. The `work` callback runs with that context.
4. If `work` resolves, Prisma commits; if it throws, Prisma rolls back and the error propagates.

Because the transaction repository extends the normal adapter, it has **every `IBaseRepository` method**, with the same behavior, on the transaction connection.

### Checklist for Another ORM

An adapter that implements `TransactionManager` must:

1. commit when `work` resolves and roll back when it throws, rethrowing the error;
2. give `getRepository` a repository that implements the whole `IBaseRepository` on the **transaction's** connection;
3. return the same repository for the same entity within one transaction;
4. honor `maxWait` and `timeout` when the ORM supports them, and document what each option does;
5. document the naming convention of `entityName`.

The TypeORM adapter has no transaction manager yet; it would use the data source's transaction API in the same way.

## Testing

**Unit tests.** A service that uses a transaction can be tested with a fake manager whose `run` simply calls `work` with a fake context, and the test asserts on the fake repositories.

**E2E tests.** The rollback is the behavior worth proving: make the second write fail and check that the first one left nothing behind. The e2e database is seeded (it already holds mangas), so compare the count **before and after** instead of expecting `0`.

```ts
it('saves nothing when the second write fails', async () => {
  const [, before] = await mangaRepository.findAndCount({})

  const res = await request(app)
    .post('/api/v4/manga')
    .set('Cookie', cookieHeader)
    .send({ ...validManga, authorIds: ['not-an-existing-author'] })

  expect(res.status).toBeGreaterThanOrEqual(400)

  const [, after] = await mangaRepository.findAndCount({})
  expect(after).toBe(before)
})
```

## Current Limitations

- **Only the Prisma adapter has a transaction manager.** The TypeORM one is not built yet.
- **Services are not transaction-aware.** `BaseService` always uses its own repository, so a transaction needs `ctx.getRepository(...)` and the manual work described in the rules.
- **The entity name differs per adapter** (camelCase Prisma model name versus the `RepoRegistry` key).
- **No nested transactions or savepoints.**
- **`getCount` with an empty `where` returns `0` in the Prisma adapter**, which matters when a test counts rows with `getCount({})`; count with a filter that matches the rows.

## Troubleshooting

| Symptom                                                | Likely cause and fix                                                                                                     |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Rows remain after an error                             | A write used the service or its repository instead of `ctx.getRepository(...)`, so it was outside the transaction        |
| `no model delegate found for "<name>"`                 | The entity name is wrong for the adapter (use the camelCase Prisma model name)                                           |
| `Transaction already closed` / timeout error           | `work` took longer than `timeout`, or something awaited after the transaction ended; shorten the work or raise `timeout` |
| A request waits and then fails with `maxWait` exceeded | The connection pool is exhausted: too many long transactions at once                                                     |
| Stale data in the API right after the operation        | The cache was invalidated before the commit, or not at all                                                               |
| The mail arrives for data that was rolled back         | The job was added inside the transaction; add it after the commit                                                        |

## Summary

- `OrmModule.getTransactionManager().run(work, options?)` runs `work` atomically: commit on success, rollback on any error.
- Inside `work`, use `ctx.getRepository(name)`; services and their repositories are outside the transaction.
- Do side effects (cache invalidation, mail jobs) after the commit, and keep transactions short.
- The Prisma adapter implements it with `$transaction` and a repository adapter bound to the transaction client; other ORMs follow the same contract.
