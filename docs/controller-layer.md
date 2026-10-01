# Controller Layer (HTTP Handling)

## Table of Contents

- [Overview](#overview)
- [Core Responsibilities](#core-responsibilities)
- [Core Abstraction: BaseController](#core-abstraction-basecontroller)
  - [Generic Parameters Explained](#generic-parameters-explained)
  - [Response Classes](#response-classes)
  - [Error Responses](#error-responses)
  - [Middleware Integration](#middleware-integration)
    - [Filter and Pagination Middleware](#filter-and-pagination-middleware)
    - [Relation Inclusion Middleware](#relation-inclusion-middleware)
- [Creating Feature-Specific Controllers](#creating-feature-specific-controllers)
  - [Three Ways to Use BaseController Methods](#three-ways-to-use-basecontroller-methods)
- [Summary](#summary)

## Overview

The Controller Layer is responsible for handling HTTP requests and responses. It acts as the entry point to your application, receiving client requests, delegating them to the appropriate service, and sending formatted responses back to the client.

Controllers are created by `composer.createModule`, which injects the feature's service as the first constructor argument (see [How to Add a New Feature](./add-feature.md)). Input validation is performed by route middleware before a handler runs.

## Core Responsibilities

| Responsibility         | Description                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Request Parsing        | Extracts and validates data from request parameters, body, and query strings                                        |
| Input Validation       | Handled by route middleware (`validateBodyDto`, `validateFilterDto`, `validRequiredParams`) before the handler runs |
| Service Delegation     | Calls the appropriate service methods to execute business logic                                                     |
| Response Formatting    | Structures and sends HTTP responses with proper status codes                                                        |
| Error Handling         | Catches exceptions and transforms them into appropriate HTTP error responses                                        |
| Middleware Integration | Applies pre-processing logic (authentication, validation, etc.)                                                     |

## Core Abstraction: BaseController

The `BaseController` abstract class provides a standardized implementation of common CRUD operations, reducing boilerplate code when creating new feature controllers.

| Handler                      | Route (convention)   | Service call                            | Success response                                   |
| ---------------------------- | -------------------- | --------------------------------------- | -------------------------------------------------- |
| `findAll`                    | `GET /`              | `findAll(filters, pagination, sorting)` | `OkResponseWithMetadata` (offset, limit, total)    |
| `findOneById`                | `GET /:id`           | `findOneById(id, ...req.relations)`     | `OkResponse`; 404 `AppError` when nothing is found |
| `findOneBySlug`              | `GET /slug/:slug`    | `findOneBySlug(slug, ...req.relations)` | `OkResponse`; 404 `AppError` when nothing is found |
| `create`                     | `POST /`             | `createOne(req.body)`                   | `CreatedResponse`                                  |
| `update`                     | `PUT` / `PATCH /:id` | `update(id, req.body)`                  | `OkResponse`                                       |
| `delete`                     | `DELETE /:id`        | `deleteById(id)`                        | `204` without a body                               |
| `includeRelations(...names)` | middleware           | stores the names in `req.relations`     | calls `next()`                                     |

All handlers are arrow-function properties wrapped in `catchAsync`, so rejected promises reach the global error handler. `BaseController` exposes only a subset of the service API: there is no handler for `createMany`, `findOneBy`, `findManyBy`, `deleteBy` or `findOneAndUpdate`, so add custom handlers when you need them.

```ts
export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>
> {
  constructor(protected readonly service: TService) {}

  // ============== Read Operations ==============

  /**
   * Retrieves all entities with filtering, pagination, and sorting
   * @route GET /api/resource
   */
  findAll = catchAsync(async (req, res, next) => {
    // Extract metadata from res.locals (set by middleware)
    const filters: FilterParams<TEntity> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams = res.locals.sorting

    // TODO: Consider implementing Redis caching here
    // This would require discussion with project owner

    // Delegate to service
    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sorting
    )

    // Send formatted response with metadata
    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  /**
   * Retrieves a single entity by its ID
   * @route GET /api/resource/:id
   */
  findOneById = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const relations = req.relations || []

    const result = await this.service.findOneById(id, ...relations)

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ID: ${id}`, 404)
      )

    new OkResponse(res, result).send()
  })

  /**
   * Retrieves a single entity by its slug
   * @route GET /api/resource/slug/:slug
   */
  findOneBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const relations = req.relations || []

    const result = await this.service.findOneBySlug(slug, ...relations)

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ slug: ${slug}`, 404)
      )

    new OkResponse(res, result).send()
  })

  // ============== Write Operations ==============

  /**
   * Creates a new entity
   * @route POST /api/resource
   */
  create = catchAsync(async (req, res, next) => {
    const newItem = req.body

    const item = await this.service.createOne(newItem)

    new CreatedResponse(res, item).send()
  })

  /**
   * Updates an existing entity
   * @route PUT /api/resource/:id
   * @route PATCH /api/resource/:id
   */
  update = catchAsync(async (req, res, next) => {
    const { id } = req.params
    const updatedItem = req.body
    const item = await this.service.update(id, updatedItem)

    new OkResponse(res, item).send()
  })

  // ============== Delete Operations ==============

  /**
   * Deletes an entity
   * @route DELETE /api/resource/:id
   */
  delete = catchAsync(async (req, res, next) => {
    const { id } = req.params

    await this.service.deleteById(id)

    res.sendStatus(204)
  })

  // ============== Middleware Utilities ==============

  /**
   * Middleware to specify which relations should be included in the query
   * @param relations - Names of relations to include (e.g., 'user', 'category')
   * @example router.get('/:id', controller.includeRelations('user', 'comments'), controller.findOneById)
   */
  includeRelations = (...relations: string[]) =>
    catchAsync(async (req, res, next) => {
      req.relations = relations

      next()
    })
}
```

### Generic Parameters Explained

| Parameter  | Description                                              | Example              |
| ---------- | -------------------------------------------------------- | -------------------- |
| `TEntity`  | The entity type this controller handles                  | `IManga`, `IChapter` |
| `TService` | The service class (must implement `AllService<TEntity>`) | `MangaService`       |

`BaseController` takes only these two generics. Filter DTOs are not a generic parameter; they are applied on the route with `validateFilterDto`.

### Response Classes

The controller uses standardized response classes such as `OkResponse`, `OkResponseWithMetadata`, and `CreatedResponse` for consistent API output.
For detailed documentation, see **Response Handling** _(link to be added)_.

### Error Responses

```ts
// Not found error
return next(new AppError(`Item with ID: ${id} not found`, 404))
// Output:
// {
//   "status": "error",
//   "message": "Item with ID: 123 not found"
// }
```

When a lookup returns nothing, the base handlers call `next(new AppError(message, 404))`. Exceptions thrown inside handlers are caught by `catchAsync` and forwarded to the global error handler. Note that the messages hard-coded in `findOneById` and `findOneBySlug` are written in Arabic.

For detailed documentation, see **Error Handling** _(link to be added)_.

### Middleware Integration

#### Filter and Pagination Middleware

`validateFilterDto(Dto)` validates the query-string filters against a DTO and stores the result in `res.locals.filterQueries`. The pagination middleware parses pagination and sorting and stores them in `res.locals.pagination` and `res.locals.sorting`. `findAll` reads all three.

```ts
// In your routes file
router.get(
  '/',
  validateFilterDto(FindMangaParams), // Parses and validates ?filter=[op]value
  applyPaginationAndSorting, // Parses ?page=1&limit=10&sortBy=createdAt&sortOrder=DESC
  mangaController.findAll
)
```

For detailed documentation, see: **[Query Parameters](./query-params.md)**

#### Relation Inclusion Middleware

`includeRelations(...names)` stores the relation names in `req.relations`. `findOneById` and `findOneBySlug` spread them into the service call (`...relations`), which loads them together with the entity.

```ts
// Include related entities in the response
router.get(
  '/:id',
  mangaController.includeRelations('author', 'categories', 'chapters'),
  mangaController.findOneById
)
```

## Creating Feature-Specific Controllers

Do not use `BaseController` for User-related controllers (`UserController`, `AuthController`, `OAuthController`). User authentication and authorization have unique security requirements that require custom implementations.

See: **How to implement a User feature** _(link to be added)_.

**Example: Manga Controller**

```ts
export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  // Override Parent Methods
  // Add Feature-Specific Methods
}
```

> `service` must be the first dependency. Extra dependencies come after it and are supplied through `injectIntoController` of `composer.createModule`.

### Three Ways to Use BaseController Methods

When defining routes, you have three options for using controller methods:

**Option 1: Use Parent Method Directly**

```ts
// Simplest approach - use the inherited method as-is
router.get(
  '/',
  validateFilterDto(FindMangaParams),
  applyPaginationAndSorting,
  mangaController.findAll // ← Direct use of parent method
)
```

**Option 2: Override Parent Method**

Defining a property with the same name replaces the inherited handler.

```ts
// In your controller class
export class MangaController extends BaseController<...> {
  // Override with custom logic
  findAll = catchAsync(async (req, res, next) => {
    // Custom implementation
    console.log('Custom logging for manga findAll')

    // Fully custom logic replaces the inherited handler
    const [results, total] = await this.service.findAllWithCustomLogic()
    new OkResponseWithMetadata(res, results, 0, 10, total).send()
  })
}
```

**Option 3: Add Feature-Specific Methods**

```ts
// In your controller class
export class MangaController extends BaseController<...> {
  // Brand new method not in BaseController
  getTrending = catchAsync(async (req, res, next) => {
    // Feature-specific logic
    const results = await this.service.getTrending()
    new OkResponse(res, results).send()
  })
}

// In routes
router.get('/trending', mangaController.getTrending)  // ← New endpoint
```

## Summary

The Controller Layer provides:

- Standardized CRUD operations through BaseController

- Consistent response formatting with response classes

- Error handling via catchAsync wrapper and AppError

- Middleware integration for filters, pagination, and relations

- Flexibility to override, extend, or use parent methods directly

- Clean separation between HTTP handling and business logic

This architecture ensures that your API endpoints remain consistent, maintainable, and scalable as your application grows.
