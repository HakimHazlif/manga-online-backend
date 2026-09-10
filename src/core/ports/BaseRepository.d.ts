import {
  AggregateResult,
  LiteralObject
} from '../../adapters/prisma/prisma.args'
import { PrismaGenericModel } from '../../adapters/prisma/prisma.models'
import { AggregateOptions } from './AggregateOptions'
import {
  CreateOptions,
  FindAndUpdateOptions,
  FindOptions,
  FindOptionsBuilder,
  SelectConfig,
  UpdateOptions,
  WhereCondition
} from './RepositoryOptions'

export type AffectedRowsResult = {
  affected: number
}

// export type TEntity = PrismaGenericModel

export interface IBaseRepository<TEntity> {
  REPOSITORY_ID?: symbol

  find(options?: FindOptions): Promise<TEntity[]>

  findAndCount(options?: FindOptions): Promise<[TEntity[], number]>

  findOne(options: FindOptions): Promise<TEntity | null>

  findOneBy(where: WhereCondition | WhereCondition[]): Promise<TEntity | null>

  findOneById(id: string | number | symbol): Promise<TEntity | null>

  // create(entityLike: Partial<TEntity>): Promise<TEntity>
  // create(entityLike: Partial<TEntity>[]): Promise<TEntity>[]
  aggregate(
    options: AggregateOptions & { groupBy: string | string[] }
  ): Promise<AggregateResult[]>
  aggregate(
    options: AggregateOptions & { groupBy?: undefined }
  ): Promise<AggregateResult>
  aggregate(
    options: AggregateOptions
  ): Promise<AggregateResult | AggregateResult[]>

  create(options: CreateOptions): Promise<TEntity[]> | Promise<TEntity>

  createOne(options: { data: Partial<TEntity> }): Promise<TEntity>

  createMany(options: { data: Partial<TEntity>[] }): Promise<TEntity[]>

  update(options: UpdateOptions): Promise<TEntity | TEntity[]>

  findOneAndUpdate(options: FindAndUpdateOptions): Promise<TEntity | null>

  findOneAndDelete(where: WhereCondition): Promise<AffectedRowsResult | null>

  delete(
    criteria: WhereCondition | WhereCondition[]
  ): Promise<AffectedRowsResult>

  increment(options: {
    where: WhereCondition
    propertyPath: string
    value: number | string
  }): Promise<AffectedRowsResult>

  getCount(options: FindOptions): Promise<number>
}
