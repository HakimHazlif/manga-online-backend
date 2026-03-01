# Controller Layer (HTTP Handling)

## Table of Contents

- [Overview](#overview)
- [Core Responsibilities](#core-responsibilities)
- [Core Abstraction: BaseController](#core-abstraction-basecontroller)
  - [Generic Parameters Explained](#generic-parameters-explained)
  - [Response Classes](#response-classes)
    - [Success Responses](#success-responses)
  - [Error Responses](#error-responses)
  - [Middleware Integration](#middleware-integration)
    - [Filter and Pagination Middleware](#filter-and-pagination-middleware)
    - [Relation Inclusion Middleware](#relation-inclusion-middleware)
- [Creating Feature-Specific Controllers](#creating-feature-specific-controllers)
  - [Three Ways to Use BaseController Methods](#three-ways-to-use-basecontroller-methods)
- [Summary](#summary)

## Overview

The Controller Layer is responsible for handling HTTP requests and responses. It acts as the entry point to your application, receiving client requests, delegating them to the appropriate service, and sending formatted responses back to the client.

## Core Responsibilities

| Responsibility         | Description                                                                  |
| ---------------------- | ---------------------------------------------------------------------------- |
| Request Parsing        | Extracts and validates data from request parameters, body, and query strings |
| Input Validation       | Ensures incoming data meets basic format requirements                        |
| Service Delegation     | Calls the appropriate service methods to execute business logic              |
| Response Formatting    | Structures and sends HTTP responses with proper status codes                 |
| Error Handling         | Catches exceptions and transforms them into appropriate HTTP error responses |
| Middleware Integration | Applies pre-processing logic (authentication, validation, etc.)              |

## Core Abstraction: BaseController

The `BaseController` abstract class provides a standardized implementation of common CRUD operations, reducing boilerplate code when creating new feature controllers.

```ts
export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> {
  constructor(protected readonly service: TService) {}

  // ============== Read Operations ==============

  /**
   * Retrieves all entities with filtering, pagination, and sorting
   * @route GET /api/resource
   */
  findAll = catchAsync(async (req, res, next) => {
    // Extract metadata from res.locals (set by middleware)
    const filters: TFilterParams = res.locals.filterQueries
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

    const result = await this.service.findOneById(Number(id), ...relations)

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
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ID: ${slug}`, 404)
      )

    new OkResponse(res, result).send()
  })

  // ============== Write Operations ==============

  /**
   * Creates a new entity
   * @route POST /api/resource
   */
  creat = catchAsync(async (req, res, next) => {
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
    const item = await this.service.update(Number(id), updatedItem)

    new OkResponse(res, item).send()
  })

  // ============== Delete Operations ==============

  /**
   * Deletes an entity
   * @route DELETE /api/resource/:id
   */
  delete = catchAsync(async (req, res, next) => {
    const { id } = req.params

    await this.service.deleteById(Number(id))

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

| Parameter       | Description                                      | Example             |
| --------------- | ------------------------------------------------ | ------------------- |
| `TEntity`       | The entity type this controller handles          | `IManga` `IChapter` |
| `TService`      | The service class that implements business logic | `MangaService`      |
| `TFilterParams` | Filter parameters type for findAll operations    | `FindMangaParams`   |

### Response Classes

The controller uses standardized response classes for consistent API output:

#### Success Responses

```ts
// Single entity response
new OkResponse(res, item).send()
// Status: 200 OK
// Output:
// {
//   "status": "success",
//   "data": {...}
//   "message"?: "...",
// }

// Paginated response with metadata
new OkResponseWithMetadata(res, items, offset, limit, total).send()
// Status: 200 OK
// Output:
// {
//   "status": "success",
//   "data": {...},
//   "metadata": {
//     "page": 1,
//     "resultsNumber": 20,
//     "pages": 4,
//     "total": 70
//   }
// }

// Created resource response
new CreatedResponse(res, item).send()
// Status: 201 Created
// {
//   "status": "success",
//   "data": { ... }
// }
```

For detailed documentation, see:- Link**Response Classes**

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

For detailed documentation, see: Link**Error Handling**

### Middleware Integration

#### Filter and Pagination Middleware

```ts
// In your routes file
router.get(
  '/',
  validateFilterDto(FindMangaParams), // Parses and validates ?filter=[op]value
  setPaginationAndSorting, // Parses ?page=1&limit=10&sortBy=createdAt&sortOrder=DESC
  mangaController.findAll
)
```

For detailed documentation, see: **[Query Parameters](./query-params.md)**

#### Relation Inclusion Middleware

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

See: Link**How to implement a User feature**

**Example: Manga Controller**

```ts
export class MangaController extends BaseController<
  IManga,
  MangaService,
  FindMangaParams
> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  // Override Parent Methods
  // Add Feature-Specific Methods
}
```

### Three Ways to Use BaseController Methods

When defining routes, you have three options for using controller methods:

**Option 1: Use Parent Method Directly**

```ts
// Simplest approach - use the inherited method as-is
router.get(
  '/',
  setFilter,
  setPaginationAndSorting,
  mangaController.findAll // ← Direct use of parent method
)
```

**Option 2: Override Parent Method**

```ts
// In your controller class
export class MangaController extends BaseController<...> {
  // Override with custom logic
  findAll = catchAsync(async (req, res, next) => {
    // Custom implementation
    console.log('Custom logging for manga findAll')

    // Optionally call parent implementation
    // return super.findAll(req, res, next)

    // Or completely custom logic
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
