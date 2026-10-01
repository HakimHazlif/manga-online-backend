# Find Options Object

## Table of Contents

- [Overview](#overview)
- [Core Abstraction of `FindOptions`](#core-abstraction-of-findoptions)
- [Two Approaches](#two-approaches)
- [Using a Plain Object](#using-a-plain-object)
  - [`WhereCondition`](#wherecondition)
  - [`SelectConfig`](#selectconfig)
  - [`RelationConfig`](#relationconfig)
  - [`OrderConfig`](#orderconfig)
  - [Pagination](#pagination)
  - [All Properties Combined](#all-properties-combined)
- [Using `FindOptionsBuilder`](#using-findoptionsbuilder)
  - [Create an Instance](#create-an-instance)
  - [Build Method](#build-the-findoptions)
  - [Where Methods](#where-method)
    - [Basic WHERE](#where-method)
    - [AND WHERE](#andwhere-method)
    - [OR WHERE](#orwhere-method)
  - [Select Methods](#select-method)
    - [Basic SELECT](#select-method)
    - [AND SELECT](#andselect-method)
  - [Relations Methods](#relations-method)
    - [Basic Relations](#relations-method)
    - [Add Relation](#addrelation-method)
  - [Order Methods](#orderby-method)
    - [Basic ORDER BY](#orderby-method)
    - [Add Order By](#addorderby-method)
  - [Pagination Methods](#pagination-methods)
    - [Skip](#skip-method)
    - [Take](#take-method)
  - [Complete Example](#example)

---

## Overview

To provide a kind of find object that implicitly contains `where`, `select`, `relations`, `orderBy`, `skip`, and `take` clauses, we aim to pass this object as `FindOptions` signature to **ORM-specific modules'** find methods. This abstraction ensures consistency across different database implementations and simplifies query construction.

## Core Abstraction of `FindOptions`

```ts
import { Primitive } from '../../adapters/prisma/prisma.args'
import { OperatorValue } from '../constants/OperatorValue.type'
import { ObjectLiteral } from './Objectliteral'

export type WhereFieldValue<T> =
  Primitive | OperatorValue | WhereCondition<T> | WhereCondition<T>[]

export type WhereCondition<T> = {
  [K in keyof T]?: WhereFieldValue<T[K]> | OperatorValue
} & {
  AND?: (OperatorValue | WhereFieldValue<T>)[]
  OR?: (OperatorValue | WhereFieldValue<T>)[]
}

type SelectValue<T> =
  T extends Record<string, unknown> ? boolean | SelectConfig<T> : boolean

export type SelectConfig<T> = {
  [K in keyof T]?: SelectValue<T[K]>
}

export type RelationConfig<TEntity> = {
  [K in keyof TEntity]?: TEntity[K] extends Record<string, unknown>
    ? | boolean
      | {
          where?: WhereCondition<TEntity[K]>
          select?: SelectConfig<TEntity[K]>
          relations?: RelationConfig<TEntity[K]>
          orderBy?: OrderConfig<TEntity[K]>
        }
    : boolean
}

export type OrderConfig<T> = {
  [K in keyof T]?: 'ASC' | 'DESC'
}

export interface FindOptions<T> {
  where?: WhereCondition<T> | WhereCondition<T>[]
  select?: SelectConfig<T>
  relations?: RelationConfig<T>
  orderBy?: OrderConfig<T>
  skip?: number
  take?: number
}

export type CreateOptions<TEntity> =
  | {
      data: Partial<TEntity>
    }
  | {
      data: Partial<TEntity>[]
    }

export interface UpdateOptions<T> {
  where: WhereCondition<T> | WhereCondition<T>[]
  data: Partial<T>
}

export interface FindAndUpdateOptions<T> {
  findOptions: FindOptions<T>
  data: Partial<T>
}
```

Each interface aims to determine its responsibility and achieve its purpose. Several `IBaseRepository` methods receive `WhereCondition` and `FindOptions`:

| `IBaseRepository` method | interface                                    |
| ------------------------ | -------------------------------------------- |
| `find`                   | `FindOptions<T>`                             |
| `findAndCount`           | `FindOptions<T>`                             |
| `findOne`                | `FindOptions<T>`                             |
| `findOneBy`              | `WhereCondition<T>` or `WhereCondition<T>[]` |
| `update`                 | `UpdateOptions<T>`                           |
| `findOneAndUpdate`       | `FindAndUpdateOptions<T>`                    |
| `findOneAndDelete`       | `WhereCondition<T>`                          |
| `delete`                 | `WhereCondition<T>` or `WhereCondition<T>[]` |
| `getCount`               | `FindOptions<T>`                             |
| `increment`              | `WhereCondition<T>`                          |

For more detailed information about `IBaseRepository`, see: **[Base Repository Interface](./repository-layer.md#base-repository-interface)**

## Two Approaches

You have two options for creating FindOptions:

Using a Plain Object - Simple and straightforward for basic queries

Using `FindOptionsBuilder` - Fluent API with better readability for complex queries

## Using a Plain Object

### `WhereCondition`

**AND Operation**

```ts
const findOptions: FindOptions = {
  where: { title: 'Node.js', type: 'A' }
}
```

```ts
const findOptions: FindOptions = {
  where: {
    AND: [{ title: 'Node.js', type: 'A' }]
  }
}
```

**OR Operation**

```ts
const findOptions: FindOptions = {
  where: [{ id: 1 }, { id: 2 }]
}
```

```ts
const findOptions: FindOptions = {
  where: { OR: [{ id: 1 }, { id: 2 }] }
}
```

**Nested OR with AND**

```ts
const findOptions: FindOptions = {
  where: {
    AND: [
      { title: "Node.js" },
      OR: [{type: 'A'}, {type: 'B'} ]
    ]
  }
}
```

```ts
const findOptions: FindOptions = {
  where: {
    OR: [
      {type: 'B'},
      AND: [{type: 'A'}, { title: "Node.js" } ]
    ]
  }
}
```

### `SelectConfig`

**Include Specific Fields**

```ts
const findOptions: FindOptions<T> = {
  select: {
    id: true,
    username: true,
    posts: {
      id: true,
      title: true
    }
  }
}
```

**Exclude Fields**

```ts
const userOptions: FindOptions<T> = {
  select: {
    password: false,
    token: false
  }
}
```

### `RelationConfig`

**Simple Relations**

```ts
const findOptions: FindOptions<T> = {
  relations: {
    posts: true
  }
}
```

**Complex Relations with Configuration**

```ts
const findOptions: FindOptions<T> = {
  relations: {
    posts: {
      select: { id: true, title: true },
      where: { title: 'Node.js' },
      relations: {
        user: { select: { password: false } }
      },
      orderBy: {
        id: 'DESC'
      }
    }
  }
}
```

### `OrderConfig`

```ts
const findOptions: FindOptions<T> = {
  orderBy: {
    id: 'DESC',
    title: 'ASC'
  }
}
```

### Pagination

```ts
const findOptions: FindOptions<T> = {
  skip: 20,
  take: 5
}
```

### All Properties Combined

```ts
const findOptions: FindOptions<T> = {
  where: [{ id: 1 }, { id: 2 }],
  select: {
    id: true,
    username: true,
    user: { password: false }
  },
  relations: { user: true },
  skip: 20,
  take: 5
}
```

## Using `FindOptionsBuilder`

The best practice is to use `FindOptionsBuilder` in business logic within the service layer for better readability and maintainability.
You must to add the Entity/Model interface as a generic type, or the class will cosider it as `unknown`

### Create an Instance

```ts
const findBuilder = FindOptionsBuilder.create<IManga>()
```

### Build the `FindOptions`

The `build` method returns the final constructed `FindOptions` object.

**What it does return**

- Returns a shallow copy of the internal options object.

- Prevents direct mutation of the internal builder state.

- Produces the final configuration ready to be passed to the repository or ORM.

**Example**

```ts
const options = findBuilder
  .where({ title: 'GraphQL' })
  .addOrderBy('createdAt', 'DESC')
  .take(10)
  .skip(0)
  .build()
```

`options` will be:

```ts
{
  where: { title: 'GraphQL' },
  orderBy: { createdAt: 'DESC' },
  take: 10,
  skip: 0
}
```

**Typical Usage Pattern**

```ts
const options = FindOptionsBuilder.create<IPost>()
  .where({ isPublished: true })
  .take(20)
  .build()

// Pass to repository
repository.find(options)
```

### `where` Method:

#### Using AND Operator (Default Behavior)

Passing an object applies the AND operator between fields:

```ts
findOptions.where({
  title: 'GraphQL',
  name: 'Published author!'
})
```

Equivalent SQL:

```sql
  WHERE title = 'GraphQL' AND name = 'Published author!';
```

#### Using OR Operator

To use OR, pass an array of conditions:

```ts
findOptions.where([
  title: 'GraphQL',
  title: 'RESTfull API'
])
```

Equivalent SQL:

```sql
  WHERE title = 'GraphQL' OR title = 'RESTfull API';
```

#### Nested AND / OR Conditions

You can combine logical operators using `AND` and `OR` keys.

✅ Example 1:

```ts
findOptions.where({
  AND: [
    name: 'Published author!',
    OR: [
      title: 'GraphQL',
      title: 'RESTfull API'
    ]
  ],
})
```

Equivalent SQL:

```sql
  WHERE name = 'Published author!'
  AND (title = 'GraphQL' OR title = 'RESTfull API');
```

✅ Example 2:

```ts
findOptions.where({
  OR: [
    title: 'RESTfull API'
    AND: [
      title: 'GraphQL',
      name: 'Published author!',
    ]
  ],
})
```

Equivalent SQL:

```sql
  WHERE title = 'RESTfull API'
  OR (name = 'Published author!' AND title = 'GraphQL');
```

#### Important Notes

- Passing an object → uses `AND`

- Passing an array → uses `OR`

- Use explicit `AND` and `OR` keys for nested logic

- Each condition inside `AND` or `OR` must be an object

### `andWhere` Method:

This method accepts only an object.
It always appends conditions using the AND operator to the existing query.

#### Basic AND condition

```ts
findOptions.andWhere({
  title: 'GraphQL',
  name: 'Published author!'
})
```

Equivalent SQL:

```sql
  AND title = 'GraphQL' AND name = 'Published author!';
```

#### Using Nested OR inside `andWhere`

```ts
findOptions.andWhere({
  OR: [
    title: 'RESTfull API'
    title: 'GraphQL',
  ],
})
```

Equivalent SQL:

```sql
  AND (title = 'RESTful API' OR title = 'GraphQL');
```

### `orWhere` Method:

This method also accepts only an object.
It appends conditions using the OR operator to the existing query.

#### Basic OR condition

```ts
findOptions.orWhere({
  title: 'GraphQL',
  name: 'Published author!'
})
```

Equivalent SQL:

```sql
  OR (title = 'GraphQL' AND name = 'Published author!');
```

#### Important Notes

- Both andWhere and orWhere accept only an object

- Inside the object:
  - Multiple fields → combined with AND
  - Use OR: [] or AND: [] for nested logic

- Each nested condition inside AND or OR must be an object

### `select` Method:

The `select` method allows you to **specify which fields to include or exclude** in the query result.
You can select **top-level fields** or **nested fields**.

#### Basic Example: Select Top-Level Fields

```ts
findOptions.select({
  id: true,
  firstName: true,
  lastName: true
})
```

**Result:**

- Only `id`, `firstName`, and `lastName` will be returned.

- All other fields are ignored.

#### Example: Nested Selection

```ts
findOptions.select({
  id: true,
  title: true,
  comment: {
    id: true,
    content: true,
    createdAt: true
  }
})
```

- Top-level fields: `id`, `title`

- Nested object `comment` includes only `id`, `content`, and `createdAt`.

#### Example: Exclude Field

```ts
findOptions.select({
  id: false,
  updatedAt: false
})
```

- Top-level fields `id` and `updatedAt` are excluded from the result.

- All other fields are included by default.

#### Example: Exclude nested Field

```ts
findOptions.select({
  id: true,
  firstName: true,
  lastName: true,
  user: {
    password: false
  }
})
```

- Top-level fields `id` `firstName` and `lastName` are included.

- nested field `user.password` is excluded.

- Other nested fields inside `user` are included by default.

#### Notes

- `true` → include the field

- `false` → exclude the field

- Use nested objects to control inclusion/exclusion for sub-objects

` Ideal for optimizing queries and avoiding unnecessary data

### `andSelect` Method:

The `andSelect` method works the same way as the `select` method.

It allows you to add additional fields to the existing selection instead of replacing it.

#### Example

```ts
findOptions
  .select({
    id: true,
    firstName: true
  })
  .andSelect({
    lastName: true
  })
```

#### Nested Example

```ts
findOptions
  .select({
    id: true
  })
  .andSelect({
    user: {
      email: true
    }
  })
```

### `relations` Method:

The `relations` method defines all relations to be loaded in the query.

#### Basic Example

```ts
findOptions.relations({
  user: true,
  comments: true
})
```

This loads the `user` and `comments` relations.

#### Example with Configuration

```ts
findOptions.relations({
  comments: {
    where: { isPublished: true },
    select: { id: true, content: true }
  }
})
```

This loads comments with filtering and field selection.

#### Nested Relations Example

```ts
findOptions.relations({
  comments: {
    relations: {
      author: true
    }
  }
})
```

This loads `comments` and `comments.author`

### `addRelation` Method

The addRelation method adds a single relation to the existing relations configuration.

#### Example: Simple Relation

```ts
findOptions.addRelation('user')
```

Equivalent to:

```ts
relations({
  user: true
})
```

#### Example: Relation with Configuration

```ts
findOptions.addRelation('comments', {
  where: { isPublished: true },
  select: { id: true, content: true }
})
```

#### Example: Add Multiple Relations Step by Step

```ts
findOptions.addRelation('user').addRelation('comments', {
  relations: {
    author: true
  }
})
```

### `orderBy` Method

The orderBy method defines the sorting configuration for the query.
It accepts an `OrderConfig` object where:

- The key is the field name

- The value is the sorting direction: `'ASC'` or `'DESC'`

#### Example

```ts
findOptions.orderBy({
  createdAt: 'DESC',
  title: 'ASC'
})
```

Equivalent SQL:

```sql
  ORDER BY createdAt DESC, title ASC;
```

### `addOrderBy` Method

The `addOrderBy` method adds a single field to the existing order configuration.

```ts
findOptions.addOrderBy('createdAt', 'DESC').addOrderBy('title', 'ASC')
```

Equivalent SQL:

```sql
ORDER BY createdAt DESC, title ASC;
```

### Pagination Methods

#### `skip` Method

The `skip` method defines how many records to skip (offset).

```ts
findOptions.skip(10)
```

Equivalent SQL:

```sql
  OFFSET 10;
```

#### `take` Method

The `take` method defines the maximum number of records to return (limit).

```ts
findOptions.take(20)
```

Equivalent SQL:

```sql
  LIMIT 20;
```

### Complete Example

```ts
const options = FindOptionsBuilder.create()
  .where({
    AND: [
      { isPublished: true },
      {
        OR: [{ category: 'technology' }, { category: 'science' }]
      }
    ]
  })
  .select({
    id: true,
    title: true,
    author: {
      name: true,
      email: true
    }
  })
  .relations({
    comments: {
      where: { isApproved: true },
      select: { content: true }
    }
  })
  .orderBy({ createdAt: 'DESC' })
  .skip(10)
  .take(20)
  .build()

const [posts, total] = await postRepository.findAndCount(options)
```

## Summary

The `FindOptions` object provides a flexible, type-safe way to construct database queries. Choose between:

- Plain objects for simple, straightforward queries

- FindOptionsBuilder for complex queries requiring better readability and maintainability

Both approaches produce the same `FindOptions` structure that integrates seamlessly with the repository layer.
