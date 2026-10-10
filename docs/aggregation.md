# Aggregation

## Table of Contents

- [Overview](#overview)
- [The Contract](#the-contract)
  - [`AggregateOptions`](#aggregateoptions)
  - [`AggregateConfig`](#aggregateconfig)
  - [Calling `aggregate`](#calling-aggregate)
- [The Result Shape](#the-result-shape)
- [Examples](#examples)
- [Using Aggregation in a Service](#using-aggregation-in-a-service)
- [How an Adapter Implements It](#how-an-adapter-implements-it)
  - [Example: the Prisma Adapter](#example-the-prisma-adapter)
  - [Checklist for Another ORM](#checklist-for-another-orm)
- [Value Types](#value-types)
- [Current Limitations](#current-limitations)
- [Troubleshooting](#troubleshooting)
- [Summary](#summary)

## Overview

`IBaseRepository.aggregate` computes **counts, averages, sums, minimums and maximums** of one entity, optionally **grouped** by one or more fields, without loading the rows. Like the other repository methods it is ORM-agnostic: the service describes _what_ to compute with `AggregateOptions`, and the ORM adapter translates it into its own query and reshapes the answer into a flat object.

Typical uses: the number of chapters and the total views of every manga, the average rating of a manga, the highest view count of a chapter.

## The Contract

### `AggregateOptions`

```ts
export type AggregateConfig<T> = {
  [K in keyof T]?: boolean | { AS: string }
}

export interface AggregateOptions<T> {
  groupBy?: string[]
  where?: WhereCondition<T> | WhereCondition<T>[]
  orderBy?: OrderConfig<T>
  skip?: number
  take?: number
  count?: AggregateConfig<T>
  avg?: AggregateConfig<T>
  sum?: AggregateConfig<T>
  min?: AggregateConfig<T>
  max?: AggregateConfig<T>
}
```

| Option                              | Meaning                                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `groupBy`                           | Fields to group by, **as an array**. Without it, one result is computed for the whole entity                              |
| `where`                             | Which rows take part. Same `WhereCondition` as the other methods (see [FindOptions](./find-options-builder.md))           |
| `count`, `avg`, `sum`, `min`, `max` | What to compute, per field (see below)                                                                                    |
| `orderBy`, `skip`, `take`           | Declared by the contract, but **not applied yet** by the Prisma adapter (see [Current Limitations](#current-limitations)) |

### `AggregateConfig`

Each operation lists the fields it applies to. The value says how the result is named:

| Value             | Result key                                     |
| ----------------- | ---------------------------------------------- |
| `true`            | `<operation>_<field>`, for example `sum_views` |
| `{ AS: 'alias' }` | The alias, for example `totalViews`            |

### Calling `aggregate`

The method has three overloads, so the return type follows the options:

```ts
aggregate<AggregateResult>(
  options: AggregateOptions<TEntity> & { groupBy: string | string[] }
): Promise<AggregateResult[]>
aggregate<AggregateResult>(
  options: AggregateOptions<TEntity> & { groupBy?: undefined }
): Promise<AggregateResult>
aggregate<AggregateResult>(
  options: AggregateOptions<TEntity>
): Promise<AggregateResult | AggregateResult[]>
```

| Call              | Returns                                        |
| ----------------- | ---------------------------------------------- |
| With `groupBy`    | An **array**: one object per group             |
| Without `groupBy` | **One object** for the whole (filtered) entity |

The type argument describes the shape of a row; `AggregateResult` in `core/ports/args` is the generic one: `{ [key: string]: Primitive }`.

## The Result Shape

A result row is a **flat object**:

- every `groupBy` field appears under its own name, with its value;
- every requested aggregate appears under its alias, or under `<operation>_<field>` without one;
- an aggregate that has no value (an empty group, or `min` / `max` / `avg` over no rows) is `null`.

```ts
// aggregate({ groupBy: ['mangaId'], count: { id: { AS: 'chapters' } }, sum: { views: true } })
;[
  { mangaId: 'b1f…', chapters: 12, sum_views: 4521 },
  { mangaId: '7c2…', chapters: 3, sum_views: null }
]
```

## Examples

Chapters and total views of every manga:

```ts
const stats = await chapterRepository.aggregate<{
  mangaId: string
  chapters: number
  totalViews: number | null
}>({
  groupBy: ['mangaId'],
  count: { id: { AS: 'chapters' } },
  sum: { views: { AS: 'totalViews' } }
})
// [{ mangaId: '…', chapters: 12, totalViews: 4521 }, ...]
```

One number for the whole entity (no `groupBy`, no alias):

```ts
const total = await chapterRepository.aggregate<{ sum_views: number | null }>({
  sum: { views: true }
})
// { sum_views: 98211 }
```

Filtered, with several operations:

```ts
const summary = await chapterRepository.aggregate<{
  chapters: number
  mostViewed: number | null
  averageViews: number | null
}>({
  where: { mangaId },
  count: { id: { AS: 'chapters' } },
  max: { views: { AS: 'mostViewed' } },
  avg: { views: { AS: 'averageViews' } }
})
```

## Using Aggregation in a Service

`BaseService` has no aggregation method: statistics are specific to a feature, so a feature service adds its own method on top of its repository. Cache it like any other read (see [Caching](./cache.md)); the table versions invalidate the entry when the entity changes:

```ts
export class ChapterService extends BaseService<IChapter> {
  protected readonly cachePolicy = cachePolicy({ listTtl: 120 })

  /** Chapters and total views of a manga */
  getMangaStats(mangaId: string) {
    return this.cached('one', { stats: mangaId }, () =>
      this.repository.aggregate<{
        chapters: number
        totalViews: number | null
      }>({
        where: { mangaId },
        count: { id: { AS: 'chapters' } },
        sum: { views: { AS: 'totalViews' } }
      })
    )
  }
}
```

## How an Adapter Implements It

### Example: the Prisma Adapter

The Prisma adapter is only one implementation of the contract. It splits the work between two classes:

| Class                      | Part of the work                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `PrismaAggregateConverter` | `convertAggregate(options)` builds the Prisma arguments; `buildAggregateResult(row, options)` reshapes a row |
| `PrismaRepositoryAdapter`  | `aggregate(options)` runs the query: `groupBy` when `options.groupBy` is set, otherwise `aggregate`          |

Translation of the options:

| `AggregateOptions`                  | Prisma argument                                                  |
| ----------------------------------- | ---------------------------------------------------------------- |
| `groupBy`                           | `by`                                                             |
| `where`                             | `where` (through the same `convertWhere` as the other methods)   |
| `count`, `avg`, `sum`, `min`, `max` | `_count`, `_avg`, `_sum`, `_min`, `_max`, each `{ field: true }` |

Reshaping of a Prisma row (`{ mangaId, _count: { id: 12 }, _sum: { views: 4521 } }`) into the flat result: the group fields are copied, then each `_<operation>` entry is read field by field and stored under its alias or `<operation>_<field>`, with `null` when there is no value.

### Checklist for Another ORM

An adapter that implements `aggregate` must:

1. support the three overloads (an array with `groupBy`, one object without);
2. honor `where`, using the same `WhereCondition` conversion as its other methods;
3. return the flat shape described above, named by alias or `<operation>_<field>`;
4. return `null` for aggregates without a value;
5. copy the `groupBy` fields into every row.

## Value Types

| Database value      | What you may get                                                              |
| ------------------- | ----------------------------------------------------------------------------- |
| `count`             | `number`                                                                      |
| `avg`               | `number`, or `null` over no rows                                              |
| `sum`, `min`, `max` | The type of the field: `number`, `bigint`, a decimal type, a `Date`, a string |
| Group-by field      | Its own value; a `Date` or decimal group field needs the care described below |

`bigint` values cannot be serialized by `JSON.stringify`: convert them (for example with `Number(...)`) before sending them in a response.

## Current Limitations

- **`orderBy`, `skip` and `take` are ignored** by the Prisma adapter, although `AggregateOptions` declares them. Sort and slice the result in the service until they are supported.
- **`groupBy` must be an array.** The overload mentions `string | string[]`, but the options type is `string[]` and the adapter iterates over it, so pass `['mangaId']`.
- **`false` counts as `true`.** `{ views: false }` still includes the field: only list the fields you want.
- **No `count(*)`.** Fields are the keys of the entity, so count a field that is never null, usually `id`.
- **No `having` and no joins.** An aggregation works on one entity.
- **Group fields that are not plain primitives are dropped.** The adapter copies a group field only if it is a string, number, boolean, `bigint` or `null`; a `Date` (for example `createdAt`) or a decimal is not copied, so grouping by it returns rows without that key.

## Troubleshooting

| Symptom                                      | Likely cause and fix                                                                            |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| The result is an object instead of an array  | `groupBy` was not given (or was empty)                                                          |
| The group field is missing from the rows     | It is a `Date` or a decimal (see Current Limitations); group by a different field or convert it |
| A field you did not ask for is in the result | You wrote `false` for it: remove the entry                                                      |
| `sum_views` is `null`                        | No row matched the `where`                                                                      |
| Error when sending the response              | A `bigint` value: convert it before serializing                                                 |
| Sorting or paging has no effect              | `orderBy`, `skip` and `take` are not applied yet                                                |

## Summary

- `aggregate` computes `count`, `avg`, `sum`, `min` and `max` of one entity, optionally grouped, and returns flat objects.
- With `groupBy` (an array) it returns an array of rows; without it, one object.
- Results are named by `{ AS: 'alias' }` or by `<operation>_<field>`, and missing values are `null`.
- A feature service wraps it in its own method, and can cache it with `cached(...)`.
- The Prisma adapter is an example implementation; another ORM must follow the same contract.
