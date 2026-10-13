# Repository Layer

## Overview

The repository layer serves as an abstraction between the business logic and the data persistence layer. To decouple our application from any specific ORM, we've created intermediary abstractions that define the contracts for data access operations.

The contracts (ports) live in `src/core/ports/`, and each supported ORM provides an adapter that implements them (see `src/adapters/`). Features never instantiate adapters by hand: `composer.createModule` builds the right repository from the `RepoRegistry` (see [How to Add a New Feature](./add-feature.md)).

## Core Abstractions

### Base Repository Interface

`IBaseRepository<TEntity>` is the contract every ORM adapter must implement. Besides CRUD it also covers counting, aggregation and numeric increments. Queries are described with the ORM-agnostic `FindOptions` / `WhereCondition` types (see [FindOptions](./find-options-builder.md)); a method reference follows the code.

```ts
import {
  CreateOptions,
  FindAndUpdateOptions,
  FindOptions,
  UpdateOptions,
  WhereCondition
} from './RepositoryOptions'
import { AggregateOptions } from './AggregateOptions'

export type AffectedRowsResult = {
  affected: number
}

export interface IBaseRepository<TEntity> {
  REPOSITORY_ID?: symbol

  find(options?: FindOptions<TEntity>): Promise<TEntity[]>

  findAndCount(options?: FindOptions<TEntity>): Promise<[TEntity[], number]>

  findOne(options: FindOptions<TEntity>): Promise<TEntity | null>

  findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<TEntity | null>

  findOneById(id: string | number | symbol): Promise<TEntity | null>

  aggregate<AggregateResult>(
    options: AggregateOptions<TEntity> & { groupBy: string | string[] }
  ): Promise<AggregateResult[]>
  aggregate<AggregateResult>(
    options: AggregateOptions<TEntity> & { groupBy?: undefined }
  ): Promise<AggregateResult>
  aggregate<AggregateResult>(
    options: AggregateOptions<TEntity>
  ): Promise<AggregateResult | AggregateResult[]>

  create(options: { data: Partial<TEntity> }): Promise<TEntity>
  create(options: { data: Partial<TEntity>[] }): Promise<TEntity[]>
  create(options: CreateOptions<TEntity>): Promise<TEntity[]> | Promise<TEntity>

  createOne(options: { data: Partial<TEntity> }): Promise<TEntity>

  createMany(options: { data: Partial<TEntity>[] }): Promise<TEntity[]>

  update(options: UpdateOptions<TEntity>): Promise<TEntity | TEntity[]>

  findOneAndUpdate(
    options: FindAndUpdateOptions<TEntity>
  ): Promise<TEntity | null>

  findOneAndDelete(
    where: WhereCondition<TEntity>
  ): Promise<AffectedRowsResult | null>

  delete(
    criteria: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<AffectedRowsResult>

  increment(options: {
    where: WhereCondition<TEntity>
    propertyPath: string
    value: number | string
  }): Promise<AffectedRowsResult>

  getCount(options: FindOptions<TEntity>): Promise<number>
}
```

#### Method Reference

| Group  | Method             | Input                                              | Returns                                                                |
| ------ | ------------------ | -------------------------------------------------- | ---------------------------------------------------------------------- |
| Read   | `find`             | `FindOptions<T>` (optional)                        | `T[]`                                                                  |
| Read   | `findAndCount`     | `FindOptions<T>` (optional)                        | `[T[], number]`: the rows and the total count                          |
| Read   | `findOne`          | `FindOptions<T>`                                   | `T \| null`                                                            |
| Read   | `findOneBy`        | `WhereCondition<T>` or `WhereCondition<T>[]`       | `T \| null`                                                            |
| Read   | `findOneById`      | `id` (`string \| number \| symbol`)                | `T \| null`                                                            |
| Read   | `getCount`         | `FindOptions<T>`                                   | `number`                                                               |
| Read   | `aggregate`        | `AggregateOptions<T>`, optionally with `groupBy`   | an array of results when `groupBy` is given, a single result otherwise |
| Create | `create`           | `{ data: Partial<T> }` or `{ data: Partial<T>[] }` | `T` for one record, `T[]` for many                                     |
| Create | `createOne`        | `{ data: Partial<T> }`                             | `T`                                                                    |
| Create | `createMany`       | `{ data: Partial<T>[] }`                           | `T[]`                                                                  |
| Update | `update`           | `UpdateOptions<T>` (`where` + `data`)              | `T \| T[]`                                                             |
| Update | `findOneAndUpdate` | `FindAndUpdateOptions<T>` (`find` + `update`)      | `T \| null`                                                            |
| Update | `increment`        | `{ where, propertyPath, value }`                   | `AffectedRowsResult`                                                   |
| Delete | `findOneAndDelete` | `WhereCondition<T>`                                | `AffectedRowsResult \| null`                                           |
| Delete | `delete`           | `WhereCondition<T>` or `WhereCondition<T>[]`       | `AffectedRowsResult`                                                   |

- `AffectedRowsResult` is `{ affected: number }`.
- `create` is overloaded: a single `data` object returns one entity, an array returns an array. `createOne` and `createMany` are the explicit single/bulk variants.
- `update` returns `T | T[]`, so callers may need to narrow the result.

`aggregate` is described in [Aggregation](./aggregation.md). To run several operations atomically, see [Transactions](./transactions.md): `OrmModule.getTransactionManager()` gives repositories bound to a transaction, with the same `IBaseRepository` methods.

## Creating ORM Adapters

Each supported ORM gets an adapter class that implements `IBaseRepository`. The adapters differ mainly in how they identify a model: TypeORM uses an entity class, Prisma uses a model name (string). Feature code is insulated from this difference because repositories are created by the `composer` (see [How to Add a New Feature](./add-feature.md)).

### Implementing IBaseRepository for TypeORM

`TypeOrmRepositoryAdapter` receives the entity class (`EntityTarget<TEntity>`) and an optional `TypeOrmDataSourceManager`. When no manager is passed it falls back to the singleton (`TypeOrmDataSourceManager.getInstance()`), then obtains the TypeORM `Repository` of the entity from the data source and delegates every contract method to it.

```ts
export class TypeOrmRepositoryAdapter<
  TEntity extends LiteralObject
> implements IBaseRepository<TEntity> {
  private typeormRepo: Repository<TEntity>
  private dataSourceManager: TypeOrmDataSourceManager

  constructor(
    protected entity: EntityTarget<TEntity>,
    dataSourceManager?: TypeOrmDataSourceManager
  ) {
    // Use provided DataSourceManager or get the singleton instance
    this.dataSourceManager =
      dataSourceManager || TypeOrmDataSourceManager.getInstance()

    // Get the TypeORM repository for the entity
    this.typeormRepo = this.dataSourceManager
      .getDataSource()
      .getRepository(entity)
  }

  // IBaseRepository implementation
}
```

### Implementing IBaseRepository for Prisma

`PrismaRepositoryAdapter` is created with the Prisma model name (a string), an optional `PrismaManager` (falls back to the singleton) and an optional map of selectors (`PrismaSelectorsMap`) from which it picks the configuration of its own model (`selectorConfig`). In its constructor it resolves the Prisma model delegate for that model. It also holds a `PrismaAggregateConverter` instance.

```ts
export class PrismaRepositoryAdapter<
  TEntity extends LiteralObject
> implements IBaseRepository<TEntity> {
  protected readonly converter = new PrismaAggregateConverter()
  protected manager: PrismaManager
  protected delegate: PrismaModelDelegate<TEntity>
  protected selectorConfig?: ModelSelectorConfig

  constructor(
    private readonly model: string,
    prismaManager?: PrismaManager,
    selectors?: PrismaSelectorsMap
  ) {
    this.manager = prismaManager ?? PrismaManager.getInstance()
    this.selectorConfig = selectors?.get(this.model)

    this.delegate = this.resolveDelegate(this.manager, this.model)
  }

  // IBaseRepository implementation
}
```

## Example: Behavior of the Prisma Adapter

The Prisma adapter is only one implementation of `IBaseRepository`; this is how it maps the contract, so you know what to expect from an adapter and what another ORM has to reproduce.

| Method                     | How the Prisma adapter does it                                                                                       |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `find`, `findOne`          | `findMany` / `findFirst` with the converted options (`PrismaConverter`), then the configured result transforms       |
| `findAndCount`             | `findMany` and `count` with the same `where`, in parallel                                                            |
| `findOneBy`, `findOneById` | `findFirst` with the converted `where` (`{ id }` for `findOneById`); `select` and `include` are not applied          |
| `getCount`                 | `count` with the converted `where`. **Without a `where` it returns `0`**                                             |
| `aggregate`                | `groupBy` or `aggregate`, reshaped into flat rows (see [Aggregation](./aggregation.md))                              |
| `create`, `createOne`      | `create` (`create` dispatches to `createOne` or `createMany` by the type of `data`)                                  |
| `createMany`               | `createManyAndReturn`, so the created rows are returned                                                              |
| `update`                   | `updateMany`, then `findMany` with the same `where`; returns one entity when exactly one matched, an array otherwise |
| `findOneAndUpdate`         | `findFirst` to resolve the row, then `update` by `id`; `null` when nothing matched. Only `find.where` is used        |
| `findOneAndDelete`         | `findFirst`, then `delete` by `id`; `null` when nothing matched                                                      |
| `delete`                   | `deleteMany`; returns the number of deleted rows                                                                     |
| `increment`                | `updateMany` with `{ [propertyPath]: { increment: value } }`                                                         |

Behavior shared by the methods:

- **Unique violations.** `createOne` and `createMany` translate a Prisma unique-constraint error (`P2002`) into the core's `UniqueConstraintViolationError`, carrying the violated fields.
- **Primary key.** Every model is expected to have an `id` primary key: `findOneById`, `findOneAndUpdate` and `findOneAndDelete` rely on it.
- **Flat increments.** `propertyPath` is a top-level scalar field (`'views'`); paths into JSON fields are not supported.
- **PostgreSQL.** `createMany` uses `createManyAndReturn`, which is available for PostgreSQL.
- **Model name.** The adapter is created with the camelCase Prisma model name (`'chapter'`, `'manga'`), the same string a service passes as its `table`.

### Transaction Repositories

Inside a transaction the same adapter is used with a client bound to the transaction (`PrismaTransactionProvider`): it has every method above, on the transaction's connection. See [Transactions](./transactions.md).
