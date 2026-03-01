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

1. Validates parameters against the Entity's DTO properties

2. Enforces `class-validator` decorator rules

3. Automatically excludes invalid parameters

4. Passes validated filters to `res.locals.filterQueries`

### Validation Example

Consider this DTO:

```ts
import { Expose, Type } from 'class-transformer'
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator'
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
  @IsSting()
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

**Request URL:** `_/api/v4/bookmarks?name=Atlas&status=complete`

**Result:**

- `name` parameter is automatically excluded (not in DTO)
- Validation errors are thrown for status (invalid enum value)

### Creating Filter DTOs

#### Base FindParams Class

All filter DTOs must extend the base `FindParams` class, which provides common properties:

```ts
export interface BaseFilterParams {
  id?: number
  createdAt?: Date
  updatedAt?: Date

  [key: string]: any // Index Signature
}

export class FindParams implements Partial<BaseFilterParams> {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id?: number

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAt?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updatedAt?: Date
}
```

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

1. All properties are optional - Use `@IsOptional()` decorator

2. Expose properties - Always use `@Expose()` for validation inclusion

3. Reserved properties - Do not include `search`, `sortBy`, `sortOrder`, `limit`, `page`

4. Number as String - Don NOT use `@IsNumber()` decorator for numeric fields

5. Type conversion - Avoid `@Type(() => number)` as it generates `NaN` for operator-prefixed values

6. Enum validation - Can use `@IsEnum()`, but note that operator-prefixed values will fail validation

7. Use `class-validator` package to set validation for each property that you see they suit your specifications.

### Using Filters in Business Logic

#### 1. Apply Middleware

```ts
router
  .get(
    '/'
    validateFilterDto(FindChapterParams),
    chapterController.findAll
  )
```

#### 2. Access Validated Filters

```ts
export abstract class BaseController<
  TEntity,
  TService extends AllService<TEntity>,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> {
  constructor(protected readonly service: TService) {}

  findAll = catchAsync(async (req, res, next) => {
    //  Store the filters in a variable
    const filters: TFilterParams = res.locals.filterQueries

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

**Impotant Notes:**

- Since you're using the validateFilterDto middleware, you can access its results in any request handler through res.locals.filterQueries.

- As we saw, FindParams implements the Partial<BaseFilterParams> interface. Therefore, any DTO that extends FindParams is, as a result, implementing Partial<BaseFilterParams>.
  This means the generic type TFilterParams of BaseController implicitly accepts any DTO that extends FindParams. Alternatively, you can explicitly use a DTO that extends FindParams in your controller, which in turn extends BaseController.

```ts
export class ChapterController extends BaseController<
  IChapter,
  ChapterService,
  FindChapterParams
> {
  constructor(chapterService: ChapterService) {
    super(chapterService)
  }

  getMangaChapters = catchAsync(async (req, res, next) => {
    const filters: FindChapterParams = res.locals.filterQueries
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
  TEntity extends ObjectLiteral,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> implements AllService<TEntity>
{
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

  async findAll(
    filters?: TFilterParams,
    pagination?: PaginationParams,
    sorting?: SortingParams
  ): Promise<[TEntity[], number]> {
    const query = FindOptionsBuilder.create()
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

- Filters can be received as parameters in any service method.

- Keep in mind that filters are used only for finding a group of rows (find many rows). Therefore, it's wise to use them only in methods that support finding multiple rows.

Here, where the `QueriesFilter` class comes to play the main role. It's responsible to convert the plain object that contians values such as `[ne]value`, `[in]val1,val2`, and `[like]value` into readable object with `WhereCondition` interface, or into a raw SQL clauses.
In abstraction of this class, it uses `Op`, an another object responisble to return `OperatorValue`s as a prelude to translate it to Specific-ORM operator.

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

###### Generating Raw SQL

```ts
const queryFilter = new QueriesFilter()

const filteredObj = queryFilter.giveWhere({
  age: ['[gt]19', '[lt]25'],
  title: '[ne]Node.js',
  id: '[in]19,20,21'
})

// Result:
// {
//   clause: 'age > ? AND age < ? AND title != ? AND id IN (?)',
//   parameters: ['19', '25', 'Node.js', ['19', '20', '21']]
// }
```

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

### Accessing Pagination and Sorting in Controllers

The middleware stores the parsed pagination and sorting objects in `res.locals`, making them available in your controller methods:

```ts
export class MangaController extends BaseController<
  IManga,
  MangaService,
  FindMangaParams
> {
  constructor(mangaService: MangaService) {
    super(mangaService)
  }

  findAll = catchAsync(async (req, res, next) => {
    const filters: FindMangaParams = res.locals.filterQueries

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

### Using Pagination and Sorting in Business Logic

The service layer receives the pagination and sorting parameters and applies them to the database query:

```ts
export abstract class BaseService<
  TEntity extends ObjectLiteral,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> implements AllService<TEntity>
{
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

  async findAll(
    filters?: TFilterParams,
    pagination?: PaginationParams,
    sorting?: SortingParams
  ): Promise<[TEntity[], number]> {
    const query = FindOptionsBuilder.create()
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

The `FindOptionsBuilder` provides a fluent API for constructing database queries. For detailed documentation on its usage and capabilities, see: Link**Using `FindOptionsBuilder`**
