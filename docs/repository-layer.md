## Overview

The repository layer serves as an abstraction between the business logic and the data persistence layer. To decouple our application from any specific ORM, we've created intermediary abstractions that define the contracts for data access operations.

## Core Abstractions

### 1. Base Repository Interface

This interface defines the standard CRUD operations that any repository implementation must provide:

```ts
import {
  FindOptions,
  FindOptionsBuilder,
  SelectConfig,
  WhereCondition
} from './FindOptions'
import { QueryBuilder } from './QueryBuilder'

export type AffectedRowsResult = {
  affected: number
}

export interface IBaseRepository<TEntity> {
  createQueryBuilder(alias?: string): QueryBuilder<TEntity>

  find(options?: FindOptions): Promise<TEntity[]>

  findOne(options: FindOptions): Promise<TEntity | null>

  findOneBy(where: WhereCondition | WhereCondition[]): Promise<TEntity | null>

  findOneById(id: string | number | symbol): Promise<TEntity | null>

  // create(entityLike: Partial<TEntity>): Promise<TEntity>
  // create(entityLike: Partial<TEntity>[]): Promise<TEntity>[]

  create<E extends Partial<TEntity> | Partial<TEntity>[]>(
    entityLike: E
  ): E extends Partial<TEntity>[] ? Promise<TEntity[]> : Promise<TEntity>

  createOne(entitylike: Partial<TEntity>): Promise<TEntity>

  createMany(entitylike: Partial<TEntity>[]): Promise<TEntity[]>

  update(
    where: WhereCondition,
    entityLike: Partial<TEntity>
  ): Promise<TEntity | TEntity[]>

  findOneAndUpdate(
    where: WhereCondition,
    entityLike: Partial<TEntity>
  ): Promise<TEntity | null>

  findOneAndDelete(where: WhereCondition): Promise<AffectedRowsResult | null>

  delete(
    criteria: WhereCondition | WhereCondition[]
  ): Promise<AffectedRowsResult>

  increment(
    conditions: WhereCondition,
    propertyPath: string,
    value: number | string
  ): Promise<AffectedRowsResult>
}
```

### 2. Query Builder Interface

This interface abstracts the construction of complex database queries:

```ts
import { ObjectLiteral } from './Objectliteral'

export interface QueryBuilder<TEntity> {
  select(
    selection: string | string[],
    selectionAliasName?: string
  ): QueryBuilder<TEntity>

  addSelect(
    selection: string,
    selectionAliasName?: string
  ): QueryBuilder<TEntity>

  addSelect(selection: string[]): QueryBuilder<TEntity>

  where(
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ): QueryBuilder<TEntity>

  whereInIds(ids: any[] | any): QueryBuilder<TEntity>

  andWhere(
    where:
      | string
      | ObjectLiteral
      | ObjectLiteral[]
      | ((qb: QueryBuilder<TEntity>) => string),
    parameters?: ObjectLiteral
  ): QueryBuilder<TEntity>

  innerJoin(
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ): QueryBuilder<TEntity>

  leftJoin(
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ): QueryBuilder<TEntity>

  leftJoinAndSelect(
    property: string,
    alias: string,
    condition?: string,
    parameters?: ObjectLiteral
  ): QueryBuilder<TEntity>

  groupBy(groupBy: string): QueryBuilder<TEntity>

  orderBy(sort: string, order?: 'ASC' | 'DESC'): QueryBuilder<TEntity>

  skip(skip?: number): QueryBuilder<TEntity>

  limit(limit?: number): QueryBuilder<TEntity>

  take(take?: number): QueryBuilder<TEntity>

  getManyAndCount(): Promise<[TEntity[], number]>

  getOne(): Promise<TEntity | null>

  getMany(): Promise<TEntity[]>

  getRawOne(): Promise<any>

  getRawMany(): Promise<any[]>

  getCount(): Promise<number>
}
```

## Creating ORM Adapters

To integrate a specific ORM (like TypeORM), we need to implement these abstractions as adapters.

### 1. Implementing IBaseRepository for TypeORM

```ts
export class RepositoryAdapter<TEntity extends ObjectLiteral>
  implements IBaseRepository<TEntity>
{
  private typeormRepo: Repository<TEntity>
  private dataSourceManger: TypeOrmDataSourceManager

  constructor(
    protected entity: EntityTarget<TEntity>,
    dataSourceManger?: TypeOrmDataSourceManager
  ) {
    // Use provided DataSourceManager or get the singleton instance
    this.dataSourceManger =
      dataSourceManger || TypeOrmDataSourceManager.getInstance()

    // Get the TypeORM repository for the entity
    this.typeormRepo = this.dataSourceManger
      .getDataSource()
      .getRepository(entity)
  }

  // IBaseRepository implementation
}
```

### 2. Implementing QueryBuilder for TypeORM

```ts
export class TypeOrmQueryBuilder<TEntity extends ObjectLiteral>
  implements QueryBuilder<TEntity>
{
  constructor(private queryBuilder: SelectQueryBuilder<TEntity>) {}

  // QueryBuilder implementation
}
```

## How It Works Together

```mermaid
graph TD
    A[Service - Business Logic] -->|depends on| B[IBaseRepository - Interface]
    B -.->|implemented by| C[RepositoryAdapter - TypeORM]

    B -->|creates| D[QueryBuilder - Interface]
    D -.->|implemented by| E[TypeOrmQueryBuilder]

    C -->|uses| F[(Database)]

    classDef core fill:#bbdefb
    classDef interface fill:#fff9c4,stroke-dasharray: 5 5
    classDef adapter fill:#dcedc8
    classDef db fill:#ffccbc

    class A core
    class B,D interface
    class C,E adapter
    class F db
```
