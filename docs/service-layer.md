# Service Layer (Business Logic)

// TODO: add aggregation and transaction secotions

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
   * Retrieves multiple entities with filtering, pagination, and sorting
   * @returns Tuple of [entities array, total count]
   */
  findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]>

  /**
   * Finds a single entity by its ID
   * @param find - the `id`, plus the optional `include` (relations to load) and `select`
   */
  findOneById(
    find: Omit<FindOneOptions<TEntity>, 'where'> & { id: string }
  ): Promise<TEntity>

  /**
   * Finds a single entity by its slug (URL-friendly identifier)
   * @param find - the `slug`, plus the optional `include` and `select`
   */
  findOneBySlug(
    find: Omit<FindOneOptions<TEntity>, 'where'> & { slug: string }
  ): Promise<TEntity>

  /**
   * Finds a single entity using custom conditions
   */
  findOneBy(find: FindOneOptions<TEntity>): Promise<TEntity>

  /**
   * Finds multiple entities using custom conditions
   */
  findManyBy(find: FindOptions<TEntity>): Promise<TEntity[]>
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
| `FilterParams<T>`   | Filters accepted by `findAll`: the base `id`, `createdAt`, `updatedAt` plus the entity's own fields                           |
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
  protected selectedUserProperties = {
    id: true,
    username: true,
    avatar: true,
    providerId: true
  }

  constructor(
    protected readonly repository: IBaseRepository<TEntity>,
    public readonly table: string
  ) {}

  // ============== Read Operations ==============

  async findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    // Implementation
  }

  async findOneById(
    find: Omit<FindOneOptions<TEntity>, 'where'> & { id: string }
  ): Promise<TEntity> {
    // Implementation
  }

  async findOneBySlug(
    find: Omit<FindOneOptions<TEntity>, 'where'> & { slug: string }
  ): Promise<TEntity> {
    // Implementation
  }

  async findOneBy(find: FindOneOptions<TEntity>): Promise<TEntity> {
    // Implementation
  }

  async findManyBy(find: FindOptions<TEntity>): Promise<TEntity[]> {
    // Implementation
  }

  // ============== Write Operations ==============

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
  protected async findOneOrFail(
    options: FindOptions<TEntity>
  ): Promise<TEntity> {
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

- **`findAll`** builds a `FindOptions` with `FindOptionsBuilder`: the filters go through `QueriesFilter().giveWhere(...)`, `sorting` becomes `orderBy`, and `pagination` becomes `skip` / `take` (defaults: offset `0`, limit `20`). It then calls `repository.findAndCount(...)` and returns `[rows, total]`. See [Query Parameters](./query-params.md).

- **`findOneById`, `findOneBySlug`, `findOneBy`, `findManyBy`** take **one options object**: `{ id, ...}` or `{ slug, ...}` (a `FindOneOptions` without `where`), a `FindOneOptions<TEntity>` (`where`, `select`, `include`), or a `FindOptions<TEntity>` (which also allows `orderBy`, `skip` and `take`). When `include` is given, it first goes through `applyUserSelection`. The single-entity methods then call the protected helper `findOneOrFail`, which throws a 404 `AppError` when nothing is found (and, for the `manga` and `chapter` tables, increments `views`; this is temporary and will move to the manga and chapter services).

- **`update({ where, update })`** removes the properties of `update` that are `undefined` (so they cannot overwrite data), calls `repository.findOneAndUpdate({ find: { where }, update })`, and throws a 404 `AppError` when no entity matches.

- **`findOneAndUpdate({ find, update })`** does the same cleaning, applies `applyUserSelection` to `find.include`, and returns the updated entity.

- **`createOne`, `createMany`** delegate to the repository (`createOne({ data })`, `createMany({ data })`).

- **`deleteById(id)`** deletes by id; **`deleteBy(where)`** first checks with `findOneOrFail` that something matches, then deletes.

- **`applyUserSelection`** (private) restricts the `user` / `users` relations of an `include` object (see [User Field Selection](#user-field-selection)).

### Loading Relations

The read methods receive the relations to load as a typed `include` object (`IncludeConfig<TEntity>`) inside their options object, so a misspelled relation fails at compile time:

```ts
await mangaService.findOneById({
  id,
  include: { categories: true, status: true }
})

// A relation can carry its own options
await chapterService.findOneBySlug({
  slug,
  include: { manga: { select: { id: true, title: true } } }
})

await mangaService.findManyBy({
  where: { hot: true },
  include: { categories: true },
  take: 10
})
```

### Dependency Injection

```ts
constructor(
  protected readonly repository: IBaseRepository<TEntity>,
  public readonly table: string
) {}
```

The `BaseService` receives two dependencies:

- `repository`: The data access layer implementation (following `IBaseRepository`). It's important to be the first dependency. `composer.createModule` injects the repository first, followed by any `injectIntoService` entries.

- `table`: the feature's table/entity name (for example `'manga'`), exposed as the public read-only `table` property and used in the not-found message.

## User Field Selection

The `selectedUserProperties` field ensures that when joining with `user` or `users` tables, only **non-sensitive fields** are returned:

```ts
protected selectedUserProperties = {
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
    // Inject repository and table name
    super(mangaRepository, 'manga')
  }

  // override Parent Methods
  // Add Feature-Specific Methods
}
```

The repository is the first constructor parameter and is passed to `super` together with the table name. Extra dependencies come after it and are supplied through `injectIntoService` when the module is created (for example `ChapterService` receives `ormModule` as a second parameter; see [How to Add a New Feature](./add-feature.md)).

### Key Points for Feature Services

| Aspect             | Description                                                                                                                                        |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Generic Parameter  | Only the entity interface, e.g. `BaseService<IManga>`                                                                                              |
| Constructor        | Inject the repository (first parameter) and call `super(repository, 'table')`                                                                      |
| Method Override    | Override base methods when custom logic needed                                                                                                     |
| Custom Methods     | Add feature-specific business logic                                                                                                                |
| FindOptionsBuilder | Use `FindOptionsBuilder` for find options                                                                                                          |
| Relations          | Callers pass a typed `include` (`IncludeConfig<TEntity>`) inside the options object, not relation-name strings                                     |
| Method arguments   | Read and update methods take one options object (`{ id, include }`, `{ where, update }`, ...)                                                      |
| User Fields        | `BaseService` replaces `user: true` / `users: true` in `include` with `selectedUserProperties`; override it only when a feature needs other fields |

### Service Layer Best Practices

**✅ Do's**

- Keep business logic only in services, never in controllers

- Use transactions for operations affecting multiple entities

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
