# Repository Layer

## Overview

The repository layer serves as an abstraction between the business logic and the data persistence layer. To decouple our application from any specific ORM, we've created intermediary abstractions that define the contracts for data access operations.

## Core Abstractions

### Base Repository Interface

This interface defines the standard CRUD operations that any repository implementation must provide:

```ts
import {
  FindOptions,
  FindOptionsBuilder,
  SelectConfig,
  WhereCondition
} from './FindOptions'

export type AffectedRowsResult = {
  affected: number
}

export interface IBaseRepository<TEntity> {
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

## Creating ORM Adapters

To integrate a specific ORM (like TypeORM), we need to implement these abstractions as adapters.

### Implementing IBaseRepository for TypeORM

```ts
export class TypeOrmRepositoryAdapter<TEntity extends ObjectLiteral>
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
