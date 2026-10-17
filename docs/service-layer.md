# Service Layer (Business Logic)

## Overview

The Service Layer is responsible for handling the application's business logic. It acts as an intermediary between the controllers (HTTP layer) and the repositories (data access layer), ensuring that all business rules are enforced before any data persistence operations occur.

Feature services extend `BaseService`, receive an `IBaseRepository` through constructor injection (wired by `composer.createModule`), and use `FindOptionsBuilder` to describe queries.

## Core Responsibilities

| Responsibility      | Description                                                         |
| ------------------- | ------------------------------------------------------------------- |
| Business Rules      | Enforces application-specific logic and constraints                 |
| Validation          | Validates data and conditions before database operations            |
| Orchestration       | Coordinates multiple repository operations and transactions         |
| Query Structuring   | Builds and manages filters, pagination, and sorting options         |
| Data Transformation | Shapes data for presentation (e.g., selecting specific user fields) |

## Core Abstractions

The service layer is built around three core interfaces, each responsible for a specific category of business operations. This separation follows the Interface Segregation Principle (ISP).

#### 1. Read Service Interface

```ts
export interface IReadService<TEntity> {
  /**
   * Retrieves multiple entities with filtering, pagination, and sorting,
   * always from the database
   * @returns Tuple of [entities array, total count]
   */
  findAll(
    filters?: WhereCondition<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]>

  /** Same as `findAll`, served from the cache when the service opted in */
  readAll(
    filters?: WhereCondition<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]>

  /**
   * Finds a single entity by its ID, always from the database
   * @param find - optional `include` (relations to load) and `select`
   */
  findOneById(
    id: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity>

  /** Same as `findOneById`, served from the cache when the service opted in */
  readOneById(
    id: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity>

  /**
   * Finds a single entity by its slug (URL-friendly identifier)
   * @param find - optional `include` and `select`
   */
  findOneBySlug(
    slug: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity>

  /** Same as `findOneBySlug`, served from the cache when the service opted in */
  readOneBySlug(
    slug: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity>

  /**
   * Finds a single entity using custom conditions
   */
  findOneBy(find: FindOneOptions<TEntity>): Promise<TEntity>

  /** Same as `findOneBy`, served from the cache when the service opted in */
  readOneBy(find: FindOneOptions<TEntity>): Promise<TEntity>

  /**
   * Finds multiple entities using custom conditions
   */
  findManyBy(find: FindOptions<TEntity>): Promise<TEntity[]>

  /** Same as `findManyBy`, served from the cache when the service opted in */
  readManyBy(find: FindOptions<TEntity>): Promise<TEntity[]>
}
```

##### Responsibility

Handles all read-related operations:

- Filtered list retrieval with pagination

- Single entity lookup by various identifiers

- Typed, optional eager loading of relations through the `include` parameter

- Custom query conditions

#### 2. Write Service Interface

```ts
export interface IWriteService<TEntity> {
  /**
   * Creates a single entity
   */
  createOne(createItemDto: Partial<TEntity>): Promise<TEntity>

  /**
   * Creates multiple entities in bulk
   */
  createMany(createItemDto: Partial<TEntity>[]): Promise<TEntity[]>

  /**
   * Updates the entity that matches a condition
   */
  update(updateOptions: {
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[]
    update: Partial<TEntity>
  }): Promise<TEntity>

  /**
   * Finds an entity (optionally loading relations) and updates it
   */
  findOneAndUpdate(updateOptions: {
    find: FindOneOptions<TEntity>
    update: Partial<TEntity>
  }): Promise<TEntity>
}
```

##### Responsibility

Handles all write-related operations:

- Single and bulk creation

- Updates by condition (`update`)

- Find-and-update operations

#### 3. Delete Service Interface

```ts
export interface IDeleteService<TEntity> {
  /**
   * Deletes an entity by its ID
   */
  deleteById(id: string): Promise<void>

  /**
   * Deletes entities matching a condition
   */
  deleteBy(where: WhereCondition<TEntity>): Promise<void>
}
```

##### Responsibility

Handles deletion operations:

- Delete by ID

- Delete using custom conditions

### Combined Service Interface

For convenience, we combine all three interfaces into a single abstraction:

```ts
export interface AllService<TEntity>
  extends
    IReadService<TEntity>,
    IWriteService<TEntity>,
    IDeleteService<TEntity> {}
```

This ensures that services implementing `AllService` support full CRUD functionality while maintaining the separation of concerns at the interface level.

### Supporting Types

The service layer relies on several utility types to standardize operations:

| Type                | Purpose                                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `WhereCondition<T>` | The filters accepted by `findAll`/`readAll`, built by `validateFilterDto` (see [Query Parameters](./query-params.md))         |
| `PaginationParams`  | Controls page number, page size, and offset                                                                                   |
| `SortingParams<T>`  | Sorting field (`sortBy`) and direction (`sortOrder`)                                                                          |
| `WhereCondition`    | Represents custom query conditions                                                                                            |
| `IncludeConfig<T>`  | Typed description of the relations to load (`include`), with optional per-relation `where`, `select`, `include` and `orderBy` |
| `FindOneOptions<T>` | `FindOptions<T>` without `skip`, `take` and `orderBy`: the options of a single-entity read                                    |

For detailed documentation, see:

- [Query Parameters (filters, pagination, sorting)](./query-params.md)

- [FindOptionsBuilder: how to build find options](./find-options-builder.md)

## BaseService Implementation

The `BaseService` abstract class provides a **default implementation** of all service interfaces, reducing boilerplate code when creating new feature services. It lives in `src/core/services/base.service.ts`, implements `AllService<TEntity>`, and requires the entity type to extend `LiteralObject`.

```ts
export abstract class BaseService<
  TEntity extends LiteralObject
> implements AllService<TEntity> {
  /**
   * Default fields to select when including the user/users relation
   * Prevents exposing sensitive user data (password, email, etc.)
   */
  protected selectedUserProperties: SelectConfig<IUser> = {
    id: true,
    username: true,
    avatar: true,
    providerId: true
  }

  /**
   * Caching rules of this service. OFF by default: a feature service opts in
   * (see cachePolicy), and only for public, read-heavy data.
   */
  protected readonly cachePolicy: CachePolicy = CACHE_DISABLED

  /** A field, so a unit test can replace it. */
  protected readonly cache: CacheService = cacheService

  constructor(
    protected readonly repository: IBaseRepository<TEntity>,
    protected readonly defaultModelSelection: SelectConfig<TEntity>,
    public readonly table: string
  ) {}

  // ============== Read Operations: find* (database) and read* (cached) ==============

  async findAll(
    filters?: WhereCondition<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    // Implementation
  }

  async readAll(
    filters?: WhereCondition<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    // Implementation
  }

  async findOneById(
    id: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity> {
    // Implementation
  }

  async readOneById(
    id: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity> {
    // Implementation
  }

  // findOneBySlug / readOneBySlug, findOneBy / readOneBy and
  // findManyBy / readManyBy follow the same pattern

  /**
   * Like findOneBy, but returns null instead of throwing a 404. Not cached.
   * Use it for existence and ownership checks.
   */
  async findOne(find: FindOneOptions<TEntity>): Promise<TEntity | null> {
    // Implementation
  }

  /**
   * Atomic increment of a numeric field (views counters). Does not invalidate the cache.
   */
  async incrementBy(options: {
    where: WhereCondition<TEntity>
    field: keyof TEntity
    value: number
  }): Promise<void> {
    // Implementation
  }

  // ============== Write Operations (each one bumps the cache version of the table) ==============

  async createOne(createItemDto: Partial<TEntity>): Promise<TEntity> {
    // Implementation
  }

  async createMany(createItemsDto: Partial<TEntity>[]): Promise<TEntity[]> {
    // Implementation
  }

  async update({
    where,
    update
  }: {
    where: WhereCondition<TEntity>
    update: Partial<TEntity>
  }): Promise<TEntity> {
    // Implementation
  }

  async findOneAndUpdate({
    find,
    update
  }: {
    find: FindOneOptions<TEntity>
    update: Partial<TEntity>
  }): Promise<TEntity> {
    // Implementation
  }

  // ============== Delete Operations ==============

  async deleteById(id: string): Promise<void> {
    // Implementation
  }

  async deleteBy(where: WhereCondition<TEntity>): Promise<void> {
    // Implementation
  }

  // ============== Protected Helpers ==============

  /**
   * Finds one entity or throws a 404 AppError
   */
  protected async findOneOrFail(find: FindOptions<TEntity>): Promise<TEntity> {
    // Implementation
  }

  /**
   * Runs a read through the cache when this service opted in, otherwise directly
   */
  protected cached<T>(
    kind: 'one' | 'list',
    params: unknown,
    loader: () => Promise<T>
  ): Promise<T> {
    // Implementation
  }

  /**
   * Marks the cached reads of this table as stale. Call it from any
   * feature-specific method that writes to the repository directly.
   */
  protected async invalidateCache(): Promise<void> {
    // Implementation
  }

  // ============== Private Helpers ==============

  /**
   * Replaces `user: true` / `users: true` with a restricted select
   * (selectedUserProperties), so sensitive user data is not exposed by default
   */
  private applyUserSelection(
    include: IncludeConfig<TEntity>
  ): IncludeConfig<TEntity> {
    const relations: Record<string, unknown> = { ...include }

    for (const key of ['user', 'users']) {
      if (relations[key] === true) {
        relations[key] = { select: this.selectedUserProperties }
      }
    }

    return relations as IncludeConfig<TEntity>
  }
}
```

### How the Base Methods Work

- **Two families of read methods.** The `find*` methods (`findAll`, `findOneById`, `findOneBySlug`, `findOneBy`, `findManyBy`) **always read the database**: use them when the latest data is needed. Their `read*` twins (`readAll`, `readOneById`, `readOneBySlug`, `readOneBy`, `readManyBy`) build the same query but run it through the cache when the service opted in (see [Caching](#caching)); without a `cachePolicy` they behave like `find*`. The controller chooses between them (see [Controller Layer](./controller-layer.md)).

- **`findAll` / `readAll`** build a `FindOptions` with the private `buildFindAllOptions` (the filters as `where`, the default selection as `select`, `orderBy`, `skip`, `take`).

- **`findOneById`, `findOneBySlug`** take the `id` or `slug` and an options object (`{ include?, select? }`; pass `{}` when there is none); the method builds the `where`. **`findOneBy`** takes a `FindOneOptions<TEntity>` (`where`, `select`, `include`) and **`findManyBy`** a `FindOptions<TEntity>` (which also allows `orderBy`, `skip` and `take`). When `include` is given it goes through `applyUserSelection`, and when no `select` is given the default model selection is used (see [Default Model Selection](#default-model-selection)). The single-entity reads call the protected helper `findOneOrFail`, which throws a 404 `AppError` when nothing is found.

- **`update({ where, update })`** removes the properties of `update` that are `undefined` (so they cannot overwrite data), calls `repository.findOneAndUpdate({ find: { where, select }, update })`, and throws a 404 `AppError` when no entity matches.

- **`findOneAndUpdate({ find, update })`** does the same cleaning, applies `applyUserSelection` and the default selection to `find`, throws a 404 `AppError` when nothing matches, and returns the updated entity.

- **`findOne(find)`** is `findOneBy` without the 404: it returns `null` when nothing matches (the default selection is applied when `select` is missing). It is used by ownership checks, where "not found" must become a `403`, not a `404`.

- **`incrementBy({ where, field, value })`** calls `repository.increment({ where, field, value })`: an atomic increment, with no read-modify-write race.

- **`createOne`, `createMany`** delegate to the repository (`createOne({ data })`, `createMany({ data })`).

- **`deleteById(id)`** and **`deleteBy(where)`** first check with `findOneOrFail` that something matches, then delete.

- **Every write** (`create*`, `update`, `findOneAndUpdate`, `delete*`) bumps the cache version of the table with `invalidateCache()`.

- **`cached(kind, params, loader)`** and **`invalidateCache()`** (protected) are the cache helpers; feature services can use them in their own methods.

- **`applyUserSelection`** (private) restricts the `user` / `users` relations of an `include` object (see [User Field Selection](#user-field-selection)).

### Default Model Selection

Every model has a **default selection**: the fields that are returned when the caller gives no `select`. It is the second constructor parameter of `BaseService` (a `SelectConfig<TEntity>`), and it is used as the `select` of `findAll` / `readAll`, `findManyBy` / `readManyBy`, `findOneOrFail`, `update` and `findOneAndUpdate` whenever the options have none.

Define it as two small objects: the fields every model has, and the fields of the feature:

```ts
export const commonSelector = {
  id: true,
  createdAt: true,
  updatedAt: true
}

export const chapterSelector = {
  slug: true,
  name: true,
  number: true,
  volume: true,
  views: true,
  mangaId: true,
  userId: true
}
```

The feature service merges them and passes the result to `super`:

```ts
export class ChapterService extends BaseService<IChapter> {
  constructor(
    protected readonly chapterRepository: IBaseRepository<IChapter>,
    private readonly ormModule: OrmModule
  ) {
    const selectChapter: SelectConfig<IChapter> = {
      ...commonSelector,
      ...chapterSelector
    }

    super(chapterRepository, selectChapter, 'chapter')
  }
}
```

> Keep the selection in a property (`protected selectChapter: SelectConfig<IChapter>`, assigned after `super`) only when an override or an extra method of the service needs it.

### Loading Relations

The read methods receive the relations to load as a typed `include` object (`IncludeConfig<TEntity>`) inside their options object, so a misspelled relation fails at compile time:

```ts
await mangaService.findOneById(id, {
  include: { categories: true, status: true }
})

// A relation can carry its own options
await chapterService.findOneBySlug(slug, {
  include: { manga: { select: { id: true, title: true } } }
})

await mangaService.findManyBy({
  where: { hot: true },
  include: { categories: true },
  take: 10
})
```

### Counting Views

`BaseService` does not count views. `incrementBy({ where, field, value })` is the generic building block: it calls `IBaseRepository.increment` (atomic, no read-modify-write) and does **not** invalidate the cache. A feature service wraps it in its own method, for example `ChapterService.countView(id, viewer)`, which deduplicates through a `ViewCounter` injected with `injectIntoService: [viewCounter]` and never throws. See [The Views Counter](./cache.md#the-views-counter).

### Caching

Reads can be served from Redis. Caching needs **two opt-ins**:

1. the **service** declares a `cachePolicy` (without one, every `read*` method reads the repository), and
2. the **route** adds the `applyCache` middleware, which makes the controller call the `read*` methods instead of the `find*` ones (see [Controller Layer](./controller-layer.md)).

Every write bumps the cache version of the table, whether or not the writing service caches its own reads.

```ts
export class MangaService extends BaseService<IManga> {
  protected readonly cachePolicy = cachePolicy({
    dependsOn: ['author', 'category', 'status', 'comictype']
  })

  constructor(protected readonly mangaRepository: IBaseRepository<IManga>) {
    super(mangaRepository, { ...commonSelector, ...mangaSelector }, 'manga')
  }
}
```

Only cache public, read-heavy data, never data that depends on the user. The details (keys, versions, `dependsOn`, configuration, testing) are in [Caching](./cache.md).

### Dependency Injection

```ts
constructor(
  protected readonly repository: IBaseRepository<TEntity>,
  protected readonly defaultModelSelection: SelectConfig<TEntity>,
  public readonly table: string
) {}
```

The `BaseService` receives three dependencies:

- `repository`: The data access layer implementation (following `IBaseRepository`). It's important to be the first dependency. `composer.createModule` injects the repository first, followed by any `injectIntoService` entries.

- `defaultModelSelection`: the fields returned when a caller gives no `select` (see [Default Model Selection](#default-model-selection)). The feature service builds it and passes it to `super`; it is not injected.

- `table`: the feature's table/entity name (for example `'manga'`), exposed as the public read-only `table` property, used in the not-found message and as the base of the cache keys.

## User Field Selection

The `selectedUserProperties` field ensures that when joining with `user` or `users` tables, only **non-sensitive fields** are returned:

```ts
protected selectedUserProperties: SelectConfig<IUser> = {
  id: true,
  username: true,
  avatar: true,
  providerId: true
  // ❌ password, email, etc. are excluded
}
```

The restriction is applied by the private helper `applyUserSelection`, which every read method (and `findOneAndUpdate`) calls on `include` before querying: when `include.user` or `include.users` is `true`, it is replaced with `{ select: selectedUserProperties }`. Without this step `include: { user: true }` would load the whole user, including password and email. An explicit configuration such as `{ user: { select: ... } }` is left untouched, so it is the caller's responsibility; routes are written by developers, not by clients. The relation keys are only known at runtime, so the resulting map is cast back to `IncludeConfig<TEntity>`. Because `selectedUserProperties` is `protected`, a feature service can override it to expose different user fields.

## Creating Feature-Specific Services

### Important Note

Do not use `BaseService` for User-related services (`UserService`, `AuthService`, `OAuthService`). User authentication and authorization have unique security requirements that require custom implementations.

See: **How to implement a User feature**

### Example: Manga Service

```ts
export class MangaService extends BaseService<IManga> {
  constructor(protected readonly mangaRepository: IBaseRepository<IManga>) {
    // Inject repository, default selection and table name
    super(mangaRepository, { ...commonSelector, ...mangaSelector }, 'manga')
  }

  // override Parent Methods
  // Add Feature-Specific Methods
}
```

The repository is the first constructor parameter and is passed to `super` together with the default model selection and the table name. Extra dependencies come after the repository and are supplied through `injectIntoService` when the module is created (for example `ChapterService` receives `ormModule` as a second parameter; see [How to Add a New Feature](./add-feature.md)).

### Key Points for Feature Services

| Aspect              | Description                                                                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Generic Parameter   | Only the entity interface, e.g. `BaseService<IManga>`                                                                                              |
| Constructor         | Inject the repository (first parameter), build the default selection and call `super(repository, selection, 'table')`                              |
| Method Override     | Override base methods when custom logic needed                                                                                                     |
| Custom Methods      | Add feature-specific business logic                                                                                                                |
| FindOptionsBuilder  | Use `FindOptionsBuilder` for find options                                                                                                          |
| Relations           | Callers pass a typed `include` (`IncludeConfig<TEntity>`) inside the options object, not relation-name strings                                     |
| Method arguments    | `findOneById(id, { include })`, `findOneBySlug(slug, { include })`, `findOneBy(find)`, `findManyBy(find)`, `update({ where, update })`, ...        |
| Default selection   | Merge `commonSelector` with a feature selector (for example `chapterSelector`) and pass it to `super`                                              |
| `find*` and `read*` | `find*` always reads the database; `read*` reads through the cache when the service opted in                                                       |
| Cache               | Opt in with a `cachePolicy` for public, read-heavy data; custom writes must call `invalidateCache()` (see [Caching](./cache.md))                   |
| User Fields         | `BaseService` replaces `user: true` / `users: true` in `include` with `selectedUserProperties`; override it only when a feature needs other fields |

### Service Layer Best Practices

**✅ Do's**

- Keep business logic only in services, never in controllers

- Use transactions for operations affecting multiple entities (see [Transactions](./transaction.md))

- Validate input before passing to repositories

- Return domain objects, not database entities directly

- Use custom exceptions for business rule violations

**❌ Don'ts**

- Don't access the database directly (use repositories)

- Don't put HTTP-related logic in services

- Don't expose sensitive data (use field selection)

- Don't create circular dependencies between services

## Summary

The service layer provides:

1. Clear separation of business logic from HTTP and data access

2. Reusable abstractions through IReadService, IWriteService, and IDeleteService

3. Boilerplate reduction via BaseService

4. Flexibility to override and extend for feature-specific needs

5. Security through controlled field selection for sensitive data

This architecture ensures that your business logic remains **clean, testable, and maintainable** as your application grows.
