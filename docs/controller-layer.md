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
    - [Route Param Validation](#route-param-validation)
    - [Relation Inclusion Middleware](#relation-inclusion-middleware)
- [Creating Feature-Specific Controllers](#creating-feature-specific-controllers)
  - [Ownership Checks](#ownership-checks)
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

| Handler                     | Route (convention)   | Service call                                                                                             | Success response                                   |
| --------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `findAll`                   | `GET /`              | `readAll(...)` when `req.cache` is set (`applyCache`), otherwise `findAll(filters, pagination, sorting)` | `OkResponseWithMetadata` (offset, limit, total)    |
| `findOneById`               | `GET /:id`           | `readOneById(id, { include })` with `applyCache`, otherwise `findOneById(id, { include })`               | `OkResponse`; 404 `AppError` when nothing is found |
| `findOneBySlug`             | `GET /slug/:slug`    | `readOneBySlug(slug, { include })` with `applyCache`, otherwise `findOneBySlug(slug, { include })`       | `OkResponse`; 404 `AppError` when nothing is found |
| `create`                    | `POST /`             | `createOne(req.body)`                                                                                    | `CreatedResponse`                                  |
| `createAsOwner`             | `POST /`             | `createOne({ ...req.body, userId: req.user.id })`; `403` without a user                                  | `CreatedResponse`                                  |
| `update`                    | `PUT` / `PATCH /:id` | `update({ where: { id }, update: req.body })`                                                            | `OkResponse`                                       |
| `delete`                    | `DELETE /:id`        | `deleteById(id)`                                                                                         | `204` without a body                               |
| `includeRelations(include)` | middleware           | stores the `IncludeConfig<TEntity>` in `res.locals.include`                                              | calls `next()`                                     |

All handlers are arrow-function properties wrapped in `catchAsync`, so rejected promises reach the global error handler. `BaseController` exposes only a subset of the service API: there is no handler for `createMany`, `findOneBy`, `findManyBy`, `deleteBy` or `findOneAndUpdate`, so add custom handlers when you need them.

```ts
export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>
> {
  constructor(protected readonly service: TService) {}

  findAll = catchAsync(async (req, res, next) => {
    const filters: WhereCondition<TEntity> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<TEntity> = res.locals.sorting

    const call = req.cache ? 'readAll' : 'findAll'
    const [results, total] = await this.service[call](
      filters,
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  findOneById = catchAsync(async (req, res, next) => {
    const { id } = req.params

    const include: IncludeConfig<TEntity> = res.locals.include ?? {}

    const call = req.cache ? 'readOneById' : 'findOneById'
    const result = await this.service[call](id, { include })

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ ID: ${id}`, 404)
      )

    new OkResponse(res, result).send()
  })

  findOneBySlug = catchAsync(async (req, res, next) => {
    const { slug } = req.params

    const include: IncludeConfig<TEntity> = res.locals.include ?? {}

    const call = req.cache ? 'readOneBySlug' : 'findOneBySlug'
    const result = await this.service[call](slug, { include })

    if (!result)
      return next(
        new AppError(`لم يتم العثور على العنصر المرتبط بـ slug: ${slug}`, 404)
      )

    new OkResponse(res, result).send()
  })

  create = catchAsync(async (req, res, next) => {
    const newItem = req.body

    const item = await this.service.createOne(newItem)

    new CreatedResponse(res, item).send()
  })

  // Always needs authController.authProtect before it
  createAsOwner = catchAsync(async (req, res, next) => {
    const userId = req.user?.id
    if (!userId) throw new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403)

    const newItem: Partial<TEntity> = { ...req.body, userId }
    const item = await this.service.createOne(newItem)

    new CreatedResponse(res, item).send()
  })

  update = catchAsync(async (req, res, next) => {
    const { id } = req.params
    const update = req.body
    const item = await this.service.update({ where: { id }, update })

    new OkResponse(res, item).send()
  })

  delete = catchAsync(async (req, res, next) => {
    const { id } = req.params

    await this.service.deleteById(id)

    res.sendStatus(204)
  })

  // ============== Middleware Utilities ==============

  /**
   * Middleware to specify which relations should be included in the query
   * @param include - Typed relation configuration (e.g., { user: true, category: true })
   */
  includeRelations = (include: IncludeConfig<TEntity>) =>
    catchAsync(async (req, res, next) => {
      res.locals.include = include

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
For detailed documentation, see [Response Handling](./response-handling.md).

### Error Responses

```ts
// Not found error
return next(new AppError(`Item with ID: ${id} not found`, 404))
// Output:
// {
//   "status": "fail",
//   "message": "Item with ID: 123 not found"
// }
```

When a lookup returns nothing, the base handlers call `next(new AppError(message, 404))`. Exceptions thrown inside handlers are caught by `catchAsync` and forwarded to the global error handler. Note that the messages hard-coded in `findOneById` and `findOneBySlug` are written in Arabic.

For detailed documentation, see [Error Handling](./error-handling.md).

### Middleware Integration

#### Filter and Pagination Middleware

`validateFilterDto(Dto, transform?)` validates the query-string filters against a DTO, builds a `WhereCondition<T>` with `buildWhere` (the optional `transform` adds the feature's range filters) and stores it in `res.locals.filterQueries`. `applyPagination` stores `res.locals.pagination` (it validates `page` and `limit`, and answers `400` when they are out of range; see [Query Parameters](./query-params.md#applypagination)), and `applySortingParams(allowed)` stores `res.locals.sorting` with `sortBy` limited to the `allowed` list of fields. `findAll` reads all three.

```ts
// In your routes file
router.get(
  '/',
  validateFilterDto(FindMangaParams), // Validates the query string and builds a WhereCondition
  applyPagination, // Parses ?page=1&limit=10
  applySortingParams(mangaSortingParams), // Parses ?sortBy=createdAt&sortOrder=DESC (sortBy limited to the allowed fields)
  mangaController.findAll
)
```

For detailed documentation, see: **[Query Parameters](./query-params.md)**

#### Route Param Validation

`validRequiredParams(dtoClass?)` validates `req.params` with a DTO **class**. Without an argument it validates a single `:id` (a UUID). A route with another param, or with several, passes its own DTO:

```ts
// src/features/manga/dto/manga-slug.params.ts
export class MangaSlugParams {
  @Expose()
  @IsNotEmpty()
  @MaxLength(255)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string
}

export class MangaChapterSlugParams extends MangaSlugParams {
  @Expose()
  @IsNotEmpty()
  @IsString()
  chapterSlug: string
}

router.get(
  '/slug/:slug',
  validRequiredParams(MangaSlugParams),
  mangaController.findOneBySlug
)
router.get(
  '/slug/:slug/chapters/:chapterSlug',
  validRequiredParams(MangaChapterSlugParams),
  mangaController.getMangaByItsSlug,
  chapterController.getBySlug
)
```

Never pass an array or a plain object: `validateDto` calls `plainToInstance(dtoClass, ...)`, which needs a class, so anything else ends in a `500`. Every param the handler reads must be declared with `@Expose()`, because the validated object **replaces** `req.params` and undeclared params are dropped.

#### Relation Inclusion Middleware

`includeRelations(include)` stores a typed `IncludeConfig<TEntity>` in `res.locals.include`, the same channel used by the filter, pagination and sorting middleware. `findOneById` and `findOneBySlug` read it (defaulting to `{}`) and pass it to the service as `{ include }`, which loads those relations together with the entity. Because the parameter is typed with the controller's own `TEntity`, a wrong relation name is rejected at compile time without any explicit generic.

```ts
// Include related entities in the response
router.get(
  '/:id',
  mangaController.includeRelations({
    author: true,
    categories: true,
    chapters: true
  }),
  mangaController.findOneById
)
```

#### Cache Middleware

`applyCache` is a middleware (`src/middlewares/applyCache.ts`). It sets `req.cache = true`. When the flag is set, `findAll`, `findOneById` and `findOneBySlug` call the cached `readAll`, `readOneById` and `readOneBySlug` methods of the service; otherwise they call the plain `find*` methods that always read the database. A route therefore opts in to caching explicitly, and the service must opt in too (see [Caching](./cache.md)):

```ts
router.get(
  '/:id',
  validRequiredParams(),
  mangaController.includeRelations({ categories: true, status: true }),
  applyCache,
  mangaController.findOneById
)
```

Add `applyCache` only to **public** GET routes. A response that depends on the user must never be cached.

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

### Ownership Checks

Permissions (`restrictTo('edit_manga')`) say **what** a user may do; ownership says **on which rows**. There is no Admin check in the ownership code: "may act on anybody's rows" is a permission of its own, named `<action>_any_<entity>` (`edit_any_manga`, `delete_any_manga`, ...), and the Admin role holds all of them.

`restrictTo(...names)` accepts a user whose role holds **at least one** of the names, and stores the permissions the role holds among those names in `req.permissions` (an array of permission rows). The ownership middleware reads them, so the route passes **both** the plain and the "any" name:

| Piece                | Where             | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `createAsOwner`      | `BaseController`  | Like `create`, but sets `userId` from `req.user` (never from the body). Needs `authController.authProtect` before it                                                                                                                                                                                                                                                                                                                                                                         |
| `strictToOwner`      | `MangaController` | Allows the request when `req.permissions` holds `edit_any_manga` or `delete_any_manga`; otherwise only if a row `{ id, userId: user.id }` exists. Everything else is a `403`                                                                                                                                                                                                                                                                                                                 |
| `authorizeCreate`    | `MangaController` | Used by `POST /manga`, after the body is validated. Needs `add_manga`; `hot: true` also needs `manage_hot_manga`. Existing categories and a type need no other permission. The route asks `restrictTo('add_manga', 'manage_hot_manga')` so `req.permissions` holds both                                                                                                                                                                                                                      |
| `authorizeUpdate`    | `MangaController` | Used by `PATCH /manga/:id`, after the body is validated. A `hot` field needs `manage_hot_manga`, on any manga. Any other field, a `cover` file, `typeId` or `categoryIds` needs `edit_any_manga`, or `edit_manga` and a row `{ id, userId: user.id }`. A body with only `hot` skips the owner check. A request with no field and no file is a `400`; everything else is a `403`. ADMIN passes `restrictTo` without `req.permissions`, so the helper treats ADMIN as holding every permission |
| `scopeToManageable`  | `MangaController` | Used by `GET /manga/mine`. Adds `userId: user.id` to `res.locals.filterQueries` unless `req.permissions` holds `edit_any_manga` or `delete_any_manga`, so a `userId` sent in the query cannot widen the list                                                                                                                                                                                                                                                                                 |
| `strictToMangaOwner` | `MangaController` | Reads `mangaId` from the body. Allows the request when `req.permissions` holds `add_chapter_to_any_manga`, `edit_any_chapter` or `delete_any_chapter`; otherwise only if the manga's `userId` is the user's. A manga that does not exist is a `404`                                                                                                                                                                                                                                          |

```ts
// MangaController: ownership of the manga itself
strictToOwner = catchAsync(async (req, res, next) => {
  const user = req.user
  const { id } = req.params
  const permissions = new Set(req?.permissions?.map((p) => p.name) ?? [])

  if (!user) return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

  if (permissions.has('edit_any_manga')) return next()
  if (permissions.has('delete_any_manga')) return next()

  const owned = await this.service.findOne({ where: { id, userId: user.id } })

  if (!owned)
    return next(new AppError('غير مسموح لك بالقيام بهذا الإجراء', 403))

  next()
})
```

Rules:

- **Pass both names to `restrictTo`.** `req.permissions` only holds the names the route asked for, so `delete_any_manga` can never unlock a `PATCH`: that route asks for `edit_manga` and `edit_any_manga` only.
- **`restrictTo` must run before the ownership middleware**, and the ownership middleware must not be used on a route without it: without `req.permissions` it falls back to the plain owner check.
- Use `service.findOne` (returns `null`), **not** `findOneBy` (throws a `404`), so a non-owner gets `403`. A user without the "any" permission who targets an id that does not exist gets the same `403`: the check does not reveal whether the row exists.
- The ownership of a **parent** is checked on the parent's controller. Creating a chapter depends on who owns the manga, so the chapter route uses `mangaController.strictToMangaOwner`; checking for an existing chapter of the user would block the first chapter of every manga.
- Order in the route: `authProtect`, `restrictTo(...)`, `validRequiredParams()` / `validateBodyDto(...)`, then the ownership check, then the handler. Validating first means a malformed id is a `400`, not a `404` or `403`.
- Do not make ids ownable through the update DTO: `mangaId` and `userId` are not part of the update DTOs.
- Every permission name must also be in `PERMISSION_ACTIONS` of the e2e seed (see [End-to-End Testing](./e2e-testing.md#the-seeded-data)).

```ts
router
  .route('/:id')
  .patch(
    authController.authProtect,
    permissionController.restrictTo(
      'edit_manga',
      'edit_any_manga',
      'manage_hot_manga'
    ),
    validRequiredParams(),
    validateBodyDto(UpdateMangaDto),
    mangaController.authorizeUpdate,
    mangaController.update
  )
  .delete(
    authController.authProtect,
    permissionController.restrictTo('delete_manga', 'delete_any_manga'),
    validRequiredParams(),
    mangaController.strictToOwner,
    mangaController.delete
  )
```

### Three Ways to Use BaseController Methods

When defining routes, you have three options for using controller methods:

**Option 1: Use Parent Method Directly**

```ts
// Simplest approach - use the inherited method as-is
router.get(
  '/',
  validateFilterDto(FindMangaParams),
  applyPagination,
  applySortingParams(mangaSortingParams),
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

> **Override the handler when the service overrides `findAll`.** `BaseController.findAll` calls `readAll` (not `findAll`) when the route uses `applyCache`, and a service that only overrides `findAll` does not change `readAll`. `MangaService.findAll` adds the categories and the statistics (`rating`, `bookmarksCount`, `favoritesCount`), so `MangaController` overrides `findAll` to always call it, and the manga list route does not use `applyCache`. Without the override, `GET /manga` returned the plain rows.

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

## Manga form: type, categories and cover

`POST /manga` and `PATCH /manga/:id` accept JSON or `multipart/form-data` (`coverImageUploader.uploadCover` runs first and lets JSON pass through). Both take the same fields; on `PATCH` every field is optional.

| Field                                                                               | Rule                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `typeId`                                                                            | An existing comic type (`GET /comictypes` lists them). Empty or `null` clears it                                                                                                                             |
| `categoryIds`                                                                       | Existing categories only (array, JSON-encoded array or one id in multipart). On `PATCH` it replaces the whole set; `[]` clears it. New categories are created first with `POST /categories` (`add_category`) |
| `cover` (file)                                                                      | One image, converted to WebP (max width 700) and saved as `public/img/manga/{slug}/cover.webp`, served at `/img/manga/{slug}/cover.webp`                                                                     |
| `cover` (text `false`)                                                              | `PATCH` only: removes the cover file                                                                                                                                                                         |
| `author`, `artist`, `otherNames`, `releaseDate`, `summary`, `caution`, `bulkStatus` | Same rules as create. An empty string means `null`                                                                                                                                                           |
| `hot`                                                                               | Needs `manage_hot_manga` (create with `true`, update with any value)                                                                                                                                         |

`MangaService.createWithRelations` / `updateWithRelations` follow `docs/transaction.md`: the manga row and the category links commit together, the type and categories are checked inside the transaction, the cover is written to a temporary file before the commit and renamed after it, and the temporary file is removed when the transaction fails. A new slug moves the cover file. Chapter folders live in the same `public/img/manga/{slug}/` folder and are **not** moved on a slug change (a gap that already existed).

Covers uploaded before WebP covers have no file there. `app.ts` redirects `GET /img/manga/:slug/cover.webp` to `${LEGACY_ASSETS_URL}/uploads/manga/{slug}/cover/cover_250x350.jpg` when `express.static` finds no file (`LEGACY_ASSETS_URL` defaults to `https://www.onma.me`).
