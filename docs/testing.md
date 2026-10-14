# Testing Guide

## Table of Contents

- [Overview](#overview)
- [Test Types at a Glance](#test-types-at-a-glance)
- [Running Tests](#running-tests)
- [Jest Configuration](#jest-configuration)
- [Unit Tests](#unit-tests)
  - [Where to Put a Unit Test](#where-to-put-a-unit-test)
  - [What to Mock](#what-to-mock)
  - [Example: `OrmModuleFactory`](#example-ormmodulefactory)
  - [Example Pattern: Testing a Service](#example-pattern-testing-a-service)
  - [Unit Test Conventions](#unit-test-conventions)
- [End-to-End Tests](#end-to-end-tests)
- [Summary](#summary)

## Overview

The project has two layers of automated tests, both written with **Jest** and **ts-jest**:

- **Unit tests** check one class or function in isolation. Everything it depends on is mocked, so they are fast and need no database.
- **End-to-end (e2e) tests** send real HTTP requests to the Express `app` and exercise the whole stack: routes, middleware, controllers, services, repositories, a real PostgreSQL database (seeded once before the run) and the real mail queue.

This document covers the shared parts and unit tests. The e2e flow and lifecycle have their own document: [End-to-End Testing](./end-to-end-testing.md).

## Test Types at a Glance

| Aspect         | Unit tests                  | E2E tests                                                                           |
| -------------- | --------------------------- | ----------------------------------------------------------------------------------- |
| Location       | Next to the file under test | `src/e2e/<feature>/`                                                                |
| File name      | `*.spec.ts`                 | `*.e2e.spec.ts`                                                                     |
| Jest config    | `jest.config.ts`            | `jest.e2e.config.ts`                                                                |
| Command        | `npm test`                  | `npm run test:e2e`                                                                  |
| Database       | None (mocked)               | Isolated PostgreSQL container (`postgres-e2e`), seeded once and shared by all tests |
| `NODE_ENV`     | Jest default (`test`)       | `e2e`                                                                               |
| Speed          | Milliseconds                | Seconds (30 s timeout per test)                                                     |
| What it proves | A unit's logic is correct   | The feature works from the HTTP request to the database                             |

## Running Tests

| Script                                          | What it does                                                                                                            |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `npm test`                                      | Runs all unit tests (`jest --config jest.config.ts`)                                                                    |
| `npm run e2e:prepare`                           | Migrates, resets and seeds the e2e database (run it before `test:e2e`)                                                  |
| `npm run test:e2e`                              | Runs all e2e tests with `NODE_ENV=e2e`, sequentially (`--runInBand --detectOpenHandles`). Does not prepare the database |
| `npm run test:e2e:full`                         | `e2e:prepare`, then `test:e2e`, then `e2e:reset` (the reset runs only when the tests pass)                              |
| `npm run e2e:seed` / `npm run e2e:reset`        | Seeds / empties the e2e database on its own                                                                             |
| `npm run test:e2e:auth`                         | Runs only the e2e tests inside `src/e2e/auth`                                                                           |
| `npm run test:e2e:argument -- <jest arguments>` | Runs e2e tests and forwards any extra Jest arguments                                                                    |

Examples:

```bash
# unit tests of one file
npm test -- src/core/factory/ormModuleFactory.spec.ts

# every e2e test of a feature folder
npm run test:e2e:argument -- src/e2e/manga

# one e2e test file
npm run test:e2e:argument -- src/e2e/auth/password.e2e.spec.ts

# only the tests whose name contains "password reset"
npm run test:e2e:argument -- -t "password reset"
```

The e2e command needs the e2e database (`postgres-e2e`) and the e2e Redis (`redis-e2e`) to be running, and the database to be seeded (`npm run e2e:prepare`); see [End-to-End Testing](./end-to-end-testing.md#preparing-the-environment).

## Jest Configuration

The two configurations are separate so that a plain `npm test` never touches a database.

| Option                   | `jest.config.ts` (unit)           | `jest.e2e.config.ts` (e2e)                                 |
| ------------------------ | --------------------------------- | ---------------------------------------------------------- |
| `preset`                 | `ts-jest`                         | `ts-jest`                                                  |
| `testEnvironment`        | `node`                            | `node`                                                     |
| `roots`                  | `src`                             | `src/e2e`                                                  |
| `testMatch`              | `**/*.spec.ts`                    | `**/*.e2e.spec.ts`                                         |
| `testPathIgnorePatterns` | `src/e2e` (e2e files are skipped) | `src/e2e/typeorm.e2e.spec.ts` (currently excluded)         |
| `testTimeout`            | Jest default (5 s)                | 30 s, because tests touch the database and the queue       |
| `globalSetup`            | none                              | none (the database is prepared by the `e2e:*` npm scripts) |
| `setupFiles`             | none                              | `src/e2e/setup/loadEnv.ts`                                 |
| `setupFilesAfterEnv`     | none                              | `src/e2e/setup/testLifecycle.ts`                           |
| `reporters`              | default                           | default + `src/e2e/setup/reporter.ts`                      |

> A file in `src/e2e` that ends only with `.spec.ts` is matched by **neither** configuration: the unit config ignores the folder and the e2e config requires `.e2e.spec.ts`. Always name e2e files `*.e2e.spec.ts`.

## Unit Tests

### Where to Put a Unit Test

Unit tests need no special directory. Create a `*.spec.ts` file **next to the file you are testing** and write the test there:

```
src/core/factory/
├── ormModuleFactory.ts
└── ormModuleFactory.spec.ts
```

### What to Mock

The layered architecture makes isolation easy, because each layer depends on a contract rather than on a concrete class:

| Unit under test  | Mock this                                 | Why                                            |
| ---------------- | ----------------------------------------- | ---------------------------------------------- |
| Controller       | The service                               | Test HTTP handling without business logic      |
| Service          | `IBaseRepository<TEntity>`                | Test business rules without an ORM or database |
| Factory / config | The classes it instantiates (`jest.mock`) | Test the wiring without creating connections   |
| Utility          | Nothing, or the external call it makes    | Pure functions need no mocks                   |

See [Architecture](./architecture.md) for the layers and [Repository Layer](./repository-layer.md) for `IBaseRepository`.

### Example: `OrmModuleFactory`

The unit test of `OrmModuleFactory` shows the main techniques:

| Technique                                                 | How it is used                                                                                     |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `jest.mock('<path>')` at the top of the file              | Replaces `TypeOrmModule` and `TypeOrmComposer` with automatic mocks, so no real connection is made |
| `jest.spyOn(TypeOrmModule, 'create')`                     | Watches a static method and controls its return value (`mockReturnValue`)                          |
| `mockImplementation` on the mocked constructor            | Makes `new TypeOrmComposer()` return a hand-made composer object                                   |
| `jest.clearAllMocks()` in `beforeEach`                    | Resets call counts so tests do not affect each other                                               |
| `mockRestore()` in `afterEach`                            | Puts the spied method back                                                                         |
| Nested `describe` blocks                                  | Group by method (`getModule`), then by case (`TypeORM`, `invalid ORM name`)                        |
| `toHaveBeenCalledWith`, `toHaveLength`, `toBe`, `toEqual` | Assert on arguments, results and identity                                                          |
| `toThrow`                                                 | Asserts that an unsupported ORM name is rejected                                                   |

The assertions it makes, in order of importance:

1. The factory calls `TypeOrmModule.create` with the given environment (and with `production` by default).
2. It returns the module and the composer that were created.
3. It registers every entity in the repository registry (the test checks the full list and the count).
4. It throws for an unsupported or missing ORM name.

### Example Pattern: Testing a Service

Because `BaseService` receives an `IBaseRepository`, a service test passes a mock repository and checks the options the service builds. This is an illustrative pattern, not an existing file:

```ts
// manga.service.spec.ts, next to manga.service.ts
describe('MangaService', () => {
  const repository = {
    findAndCount: jest.fn(),
    findOne: jest.fn()
  } as unknown as jest.Mocked<IBaseRepository<IManga>>

  const service = new MangaService(repository)

  beforeEach(() => jest.clearAllMocks())

  it('findAll applies pagination and returns [rows, total]', async () => {
    repository.findAndCount.mockResolvedValue([[{ id: '1' } as IManga], 1])

    const result = await service.findAll({}, { offset: 0, limit: 20 })

    expect(result).toEqual([[{ id: '1' }], 1])
    expect(repository.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 20 })
    )
  })
})
```

For a class that talks to a store, the `CacheService` spec shows another pattern: an in-memory fake that implements the port (`CacheStore`), which can also be made to fail on demand (see [Caching](./cache.md#testing)).

### Unit Test Conventions

- **Name tests as sentences:** `it('should throw error for unsupported ORM name', ...)`.
- **One behavior per test**, with the three steps visible: arrange (set mocks), act (call the unit), assert.
- **Reset mocks** in `beforeEach`; restore spies in `afterEach`.
- **Mock at the boundary.** Mock the dependency, not the internals of the unit.
- **Cover the error branches**, not only the happy path.
- Keep the spec next to the source file so it moves with it.

## End-to-End Tests

E2E tests live in `src/e2e` and are described in [End-to-End Testing](./end-to-end-testing.md): the lifecycle (prepare, seed, run, reset), the seed data, the setup files, the helpers, the rules for tests that share the seed, how to write a test, and how to fix the typical failures.

## Summary

- Unit tests: `*.spec.ts` next to the source file, run with `npm test`, everything mocked.
- E2E tests: `src/e2e/<feature>/*.e2e.spec.ts`, run with `npm run test:e2e:full` (or `e2e:prepare` once, then `test:e2e`), real seeded database and queue.
- The two Jest configurations are independent; the unit config skips `src/e2e` and the e2e config only matches `*.e2e.spec.ts`.
- Mock repositories in service tests, services in controller tests, and the instantiated classes in factory tests.
