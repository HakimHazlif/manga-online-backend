# Service Layer (Business Logic)

## Overview

The Service Layer is responsible for handling the application's business logic. It acts as an intermediary between the controllers (HTTP layer) and the repositories (data access layer), ensuring that all business rules are enforced before any data persistence operations occur.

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
    sorting?: SortingParams
  ): Promise<[TEntity[], number]>

  /**
   * Finds a single entity by its ID
   * @param joinedTable - Optional relations to include (e.g., 'user', 'category')
   */
  findOneById(id: number, ...joinedTable: string[]): Promise<TEntity>

  /**
   * Finds a single entity by its slug (URL-friendly identifier)
   * @param joinedTable - Optional relations to include
   */
  findOneBySlug(slug: string, ...joinedTable: string[]): Promise<TEntity>

  /**
   * Finds a single entity using custom conditions
   */
  findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[],
    ...joinedTable: string[]
  ): Promise<TEntity>

  /**
   * Finds multiple entities using custom conditions
   */
  findManyBy(
    where: WhereCondition<TEntity>,
    ...joinedTable: string[]
  ): Promise<TEntity[]>
}
```

##### Responsibility

Handles all read-related operations:

- Filtered list retrieval with pagination

- Single entity lookup by various identifiers

- Support for eager loading of relations

- Custom query conditions

#### Write Service Interface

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
   * Updates an entity by its ID
   */
  update(id: number, updateItemDto: Partial<TEntity>): Promise<TEntity>

  /**
   * Finds an entity by condition and updates it
   */
  findOneAndUpdate(
    where: WhereCondition<TEntity>,
    updateItemDto: Partial<TEntity>
  ): Promise<TEntity>
}
```

##### Responsibility

Handles all write-related operations:

- Single and bulk creation

- Updates by ID or custom conditions

- Find-and-update operations

#### Delete Service Interface

```ts
export interface IDeleteService<TEntity> {
  /**
   * Deletes an entity by its ID
   */
  deleteById(id: number): Promise<void>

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

| Type               | Purpose                                          |
| ------------------ | ------------------------------------------------ |
| `TFilterParams`    | Defines available filters for findAll operations |
| `PaginationParams` | Controls page number, page size, and offset      |
| `SortingParams`    | Defines sorting field and direction              |
| `WhereCondition`   | Represents custom query conditions               |

For detailed documentation, see:

- **Filter and Pagination**

- **FindOptionsBuilder: How to Build Find Options**

## BaseService Implementation

The `BaseService` abstract class provides a **default implementation** of all service interfaces, reducing boilerplate code when creating new feature services.

```ts
export abstract class BaseService<
  TEntity extends ObjectLiteral
> implements AllService<TEntity> {
  /**
   * Default fields to select when joining with user/users tables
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
    public table: string
  ) {}

  // ============== Read Operations ==============

  async findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams
  ): Promise<[TEntity[], number]> {
    // Implementation
  }

  async findOneById(id: number, ...joinedTable: string[]): Promise<TEntity> {
    // Implementation
  }

  async findOneBySlug(
    slug: string,
    ...joinedTable: string[]
  ): Promise<TEntity> {
    // Implementation
  }

  async findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[],
    ...joinedTable: string[]
  ): Promise<TEntity> {
    // Implementation
  }

  async findManyBy(
    where: WhereCondition<TEntity>,
    ...joinedTable: string[]
  ): Promise<TEntity[]> {
    // Implementation
  }

  // ============== Write Operations ==============

  async createOne(createItemDto: Partial<TEntity>): Promise<TEntity> {
    // Implementation
  }

  async createMany(createItemDto: Partial<TEntity>[]): Promise<TEntity[]> {
    // Implementation
  }

  async update(id: number, updateItemDto: Partial<TEntity>): Promise<TEntity> {
    // Implementation
  }

  async findOneAndUpdate(
    where: WhereCondition<TEntity>,
    updateItemDto: Partial<TEntity>,
    ...joinedTables: string[]
  ): Promise<TEntity> {
    // Implementation
  }

  // ============== Delete Operations ==============

  async deleteById(id: number): Promise<void> {
    // Implementation
  }

  async deleteBy(where: WhereCondition<TEntity>): Promise<void> {
    // Implementation
  }

  // ============== Protected Helpers ==============

  /**
   * Applies where, relations, and user field selection when joining user tables
   * Prevents over-fetching sensitive user data
   */
  private refactorWhereOptions(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[],
    joinedTables: string[]
  ): FindOptions<TEntity> {
    const whereOptions = FindOptionsBuilder.create<TEntity>()
      .where(where)
      .relations(
        joinedTables.reduce((map, table) => {
          if (table)
            return {
              ...map,
              [table]: true
            }

          return map
        }, {})
      )

    if (joinedTables.includes('user')) {
      whereOptions.select({
        user: this.selectedUserProperties
      })
    } else if (joinedTables.includes('users')) {
      whereOptions.select({
        users: this.selectedUserProperties
      })
    }

    return whereOptions.build()
  }
}
```

### Dependency Injection

```ts
constructor(
  protected readonly repository: IBaseRepository<TEntity>,
  public readonly table: string
) {}
```

The `BaseService` receives two dependencies:

- `repository`: The data access layer implementation (following `IBaseRepository`). It's important to be the first dependency.

- `table`: The database table name for building queries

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

### Key Points for Feature Services

| Aspect             | Description                                            |
| ------------------ | ------------------------------------------------------ |
| Generic Parameters | Specify entity type and filter params                  |
| Constructor        | Inject repository and call super()                     |
| Method Override    | Override base methods when custom logic needed         |
| Custom Methods     | Add feature-specific business logic                    |
| FindOptionsBuilder | Use `FindOptionsBuilder` for find options              |
| User Fields        | Apply `applyUserFieldSelection` when joining user data |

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
