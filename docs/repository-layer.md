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
  find(options?: FindOptions<TEntity>): Promise<TEntity[]>

  findAndCount(options?: FindOptions<TEntity>): Promise<[TEntity[], number]>

  findOne(options: FindOptions<TEntity>): Promise<TEntity | null>

  findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<TEntity | null>

  findOneById(id: string | number | symbol): Promise<TEntity | null>

  aggregate<AggregateResult>(
    options: AggregateOptions<TEntity> & { groupBy: string | string[] }
  ): Promise<AggregateResult[]>
  aggregate<AggregateResult>(
    options: AggregateOptions<TEntity> & { groupBy?: undefined }
  ): Promise<AggregateResult>
  aggregate<AggregateResult>(
    options: AggregateOptions<TEntity>
  ): Promise<AggregateResult | AggregateResult[]>

  create(options: { data: Partial<TEntity> }): Promise<TEntity>
  create(options: { data: Partial<TEntity>[] }): Promise<TEntity[]>
  create(options: CreateOptions<TEntity>): Promise<TEntity[]> | Promise<TEntity>

  createOne(entitylike: { data: Partial<TEntity> }): Promise<TEntity>

  createMany(entitylike: { data: Partial<TEntity>[] }): Promise<TEntity[]>

  update(options: UpdateOptions<TEntity>): Promise<TEntity | TEntity[]>

  findOneAndUpdate(
    options: FindAndUpdateOptions<TEntity>
  ): Promise<TEntity | null>

  findOneAndDelete(
    where: WhereCondition<TEntity>
  ): Promise<AffectedRowsResult | null>

  delete(
    criteria: WhereCondition<TEtity> | WhereCondition<TEtity>[]
  ): Promise<AffectedRowsResult>

  increment(
    conditions: WhereCondition<TEntity>,
    propertyPath: string,
    value: number | string
  ): Promise<AffectedRowsResult>

  getCount(options: FindOptions<TEntity>): Promise<number>
}
```

## Creating ORM Adapters

To integrate a specific ORM (like TypeORM), we need to implement these abstractions as adapters.

### Implementing IBaseRepository for TypeORM

```ts
export class TypeOrmRepositoryAdapter<
  TEntity extends ObjectLiteral
> implements IBaseRepository<TEntity> {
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

### Implementing IBaseRepository for Prisma

```ts
export class PrismaRepositoryAdapter<
  TEntity extends LiteralObject
> implements IBaseRepository<TEntity> {
  protected readonly converter = new PrismaAggregateConverter()
  protected manager: PrismaManager
  protected delegate: PrismaModelDelegate<TEntity>
  protected selectorConfig?: ModelSelectorConfig

  constructor(
    private readonly model: string,
    prismaManager?: PrismaManager,
    selectors?: PrismaSelectorsMap
  ) {
    this.manager = prismaManager ?? PrismaManager.getInstance()
    this.selectorConfig = selectors?.get(this.model)
    // console.log('selectorConfig',)

    this.delegate = this.resolveDelegate(this.manager, this.model)
  }

  // IBaseRepository implementation
}
```
