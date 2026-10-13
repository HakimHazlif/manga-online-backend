# Query Parameters

## Table of Contents

- [Overview](#overview)
- [Filter](#filter)
  - [Supported Operators](#supported-operators)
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
      - [The `QueriesFilter` Class](#the-queriesfilter-class)
      - [Using QueriesFilter Methods](#using-queriesfilter-methods)
        - [Converting to WhereCondition signature](#converting-to-wherecondition-signature)
        - [Generating Raw SQL](#generating-raw-sql)
- [Pagination & Sorting](#pagination--sorting)
  - [Pagination and Sorting DTOs](#pagination-and-sorting-dtos)
  - [Using the Pagination and Sorting Middleware](#using-the-pagination-and-sorting-middleware)
  - [Accessing Pagination and Sorting in Controllers](#accessing-pagination-and-sorting-in-controllers)
  - [Using Pagination and Sorting in Business Logic](#using-pagination-and-sorting-in-business-logic)
    - [The `FindOptionsBuilder`](#the-findoptionsbuilder)

## Overview

This document describes the query parameter filtering system implemented across API endpoints. The system provides a flexible way to filter data using various operators while maintaining type safety through DTO validation.

## Filter

The API supports ten operators for query filtering. Operators are specified using bracket notation `[operator]` before the value.

### Supported Operators

| Operator | Description                         | Example                                                                |
| -------- | ----------------------------------- | ---------------------------------------------------------------------- |
| eq       | Equal (default)                     | `BASE_URL/feature?title=[eq]Nodejs` Or `BASE_URL/feature?title=Nodejs` |
| ne       | Not Equal                           | `BASE_URL/feature?title=[ne]Nodejs`                                    |
| gt       | Great Than                          | `BASE_URL/feature?year=[gt]2023`                                       |
| gte      | Great Than or Equal                 | `BASE_URL/feature?year=[gte]2023`                                      |
| lt       | Less Than                           | `BASE_URL/feature?year=[lt]2023`                                       |
| lte      | Less Than or Equal                  | `BASE_URL/feature?year=[lte]2023`                                      |
| like     | Pattern matching (case-sensitive)   | `BASE_URL/feature?title=[like]Node`                                    |
| ilike    | Pattern matching (case-insensitive) | `BASE_URL/feature?title=[ilike]Node`                                   |
| in       | Value in list                       | `BASE_URL/feature?title=[in]Node,JavaScript,Python`                    |
| notIn    | Value not in list                   | `BASE_URL/feature?title=[notIn]Node,JavaScript,Python`                 |

### Request Processing Pipeline

All query parameters (except reserved keywords: `search`, `sortBy`, `sortOrder`, `limit`, `page`) pass through the `validateFilterDto` middleware. This middleware:

1. Validates parameters against the DTO's properties

2. Enforces the `class-validator` decorator rules; an invalid value (for example an unknown enum value) is rejected with a validation error

3. Ignores parameters that are not declared in the DTO (they are dropped, not rejected)

4. Passes the validated filters to `res.locals.filterQueries`

### Validation Example

Consider this DTO:

```ts
import { Expose } from 'class-transformer'
import { IsEnum, IsOptional, IsString } from 'class-validator'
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
  @IsString()
  mangaId?: number | null

  @Expose()
  @IsOptional()
  @IsString()
  chapterId?: number | null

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

### Creating Filter DTOs

#### Base FindParams Class

All filter DTOs must extend the base `FindParams` class, which provides common properties:

```ts
export interface BaseFilterParams {
  id?: string
  createdAt?: string
  updatedAt?: string
}

export type FilterParams<T> = BaseFilterParams & {
  [K in keyof T]?: T[K]
}

export class FindParams implements BaseFilterParams {
  @Expose()
  @IsOptional()
  @IsString()
  id?: string

  @Expose()
  @IsOptional()
  @IsString()
  createdAt?: string

  @Expose()
  @IsOptional()
  @IsString()
  updatedAt?: string
}
```

`FindParams` gives every filter DTO three inherited filters: `id`, `createdAt` and `updatedAt`. All three are validated as strings: ids are UUIDs, and dates may carry an operator prefix such as `[gt]2024-01-01`. `FilterParams<T>` (used by services and controllers) combines `BaseFilterParams` with the optional properties of the entity `T`.

#### Creating Feature-Specific DTOs

1. Create a DTO class that extends FindParams

2. Place it in the feature's dto directory

3. Apply appropriate validation decorators

**Example: Chapter Filter DTO**

```ts
import { IsOptional, IsString } from 'class-validator'
import { Expose } from 'class-transformer'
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
  @IsString()
  volume?: string

  @Expose()
  @IsOptional()
  @IsString()
  views?: number

  @Expose()
  @IsOptional()
  @IsString()
  mangaId?: number

  @Expose()
  @IsOptional()
  @IsString()
  userId?: number
}
```

#### DTO Creation Guidelines

1. **All properties are optional**: use the `@IsOptional()` decorator.

2. **Expose properties**: always use `@Expose()` so the property is included in validation.

3. **Reserved names**: do not declare `search`, `sortBy`, `sortOrder`, `limit` or `page`.

4. **Numbers as strings**: do not use `@IsNumber()` for numeric fields; declare them with `@IsString()`, because a value may carry an operator prefix (for example `[gt]2023`).

5. **No type conversion**: avoid `@Type(() => Number)`, as it produces `NaN` for operator-prefixed values.

6. **Enums**: `@IsEnum()` can be used, but operator-prefixed values (for example `[ne]completed`) will fail validation.

7. Use other `class-validator` decorators where they fit the property's expected format.

8. **Ids**: in a **filter** DTO an id is declared with `@IsString()`, because it may carry an operator prefix (`[in]id1,id2`, `[ne]id`), which `@IsUUID()` would reject. In a **body or route-param** DTO a single id must be validated with `@IsUUID()` (see [How to Add a New Feature](./add-feature.md#wire-the-controller-to-a-router)).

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

- Since you're using the validateFilterDto middleware, you can access its results in any request handler through res.locals.filterQueries.

- `FilterParams<T>` combines `BaseFilterParams` with the optional properties of `T`. `FindParams` implements `BaseFilterParams`, so DTOs that extend `FindParams` inherit the **id**, **createdAt**, and **updatedAt** filter properties.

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
      .where(new QueriesFilter().giveWhere(filters || {}))
      .orderBy(orderBy)
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return this.repository.findAndCount(query.build())
  }
}
```

**Important Rules:**

- Keep in mind that filters are used only for finding a group of rows (find many rows). Therefore, it's wise to use them only in methods that support finding multiple rows.

`BaseService.findAll` turns these inputs into a `FindOptions` object:

1. `QueriesFilter().giveWhere(filters)` converts operator strings such as `[ne]value` into a `WhereCondition`.

2. `sorting` becomes `orderBy` (`{ [sortBy]: sortOrder }`, or an empty object when no sorting is given). The order object is built into a typed `OrderConfig<TEntity>`; `sortBy` was already whitelisted by `applySortingParams`, so the `keyof TEntity` assertion is safe.

3. `pagination` becomes `skip` / `take` (defaults: offset `0`, limit `20`).

4. `repository.findAndCount(query.build())` returns `[rows, total]`.

##### The `QueriesFilter` Class

The QueriesFilter class plays the main role here. It's responsible for converting a plain object that contains values such as:

- [ne]value → Not equal

- [in]val1,val2 → In array

- [like]value → Like pattern

into a readable object with `WhereCondition` interface, or into raw SQL clauses.

In the abstraction of this class, it uses `Op`, another object responsible for returning `OperatorValues` as a preliminary step before translating them to ORM-specific operators.

##### Using QueriesFilter Methods

The `QueriesFilter` class provides methods to transform filter objects:

###### Converting to WhereCondition signature

```ts
const queryFilter = new QueriesFilter()

const filteredObj = queryFilter.giveWhere({
  age: ['[gt]19', '[lt]25'],
  title: '[ne]Node.js',
  id: '[in]19,20,21'
})

// Result:
// {
//   age: [{ gt: '19' }, { lt: '25' }],
//   title: { ne: 'Node.js' },
//   id: { in: ['19', '20', '21'] }
// }
```

Values are passed through as strings (for example `'19'`), and a field repeated with several operators becomes an array of operator objects; those conditions are combined with `OR` (in `giveRawWhereClause` too, e.g. `(age > ? OR age < ?)`).

###### Generating Raw SQL

```ts
const queryFilter = new QueriesFilter()

const filteredObj = queryFilter.giveRawWhereClause({
  age: ['[gt]19', '[lt]25'],
  title: '[ne]Node.js',
  id: '[in]19,20,21'
})

// Result:
// {
//   clause: '(age > ? OR age < ?) AND title != ? AND id IN (?)',
//   parameters: ['19', '25', 'Node.js', ['19', '20', '21']]
// }
```

`clause` uses positional `?` placeholders and `parameters` lists the values in the same order; an `in` filter produces one placeholder whose parameter is an array.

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
      .where(new QueriesFilter().giveWhere(filters || {}))
      .orderBy(orderBy)
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return this.repository.findAndCount(query.build())
  }
}
```

#### The `FindOptionsBuilder`

The `FindOptionsBuilder` provides a fluent API for constructing database queries. For detailed documentation on its usage and capabilities, see [Using `FindOptionsBuilder`](./find-options-builder.md#using-findoptionsbuilder).
