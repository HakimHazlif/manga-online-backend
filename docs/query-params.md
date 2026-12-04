# Query Parameters

## Table of Contents

- [Overview](#overview)
- [Filter](#filter)
  - [How Filtering Works](#how-filtering-works)
  - [Request Processing Pipeline](#request-processing-pipeline)
  - [Validation Example](#validation-example)
  - [Creating Filter DTOs](#creating-filter-dtos)
    - [Base FindParams Class](#base-findparams-class)
    - [Creating Feature-Specific DTOs](#creating-feature-specific-dtos)
    - [DTO Creation Guidelines](#dto-creation-guidelines)
  - [Range Filters: `buildWhere` and `addRange`](#range-filters-buildwhere-and-addrange)
  - [Using Filters in Business Logic](#using-filters-in-business-logic)
    - [1. Apply Middleware](#1-apply-middleware)
    - [2. Access Validated Filters](#2-access-validated-filters)
    - [3. Service Layer Implementation](#3-service-layer-implementation)
  - [Search Endpoints](#search-endpoints)
- [Pagination & Sorting](#pagination--sorting)
  - [Pagination and Sorting DTOs](#pagination-and-sorting-dtos)
  - [Using the Pagination and Sorting Middleware](#using-the-pagination-and-sorting-middleware)
  - [Accessing Pagination and Sorting in Controllers](#accessing-pagination-and-sorting-in-controllers)
  - [Using Pagination and Sorting in Business Logic](#using-pagination-and-sorting-in-business-logic)
    - [The `FindOptionsBuilder`](#the-findoptionsbuilder)

## Overview

This document describes how list endpoints are filtered, paginated and sorted. Filters are plain query parameters validated by a DTO (type safety), and turned into a `WhereCondition<T>` that the service passes to the repository.

## Filter

### How Filtering Works

A filter is a plain `name=value` pair that must **equal** the column. Anything beyond equality has a dedicated parameter declared in the feature's DTO.

| Need                      | How                                                                                  | Example                                |
| ------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------- |
| Exact match               | A DTO property with the column's name                                                | `/chapters?mangaId=<uuid>&number=10.5` |
| Date range on `createdAt` | `createdAfter` / `createdBefore` (inherited from `FindParams`)                       | `/chapters?createdAfter=2024-01-01`    |
| Date range on `updatedAt` | `updatedAfter` / `updatedBefore` (inherited from `FindParams`)                       | `/chapters?updatedBefore=2025-01-01`   |
| Range on another column   | A `<column>Min` / `<column>Max` pair, wired in the feature's `transform` (see below) | `/chapters?viewsMin=100&viewsMax=500`  |
| Text search               | A dedicated endpoint (see [Search Endpoints](#search-endpoints))                     | `/chapters/search?q=dragon`            |

`FindParams` has no `id` filter: fetch one entity with `GET /:id`.

### Request Processing Pipeline

All query parameters pass through the `validateFilterDto(Dto, transform?)` middleware. It:

1. Removes the reserved keywords (`search`, `sortBy`, `sortOrder`, `limit`, `page`)

2. Validates the remaining parameters against the DTO with `validateDto` (`class-validator` rules, `@Type` conversions). An invalid value (an unknown enum value, `?number=abc`, an invalid date) is rejected with a `400`

3. Ignores parameters that are not declared in the DTO (they are dropped, not rejected)

4. Calls `buildWhere(params, transform)` to turn the validated object into a `WhereCondition<T>`

5. Stores the result in `res.locals.filterQueries`

```ts
export const validateFilterDto = <
  T extends FindParams,
  E extends { createdAt: Date; updatedAt: Date }
>(
  dtoClass: ClassConstructor<T>,
  transform?: (params: T, where: WhereCondition<E>) => WhereCondition<E>
) =>
  catchAsync(async (req, res, next) => {
    const filters = req.query

    const excludedFields = ['search', 'sortBy', 'sortOrder', 'limit', 'page']
    excludedFields.forEach((field) => delete filters[field])

    const fq = await validateDto<T>(dtoClass, filters)

    res.locals.filterQueries = buildWhere(fq, transform)

    next()
  })
```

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
  @IsUUID()
  chapterId?: string

  @Expose()
  @IsOptional()
  @IsEnum(BookmarkStatus)
  status?: BookmarkStatus
}
```

**Request URL:** `/api/v4/bookmarks?name=Atlas&status=complete`

**Result:**

- `name` is ignored because `FindBookmarkParams` does not declare it
- `status` fails validation because `complete` is not a `BookmarkStatus` value (the valid value is `completed`), so the request is rejected with a `400`

### Creating Filter DTOs

#### Base FindParams Class

All filter DTOs must extend the base `FindParams` class, which provides the date filters:

```ts
export interface BaseFilterParams {
  createdAt?: Date
  updatedAt?: Date
  createdBefore?: Date
  updatedBefore?: Date
  createdAfter?: Date
  updatedAfter?: Date
}

export type FilterParams<T> = BaseFilterParams & {
  [K in keyof T]?: T[K]
}

export class FindParams implements BaseFilterParams {
  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAt?: Date

  // updatedAt, createdBefore, updatedBefore, createdAfter, updatedAfter: same decorators
}
```

`@IsDate()` is required next to `@Type(() => Date)`: without it, `?createdAfter=abc` becomes an `Invalid Date` that reaches the database as a `500`.

#### Creating Feature-Specific DTOs

1. Create a DTO class that extends FindParams

2. Place it in the feature's dto directory

3. Apply appropriate validation decorators

**Example: Chapter Filter DTO**

```ts
export class FindChapterParams extends FindParams {
  @Expose()
  @IsOptional()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string

  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  number?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  viewsMin?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  viewsMax?: number

  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId?: string
}
```

#### DTO Creation Guidelines

1. **All properties are optional**: use the `@IsOptional()` decorator.

2. **Expose properties**: always use `@Expose()` so the property is included in validation.

3. **Reserved names**: do not declare `search`, `sortBy`, `sortOrder`, `limit` or `page`.

4. **Numbers**: a query string value is a string, so convert it first with `@Type(() => Number)` and then validate it with `@IsNumber()` or `@IsInt()`. `?number=abc` becomes `NaN` and is rejected with a `400`.

5. **Dates**: `@Type(() => Date)` plus `@IsDate()`.

6. **Enums**: `@IsEnum()`.

7. **Ids**: validate them with `@IsUUID()`, exactly as in body and route-param DTOs.

8. **Range parameters** (`viewsMin`, `viewsMax`, ...) are not columns: declare them in the DTO and consume them in the feature's `transform` (see below), which removes them from the `where`.

### Range Filters: `buildWhere` and `addRange`

`buildWhere(params, transform?)` (`src/utils/buildWhere.ts`) builds the `WhereCondition<T>`:

1. It starts from a copy of the validated params (so every equality filter is already in place).
2. It applies the `createdAt` and `updatedAt` ranges with `addRange`.
3. It runs the optional `transform(params, where)` of the feature, which may add more ranges or any other condition, and returns the final `where`.

`addRange(params, where, { main, greatThan, lessThan, inclusive? })` turns a pair of bound parameters into a range on one field:

| Option      | Meaning                                                    |
| ----------- | ---------------------------------------------------------- |
| `main`      | The entity field that is filtered (`'views'`)              |
| `greatThan` | The query parameter holding the lower bound (`'viewsMin'`) |
| `lessThan`  | The query parameter holding the upper bound (`'viewsMax'`) |
| `inclusive` | `true`: `>=` and `<=`. `false` (default): `>` and `<`      |

What it guarantees:

- **A real range.** Both bounds are combined with `AND` (through the top-level `AND` key, so an existing `AND` and an exact filter on the same field are kept).
- **The helper params never reach the repository.** `viewsMin`, `createdAfter`, ... are removed from the `where`.
- **`0` is a valid bound.** A bound counts as given when it is not `undefined` or `null`.
- **An inverted range is a `400`.** A lower bound greater than the upper bound throws an `AppError`.

**Example: the chapter transform**

```ts
export function transformChapterFilter(
  params: FindChapterParams,
  where: WhereCondition<IChapter>
): WhereCondition<IChapter> {
  addRange(params, where, {
    main: 'views',
    greatThan: 'viewsMin',
    lessThan: 'viewsMax',
    inclusive: true
  })

  return where
}
```

```ts
router.get(
  '/',
  validateFilterDto(FindChapterParams, transformChapterFilter),
  applyPagination,
  applySortingParams(chapterSortingParams),
  chapterController.findAll
)
```

`GET /chapters?viewsMin=100&viewsMax=500&createdAfter=2024-01-01` becomes:

```ts
{
  AND: [
    { createdAt: Op.greatThan(new Date('2024-01-01')) },
    { views: Op.greatThanOrEqual(100) },
    { views: Op.lessThanOrEqual(500) }
  ]
}
```

### Using Filters in Business Logic

#### 1. Apply Middleware

Register `validateFilterDto(YourFindParams, transform?)` on the list route. `BaseController.findAll` also needs the pagination and sorting middleware (see [Pagination & Sorting](#pagination--sorting)).

```ts
router.get(
  '/',
  validateFilterDto(FindChapterParams, transformChapterFilter),
  applyPagination,
  applySortingParams(chapterSortingParams),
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
    // Already a WhereCondition: built by validateFilterDto
    const filters: WhereCondition<TEntity> = res.locals.filterQueries

    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<TEntity> = res.locals.sorting

    // readAll (cached) when the applyCache middleware ran, otherwise findAll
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
}
```

**Important Notes:**

- Since you're using the validateFilterDto middleware, you can access its results in any request handler through `res.locals.filterQueries`.

- `FilterParams<T>` (the validated DTO shape) is turned into a `WhereCondition<T>` by `buildWhere`; services receive the `WhereCondition<T>`.

A feature controller can add route-specific conditions before calling the service. **Put the route's own value last**, so a client parameter can never override it:

```ts
const where = { ...res.locals.filterQueries, mangaId: res.locals.mangaId }
const [results, total] = await this.service.findAll(where, pagination, sorting)
```

#### 3. Service Layer Implementation

```ts
export abstract class BaseService<
  TEntity extends ObjectLiteral
> implements AllService<TEntity> {
  async findAll(
    filters?: WhereCondition<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    const options = this.buildFindAllOptions(filters, pagination, sorting)

    return this.repository.findAndCount(options)
  }
}
```

**Important Rules:**

- Keep in mind that filters are used only for finding a group of rows (find many rows). Therefore, it's wise to use them only in methods that support finding multiple rows.

`BaseService.findAll` turns these inputs into a `FindOptions` object:

1. `filters` is used as the `where` as is (it is already a `WhereCondition`).

2. `sorting` becomes `orderBy` (`{ [sortBy]: sortOrder }`, or an empty object when no sorting is given). `sortBy` was already whitelisted by `applySortingParams`, so the `keyof TEntity` assertion is safe.

3. `pagination` becomes `skip` / `take` (defaults: offset `0`, limit `20`).

4. The default model selection is used as the `select`.

5. `repository.findAndCount(options)` returns `[rows, total]`.

### Search Endpoints

Text search is **not** a filter. It has its own route, validation middleware and protection, because `ILIKE '%text%'` is an expensive query that cannot use a regular index. The chapter search is the reference implementation:

```ts
router.get(
  '/search',
  searchRateLimit, // 30 requests per minute per IP (SEARCH_RATE_LIMIT)
  validateSearchQuery, // 400 when the search text is invalid
  applyPagination,
  applySortingParams(chapterSortingParams),
  chapterController.findBySearch
)
```

| Protection             | Where                                                                                                                                                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Input validation       | The `validateSearchQuery` middleware validates `q` with the `SearchQuery` DTO (`src/common/searchQuery.ts`, which limits the length) and stores the validated, trimmed text in `res.locals.search`: a missing or invalid text is a `400`. It is shared by every search endpoint |
| Wildcards are literal  | The service wraps the input in `escapeLike(...)`, so `%`, `_` and `\` match themselves and `q=%` does not match everything                                                                                                                                                      |
| Rate limit             | `searchRateLimit` (`express-rate-limit`); set `app.set('trust proxy', ...)` behind a reverse proxy                                                                                                                                                                              |
| Index                  | A `pg_trgm` GIN index on `chapter.name` (see `prisma/migration-notes.md`)                                                                                                                                                                                                       |
| Pagination and sorting | The same middleware as the list route: `limit` is capped at 100 and `sortBy` is whitelisted                                                                                                                                                                                     |

```ts
// The handler reads the validated text, never req.query.q
findBySearch = catchAsync(async (req, res, next) => {
  const search: string = res.locals.search
  const pagination: PaginationParams = res.locals.pagination
  const sorting: SortingParams<IChapter> = res.locals.sorting

  const [results, total] = await this.service.search(
    { name: search },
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
```

```ts
async search({ name }: { name: string }, pagination?: PaginationParams, sorting?: SortingParams<IChapter>) {
  const where: WhereCondition<IChapter> = {
    name: Op.ilike(`%${escapeLike(name)}%`)
  }

  return this.chapterRepository.findAndCount({
    where,
    select: this.selectChapter,
    take: pagination?.limit || 20,
    skip: pagination?.offset || 0,
    ...(sorting && { orderBy: { [sorting.sortBy]: sorting.sortOrder } })
  })
}
```

Search results are not cached (the number of distinct queries is unbounded).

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

export class SortingParams<T = unknown> {
  @IsOptional()
  sortBy: Extract<keyof T, string> | 'createdAt' = 'createdAt'

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC'
}
```

`SortingParams<T>` has **no constraint on `T`**, so `SortingParams<TEntity>` compiles in `BaseController` and `BaseService` for any entity type. The default `'createdAt'` stays assignable thanks to the `| 'createdAt'` union, and `Extract<keyof T, string>` keeps `sortBy` a string. The values that are actually allowed at runtime are the ones in the list passed to `applySortingParams` (see below), not the type parameter.

| Class                    | Property    | Default       | Rules                                       |
| ------------------------ | ----------- | ------------- | ------------------------------------------- |
| `ClientPaginationParams` | `limit`     | `20`          | integer, from 1 to 100                      |
| `ClientPaginationParams` | `page`      | `1`           | integer, minimum 1                          |
| `PaginationParams`       | `limit`     | `20`          | the validated `limit` (internal)            |
| `PaginationParams`       | `offset`    | `0`           | computed from `page` and `limit` (internal) |
| `SortingParams<T>`       | `sortBy`    | `'createdAt'` | must be in the route's allowed list         |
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
  applySortingParams(mangaSortingParams),
  mangaController.findAll
)
```

`applyPagination` is a ready-made middleware (use it **without** calling it), while `applySortingParams` is a factory that receives the list of fields the feature allows as `sortBy`.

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

`sortBy` ends up in the database query, so it must never be passed through unchecked. `applySortingParams` is a factory that receives the **list of fields** the route allows; any other value falls back to `createdAt`. This prevents injection through the `sortBy` parameter.

| Query param | Default     | Result                                                                      |
| ----------- | ----------- | --------------------------------------------------------------------------- |
| `sortBy`    | `createdAt` | `sorting.sortBy`, only if it is in the allowed list                         |
| `sortOrder` | `DESC`      | `sorting.sortOrder` (`ASC` or `DESC`; any other value falls back to `DESC`) |

```ts
export const applySortingParams = <T extends LiteralObject>(
  allowed: Extract<keyof T, string>[]
) =>
  catchAsync(async (req, res, next) => {
    let requested: string = extractSortBy(req)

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

The requested value is matched against the list with `find`, so `sortBy` is typed as a valid key (`Extract<keyof T, string> | 'createdAt'`) without casting user input.

#### Declaring the allowed fields

Each feature exports one array, typed with its entity interface, that lists **only** the fields clients may sort by:

```ts
export const chapterSortingParams: Extract<keyof IChapter, string>[] = [
  'slug',
  'name',
  'number',
  'volume',
  'views'
  ...commonSortingParams
]
```

> `commonSortingParams` is a list contains **common fields**. they are basically `createdAt` and `updatedAt`

The route passes it to the middleware:

```ts
router.get(
  '/',
  validateFilterDto(FindChapterParams, transformChapterFilter),
  applyPagination,
  applySortingParams(allowedChapterSortBy),
  chapterController.findAll
)
```

- The type annotation makes the compiler reject a name that is not a property of the entity.
- `createdAt` is always sortable: it is the default used when `sortBy` is missing or not in the list.
- Any other field, `updatedAt` included, must be listed to be sortable.
- The same array can be shared by every route of the feature that sorts the same entity (list, search, ...).

### Accessing Pagination and Sorting in Controllers

The two middleware store the parsed pagination and sorting objects in `res.locals`, making them available in your controller methods. `MangaController` overrides `findAll` this way, because its service adds the categories and the statistics to the list:

```ts
export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  findAll = catchAsync(async (req, res, next) => {
    const filters: WhereCondition<IManga> = res.locals.filterQueries

    // Access pagination and sorting from res.locals
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IManga> = res.locals.sorting

    // Pass pagination and sorting to business logic
    const [results, total] = await this.service.findAll(
      filters,
      pagination,
      sorting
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

> **Overriding `findAll` in a service?** `BaseController.findAll` calls `readAll` instead of `findAll` when the route uses `applyCache`, and `readAll` does not know about your override: the route would silently return the plain rows. Either override `readAll` in the service too, or override `findAll` in the controller (as above) and leave `applyCache` off that route. See [Controller Layer](./controller-layer.md#three-ways-to-use-basecontroller-methods).

A feature service can add extra parameters by overloading `findAll`:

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
  TEntity extends ObjectLiteral
> implements AllService<TEntity> {
  private buildFindAllOptions(
    filters?: WhereCondition<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): FindOptions<TEntity> {
    const orderBy: OrderConfig<TEntity> = {}
    if (sorting) orderBy[sorting.sortBy as keyof TEntity] = sorting.sortOrder

    return FindOptionsBuilder.create<TEntity>()
      .where(filters ?? {})
      .select(this.defaultModelSelection)
      .orderBy(orderBy)
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)
      .build()
  }

  async findAll(
    filters?: WhereCondition<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    return this.repository.findAndCount(
      this.buildFindAllOptions(filters, pagination, sorting)
    )
  }
}
```

#### The `FindOptionsBuilder`

The `FindOptionsBuilder` provides a fluent API for constructing database queries. For detailed documentation on its usage and capabilities, see [Using `FindOptionsBuilder`](./find-options-builder.md#using-findoptionsbuilder).
