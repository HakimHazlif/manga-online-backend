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
  - [Using the `applyPaginationAndSorting` Middleware](#using-the-applypaginationandsorting-middleware)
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

### Using Filters in Business Logic

#### 1. Apply Middleware

Register `validateFilterDto(YourFindParams)` on the list route. `BaseController.findAll` also needs the pagination and sorting middleware (see [Pagination & Sorting](#pagination--sorting)).

```ts
router
  .get(
    '/',
    validateFilterDto(FindChapterParams),
    applyPaginationAndSorting,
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
    const sorting: SortingParams = res.locals.sorting

    // Pass filters variable into service.findAll
    const [results, total] = await this.service.findAll(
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
    const sorting: SortingParams = res.locals.sorting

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
    sorting?: SortingParams
  ): Promise<[TEntity[], number]> {
    const query = FindOptionsBuilder.create<TEntity>()
      .where(new QueriesFilter().giveWhere(filters || {}))
      .orderBy(
        sorting
          ? {
              [sorting.sortBy]: sorting.sortOrder
            }
          : {}
      )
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

2. `sorting` becomes `orderBy` (`{ [sortBy]: sortOrder }`, or an empty object when no sorting is given).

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

Two Data Transfer Objects (DTOs) define the structure for pagination and sorting parameters:

```ts
import { IsInt, IsOptional, Min } from 'class-validator'
import { Type } from 'class-transformer'

export class PaginationParams {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number = 20

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number = 0
}
```

```ts
import { IsEnum, IsIn, IsOptional } from 'class-validator'

export class SortingParams {
  @IsOptional()
  sortBy: string = 'createdAt'

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC'
}
```

| DTO                | Property    | Default       | Rules               |
| ------------------ | ----------- | ------------- | ------------------- |
| `PaginationParams` | `limit`     | `20`          | integer, minimum 1  |
| `PaginationParams` | `offset`    | `0`           | integer, minimum 0  |
| `SortingParams`    | `sortBy`    | `'createdAt'` | any string          |
| `SortingParams`    | `sortOrder` | `'DESC'`      | `'ASC'` or `'DESC'` |

The parsed objects are stored in `res.locals.pagination` and `res.locals.sorting`.

### Using the `applyPaginationAndSorting` Middleware

Apply the middleware in your routes to automatically parse pagination and sorting parameters from the request query:

```ts
router.get(
  '/',
  validateFilterDto(FindMangaParams),
  applyPaginationAndSorting,
  mangaController.findAll
)
```

The client sends `page` (not `offset`); the middleware converts it into `pagination.offset`. It reads these query parameters and stores the result in `res.locals`:

| Query param | Default     | Result                                                                      |
| ----------- | ----------- | --------------------------------------------------------------------------- |
| `page`      | `1`         | converted to `pagination.offset` with `getOffsetByPageParam(page, limit)`   |
| `limit`     | `20`        | `pagination.limit`                                                          |
| `sortBy`    | `createdAt` | `sorting.sortBy`                                                            |
| `sortOrder` | `DESC`      | `sorting.sortOrder` (`ASC` or `DESC`; any other value falls back to `DESC`) |

```ts
export const applyPaginationAndSorting = catchAsync(async (req, res, next) => {
  const page = !isNaN(Number(req.query.page)) ? Number(req.query.page) : 1
  const limit = !isNaN(Number(req.query?.limit)) ? Number(req.query?.limit) : 20
  const offset = getOffsetByPageParam(page, limit) ?? 0
  const pagination: PaginationParams = {
    offset,
    limit: req.query.limit ? Number(req.query.limit) : 20
  }
  const sorting: SortingParams = {
    sortBy: req.query?.sortBy ? String(req.query.sortBy) : 'createdAt',
    sortOrder:
      req.query.sortOrder === 'ASC' || req.query.sortOrder === 'DESC'
        ? req.query.sortOrder
        : 'DESC'
  }

  res.locals.pagination = pagination
  res.locals.sorting = sorting

  next()
})
```

### Accessing Pagination and Sorting in Controllers

The middleware stores the parsed pagination and sorting objects in `res.locals`, making them available in your controller methods:

```ts
export class MangaController extends BaseController<IManga, MangaService> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  findAll = catchAsync(async (req, res, next) => {
    const filters: FilterParams<IManga> = res.locals.filterQueries

    // Access pagination and sorting from res.locals
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams = res.locals.sorting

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

The base `findAll` takes three parameters. The `search` argument in the snippet above is an extra parameter that a feature service can add by overloading `findAll`.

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
    sorting?: SortingParams
  ): Promise<[TEntity[], number]> {
    const query = FindOptionsBuilder.create<TEntity>()
      .where(new QueriesFilter().giveWhere(filters || {}))
      .orderBy(
        sorting
          ? {
              [sorting.sortBy]: sorting.sortOrder
            }
          : {}
      )
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return this.repository.findAndCount(query.build())
  }
}
```

#### The `FindOptionsBuilder`

The `FindOptionsBuilder` provides a fluent API for constructing database queries. For detailed documentation on its usage and capabilities, see [Using `FindOptionsBuilder`](./find-options-builder.md#using-findoptionsbuilder).