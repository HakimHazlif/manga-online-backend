# Query Parameters

## Table of Contents

- [Overview](#overview)
- [Filter](#filter)
  - [How Filters Work](#how-filters-work)
  - [Request Processing Pipeline](#request-processing-pipeline)
  - [Validation Example](#validation-example)
  - [Creating Filter DTOs](#creating-filter-dtos)
    - [Base FindParams Class](#base-findparams-class)
    - [Creating Feature-Specific DTOs](#creating-feature-specific-dtos)
    - [DTO Creation Guidelines](#dto-creation-guidelines)
  - [Using Filters in Business Logic](#using-filters-in-business-logic)
    - [1. Apply Middleware](#1-apply-middleware)
    - [2. Access Validated Filters](#2-access-validated-filters)
    - [3. Service Layer Implementation](#3-service-layer-implementation)
  - [Needing More Than Equality](#needing-more-than-equality)
- [Pagination & Sorting](#pagination--sorting)
  - [Pagination and Sorting DTOs](#pagination-and-sorting-dtos)
  - [Using the Pagination and Sorting Middleware](#using-the-pagination-and-sorting-middleware)
  - [Accessing Pagination and Sorting in Controllers](#accessing-pagination-and-sorting-in-controllers)
  - [Using Pagination and Sorting in Business Logic](#using-pagination-and-sorting-in-business-logic)
    - [The `FindOptionsBuilder`](#the-findoptionsbuilder)

## Overview

This document describes how a list endpoint receives its **filters**, **pagination** and **sorting** from the query string. The three are validated by route middleware before the controller runs, so the service only ever sees values of the right type.

| Part       | Query parameters              | Middleware                    | Stored in                  |
| ---------- | ----------------------------- | ----------------------------- | -------------------------- |
| Filters    | any field declared in the DTO | `validateFilterDto(Dto)`      | `res.locals.filterQueries` |
| Pagination | `page`, `limit`               | `applyPagination`             | `res.locals.pagination`    |
| Sorting    | `sortBy`, `sortOrder`         | `applySortingParams(SortDto)` | `res.locals.sorting`       |

## Filter

### How Filters Work

A filter is an ordinary query parameter, for example `GET /authors?name=Eiichiro Oda`. Each route declares **which** parameters it accepts in a **filter DTO**, and the DTO decides **what kind of value** each one must be (a string, a UUID, an integer, an enum value, a boolean...).

| Rule                             | Detail                                                                                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| One value per parameter          | `?name=Nodejs` means `name` equals `Nodejs`. Every filter is an **equality** condition                                                         |
| Parameters are combined with AND | `?mangaId=...&volume=2` returns the rows that match both                                                                                       |
| Only declared parameters count   | A parameter that the DTO does not declare is dropped, not rejected. This includes `id`: `?id=[in]a,b` is ignored and the full list is returned |
| A wrong value is rejected        | A value that fails its decorator (`?volume=abc` for an integer, `?status=complete` for an enum) answers `400`                                  |
| A repeated parameter is rejected | `?name=a&name=b` arrives as an array, which fails `@IsString()` with `400`                                                                     |
| There are no operators           | The query string has no `[ne]`, `[in]`, `[like]`... syntax. A value such as `[ne]Nodejs` is an ordinary string and is compared literally       |

Operators still exist **inside the application**: `FindOptions` accepts them (for example `Op.in(names)` in a service), see [FindOptions](./find-options-builder.md). They are just no longer exposed through the query string. For a filter that needs more than equality, see [Needing More Than Equality](#needing-more-than-equality).

### Request Processing Pipeline

`validateFilterDto(DtoClass)` is the only middleware that handles filters:

```ts
export const validateFilterDto = <T extends FindParams>(
  dtoClass: ClassConstructor<T>
) =>
  catchAsync(async (req, res, next) => {
    const filters = req.query

    const excludedFields = ['search', 'sortBy', 'sortOrder', 'limit', 'page']
    excludedFields.forEach((field) => delete filters[field])

    res.locals.filterQueries = await validateDto<T>(dtoClass, filters)

    next()
  })
```

It:

1. Removes the **reserved parameters** (`search`, `sortBy`, `sortOrder`, `limit`, `page`), which belong to pagination, sorting and search;
2. Validates the rest against the DTO with `validateDto`, which builds the DTO with `plainToInstance(..., { excludeExtraneousValues: true })`: only properties marked `@Expose()` are read, so undeclared parameters are dropped;
3. Enforces the `class-validator` decorators and applies the `class-transformer` ones (`@Type`, `@Transform`): an invalid value stops the request with a `400` `AppError` (see [Error Handling](./error-handling.md));
4. Stores the validated object in `res.locals.filterQueries`.

The route passes only the DTO it wants, so **each route decides which filters exist and what they accept**.

### Validation Example

Consider this DTO:

```ts
import { Expose } from 'class-transformer'
import { IsEnum, IsOptional, IsUUID } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export enum BookmarkStatus {
  Reading = 'reading',
  Completed = 'completed',
  OnHold = 'on_hold',
  Planned = 'planned'
}

export class FindBookmarkParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId?: string

  @Expose()
  @IsOptional()
  @IsEnum(BookmarkStatus)
  status?: BookmarkStatus
}
```

**Request URL:** `/api/v4/bookmarks?name=Atlas&status=complete`

**Result:**

- `name` is ignored because `FindBookmarkParams` does not declare it
- `status` fails validation because `complete` is not a `BookmarkStatus` value (the valid value is `completed`), so the request is rejected with a validation error

**Request URL:** `/api/v4/bookmarks?mangaId=not-a-uuid` is rejected as well, because `@IsUUID()` refuses the value before it reaches the database.

### Creating Filter DTOs

#### Base FindParams Class

All filter DTOs extend the base `FindParams` class (`src/common/filter.params.ts`), which declares the filters shared by every entity. It does **not** declare `id`: an `id` query parameter is not a filter and is dropped like any other undeclared parameter (to fetch one row by id use the `GET /:id` route). The same file defines the types that services and controllers use:

```ts
export interface BaseFilterParams {
  createdAt?: string
  updatedAt?: string
}

export type FilterParams<T> = BaseFilterParams & {
  [K in keyof T]?: T[K]
}
```

`FilterParams<T>` combines `BaseFilterParams` with the optional properties of the entity `T`. The validation of the inherited filters is defined in `FindParams` itself; a feature DTO only adds its own.

#### Creating Feature-Specific DTOs

1. Create a DTO class that extends `FindParams`

2. Place it in the feature's dto directory

3. Declare only the filters the route should accept, each with the decorator that matches the kind of data it filters

**Example: Chapter Filter DTO**

```ts
import { Expose, Type } from 'class-transformer'
import { IsInt, IsOptional, IsString, IsUUID } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export class FindChapterParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  slug?: string

  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @IsString()
  number?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  volume?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  views?: number

  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  userId?: string
}
```

#### DTO Creation Guidelines

1. **All properties are optional**: use the `@IsOptional()` decorator.

2. **Expose properties**: always use `@Expose()`, otherwise the property is ignored.

3. **Reserved names**: do not declare `search`, `sortBy`, `sortOrder`, `limit` or `page`; the middleware removes them before validation.

4. **Validate the kind of data the filter is meant to retrieve.** The query string only carries text, so convert where needed:

| Kind of data | Decorators                                                                                                  | Notes                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Text         | `@IsString()`                                                                                               | Exact match                                                                                       |
| Foreign key  | `@IsUUID()`                                                                                                 | For ids of other entities (`mangaId`): a malformed id is a `400` instead of reaching the database |
| Integer      | `@Type(() => Number)` and `@IsInt()`                                                                        | `?volume=abc` becomes `NaN` and fails `@IsInt()`                                                  |
| Enum         | `@IsEnum(TheEnum)`                                                                                          | Use the **database** values of the enum (`on_hold`), as the example above                         |
| Boolean      | `@Transform(({ value }) => value === 'true' ? true : value === 'false' ? false : value)` and `@IsBoolean()` | Do **not** use `@Type(() => Boolean)`: `Boolean('false')` is `true`                               |

5. **Declare the property with the type the service needs** (`volume?: number`, not `string`): the DTO instance is what reaches the service.

6. **Do not rely on the DTO for security of the query shape.** Anything that is not declared is dropped, so a filter that must never be used (a password, a token) is protected by simply not being declared.

### Using Filters in Business Logic

#### 1. Apply Middleware

Register `validateFilterDto(YourFindParams)` on the list route. `BaseController.findAll` also needs the pagination and sorting middleware (see [Pagination & Sorting](#pagination--sorting)).

```ts
router.get(
  '/',
  validateFilterDto(FindChapterParams),
  applyPagination,
  applySortingParams(SortChapterParams),
  chapterController.findAll
)
```

#### 2. Access Validated Filters

```ts
export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>
> {
  constructor(protected readonly service: TService) {}

  findAll = catchAsync(async (req, res, next) => {
    //  Store the filters in a variable
    const filters: FilterParams<TEntity> = res.locals.filterQueries

    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<TEntity> = res.locals.sorting

    // Pass the variables into the service: readAll (cached) when the
    // applyCache middleware ran, otherwise findAll
    const call = req.cache ? 'readAll' : 'findAll'
    const [results, total] = await this.service[call](
      filters,
      pagination,
      sorting
    )

    // Respone
    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })
}
```

**Important Notes:**

- Since you're using the `validateFilterDto` middleware, you can access its results in any request handler through `res.locals.filterQueries`.

- `FilterParams<T>` combines `BaseFilterParams` with the optional properties of `T`. `FindParams` implements `BaseFilterParams`, so DTOs that extend `FindParams` inherit its shared filter properties.

A feature controller can add route-specific filters to the validated ones before calling the service. Here the chapters of a given manga are listed:

```ts
export class ChapterController extends BaseController<
  IChapter,
  ChapterService
> {
  constructor(chapterService: ChapterService) {
    super(chapterService)
  }

  getMangaChapters = catchAsync(async (req, res, next) => {
    const filters: FilterParams<IChapter> = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IChapter> = res.locals.sorting

    filters.mangaId = res.locals.mangaId

    const [results, total] = await this.service.findAll(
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
}
```

#### 3. Service Layer Implementation

```ts
export abstract class BaseService<
  TEntity extends LiteralObject
> implements AllService<TEntity> {
  constructor(
    protected readonly repository: IBaseRepository<TEntity>,
    protected readonly defaultModelSelection: SelectConfig<TEntity>,
    public readonly table: string
  ) {}

  async findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    const orderBy: OrderConfig<TEntity> = {}
    if (sorting) orderBy[sorting.sortBy as keyof TEntity] = sorting.sortOrder

    const query = FindOptionsBuilder.create<TEntity>()
      .where(filters ?? {})
      .orderBy(orderBy)
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return this.repository.findAndCount(query.build())
  }
}
```

**Important Rules:**

- Filters are used only for finding a group of rows (find many rows). Therefore, use them only in methods that support finding multiple rows.

`BaseService.findAll` turns these inputs into a `FindOptions` object:

1. The validated filters become the `where`: every provided field is an equality condition, combined with `AND`.

2. `sorting` becomes `orderBy` (`{ [sortBy]: sortOrder }`, or an empty object when no sorting is given). `sortBy` was already whitelisted by `applySortingParams`, so the `keyof TEntity` assertion is safe.

3. `pagination` becomes `skip` / `take` (defaults: offset `0`, limit `20`).

4. `repository.findAndCount(query.build())` returns `[rows, total]`.

### Needing More Than Equality

When a route needs a list, a range or a partial match, do not bring operators back into the query string. Declare a filter that says what it means and translate it in the feature's service:

| Need               | Query                          | How                                                                                                                 |
| ------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Partial text match | `?search=naruto`               | `search` is a reserved parameter: the feature's `findAll` receives it as an extra argument and builds the condition |
| Several values     | a dedicated route or DTO field | Validate it (`@IsUUID('all', { each: true })`) and build the `Op.in(...)` condition in the service                  |
| A range            | `?minViews=100`                | Declare `minViews` in the DTO and build the `Op.gte(...)` condition in the service                                  |

The service then adds the condition to the `where` with `FindOptionsBuilder` (`.andWhere(...)`, see [FindOptions](./find-options-builder.md)).

## Pagination & Sorting

Pagination and sorting are essential features for any API that returns collections of data. They help:

- **Improve performance** by limiting the amount of data transferred
- **Enhance user experience** by allowing clients to navigate through large datasets
- **Reduce server load** by preventing expensive full-table scans
- **Provide consistent ordering** of results across requests

### Pagination and Sorting DTOs

Three classes define the structure for pagination and sorting parameters: `ClientPaginationParams` validates what the client sends, `PaginationParams` is the plain object the rest of the application uses, and `SortingParams` describes the sorting:

```ts
import { Expose, Type } from 'class-transformer'
import { IsInt, IsOptional, Max, Min } from 'class-validator'

// Internal shape, stored in res.locals.pagination and used by services
export class PaginationParams {
  limit: number = 20
  offset: number = 0
}

// What the client may send in the query string (?page=2&limit=10)
export class ClientPaginationParams {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1
}
```

```ts
import { IsEnum, IsOptional } from 'class-validator'
import { BaseFilterParams } from './filter.params'

// Base class of every sort DTO: the fields any entity can be sorted by
export class SortByParams implements BaseFilterParams {
  createdAt?: string
  updatedAt?: string
}

export class SortingParams<T = unknown> {
  @IsOptional()
  sortBy: Extract<keyof T, string> | 'createdAt' = 'createdAt'

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC'
}
```

`SortingParams<T>` has **no constraint on `T`**, so `SortingParams<TEntity>` compiles in `BaseController` and `BaseService` for any entity type. (A `T extends SortByParams` constraint would reject entities, because entity dates are `Date` while `SortByParams` uses strings.) The default `'createdAt'` stays assignable thanks to the `| 'createdAt'` union, and `Extract<keyof T, string>` keeps `sortBy` a string. The values that are actually allowed at runtime are decided by the sort DTO passed to `applySortingParams` (see below), not by the type parameter.

| Class                    | Property    | Default       | Rules                                       |
| ------------------------ | ----------- | ------------- | ------------------------------------------- |
| `ClientPaginationParams` | `limit`     | `20`          | integer, from 1 to 100                      |
| `ClientPaginationParams` | `page`      | `1`           | integer, minimum 1                          |
| `PaginationParams`       | `limit`     | `20`          | the validated `limit` (internal)            |
| `PaginationParams`       | `offset`    | `0`           | computed from `page` and `limit` (internal) |
| `SortingParams<T>`       | `sortBy`    | `'createdAt'` | must be a property of the route's sort DTO  |
| `SortingParams<T>`       | `sortOrder` | `'DESC'`      | `'ASC'` or `'DESC'`                         |

The client never sends `offset`: it sends `page`, and the middleware computes the offset.

The parsed objects are stored in `res.locals.pagination` and `res.locals.sorting`.

### Using the Pagination and Sorting Middleware

Pagination and sorting are handled by two middleware, applied after `validateFilterDto`:

```ts
router.get(
  '/',
  validateFilterDto(FindMangaParams),
  applyPagination,
  applySortingParams(SortMangaParams),
  mangaController.findAll
)
```

`applyPagination` is a ready-made middleware (use it **without** calling it), while `applySortingParams` is a factory that receives the sort DTO class of the feature.

#### `applyPagination`

The client sends `page` (not `offset`). The middleware validates `page` and `limit` with `ClientPaginationParams` (through `validateDto`) and converts `page` into `pagination.offset`:

| Query param | Default | Rules                  | Result                                                                    |
| ----------- | ------- | ---------------------- | ------------------------------------------------------------------------- |
| `page`      | `1`     | integer, minimum 1     | converted to `pagination.offset` with `getOffsetByPageParam(page, limit)` |
| `limit`     | `20`    | integer, from 1 to 100 | `pagination.limit`                                                        |

A value outside these rules is **rejected, not corrected**: the request fails with a `400` `AppError` whose message joins the violated constraints. For example `?limit=101`, `?limit=0`, `?limit=1.5`, `?page=0` and `?page=-1` all return `400`. A missing parameter simply gets its default.

```ts
export const applyPagination = catchAsync(async (req, res, next) => {
  const { page, limit } = await validateDto<{
    page?: number
    limit?: number
  }>(ClientPaginationParams, { page: req.query.page, limit: req.query?.limit })

  const offset = getOffsetByPageParam(page ?? 1, limit ?? 20)
  const pagination: PaginationParams = {
    offset,
    limit: limit ?? 20
  }

  res.locals.pagination = pagination
  next()
})
```

`validateDto` builds the DTO with `plainToInstance(..., { excludeExtraneousValues: true })`, so every property of `ClientPaginationParams` needs `@Expose()`; a property without it is ignored and silently falls back to its default. Pagination is therefore validated by the same helper as the other DTOs (see [Error Handling](./error-handling.md) for how the `400` is produced).

#### `applySortingParams`: whitelisting `sortBy`

`sortBy` ends up in the database query, so it must never be passed through unchecked. `applySortingParams` accepts only the properties declared in a **sort DTO**; any other value falls back to `createdAt`. This prevents injection through the `sortBy` parameter.

| Query param | Default     | Result                                                                      |
| ----------- | ----------- | --------------------------------------------------------------------------- |
| `sortBy`    | `createdAt` | `sorting.sortBy`, only if it is a property of the sort DTO                  |
| `sortOrder` | `DESC`      | `sorting.sortOrder` (`ASC` or `DESC`; any other value falls back to `DESC`) |

```ts
export const applySortingParams = <T extends SortByParams>(
  DtoClass: new () => T
) =>
  catchAsync(async (req, res, next) => {
    const allowed = Object.keys(new DtoClass()) as Extract<keyof T, string>[]
    const requested = extractSortBy(req)

    // Only a key declared in the sort DTO is accepted; otherwise default to 'createdAt'
    const sortBy = allowed.find((key) => key === requested) ?? 'createdAt'

    const sortOrder = req.query.sortOrder
    const sorting: SortingParams<T> = {
      sortBy,
      sortOrder:
        sortOrder === 'ASC' || sortOrder === 'DESC' ? sortOrder : 'DESC'
    }

    res.locals.sorting = sorting
    next()
  })

export const extractSortBy = (req: HttpRequest): string => {
  const querySortBy = req.query.sortBy

  if (typeof querySortBy === 'string') {
    return querySortBy
  } else if (Array.isArray(querySortBy)) {
    return querySortBy[0]?.toString()
  } else if (querySortBy && typeof querySortBy === 'object') {
    const value = querySortBy.sortBy
    const sort = Array.isArray(value) ? value[0]?.toString() : value?.toString()

    return !sort ? 'createdAt' : sort
  } else {
    return 'createdAt'
  }
}
```

`extractSortBy` normalizes the different shapes Express can produce for `req.query.sortBy` (string, array, nested object) into a single string.

The requested value is matched against the DTO's keys with `find`, so `sortBy` is typed as a valid key (`Extract<keyof T, string> | 'createdAt'`) without casting user input.

#### Creating a sort DTO

Create a class that extends `SortByParams` (which already provides `createdAt` and `updatedAt`) and declare **only** the fields clients may sort by:

```ts
export class SortChapterParams extends SortByParams {
  slug?: string
  name?: string
  number?: string
  volume?: string
  views?: number
}
```

The whitelist is built from the keys of `new SortChapterParams()`, so the DTO properties must exist at runtime. This is the case when `useDefineForClassFields` is enabled (the default for an ES2022 or newer target); otherwise give the properties initial values.

### Accessing Pagination and Sorting in Controllers

The two middleware store the parsed pagination and sorting objects in `res.locals`, making them available in your controller methods:

```ts
export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  findAll = catchAsync(async (req, res, next) => {
    const filters: FilterParams<IManga> = res.locals.filterQueries

    // Access pagination and sorting from res.locals
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IManga> = res.locals.sorting

    // Pass pagination and sorting to business logic
    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sorting,
      search
    )

    // Response
    new OkResponseWithMetadata(
      res,
      results,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })
}
```

The base `findAll` takes three parameters. The `search` argument in the snippet above is an extra parameter that a feature service can add by overloading `findAll`:

```ts
async findAll(
  filters?: FilterParams<IChapter>,
  pagination?: PaginationParams,
  sorting?: SortingParams<IChapter>,
  search?: string
): Promise<[IChapter[], number]>
```

### Using Pagination and Sorting in Business Logic

The service layer receives the pagination and sorting parameters and applies them to the database query:

```ts
export abstract class BaseService<
  TEntity extends LiteralObject
> implements AllService<TEntity> {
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

  async findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    const orderBy: OrderConfig<TEntity> = {}
    if (sorting) orderBy[sorting.sortBy as keyof TEntity] = sorting.sortOrder

    const query = FindOptionsBuilder.create<TEntity>()
      .where(filters ?? {})
      .orderBy(orderBy)
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return this.repository.findAndCount(query.build())
  }
}
```

#### The `FindOptionsBuilder`

The `FindOptionsBuilder` provides a fluent API for constructing database queries. For detailed documentation on its usage and capabilities, see [Using `FindOptionsBuilder`](./find-options-builder.md#using-findoptionsbuilder).
