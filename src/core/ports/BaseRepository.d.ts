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

  find(options?: FindOptions<TEntity>): Promise<TEntity[]>

  findAndCount(options?: FindOptions<TEntity>): Promise<[TEntity[], number]>

  findOne(options: FindOptions<TEntity>): Promise<TEntity | null>

  findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<TEntity | null>

  findOneById(id: string | number | symbol): Promise<TEntity | null>

  // create(entityLike: Partial<TEntity>): Promise<TEntity>
  // create(entityLike: Partial<TEntity>[]): Promise<TEntity>[]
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

  createOne(options: { data: Partial<TEntity> }): Promise<TEntity>

  createMany(options: { data: Partial<TEntity>[] }): Promise<TEntity[]>

  update(options: UpdateOptions<TEntity>): Promise<TEntity | TEntity[]>

  findOneAndUpdate(
    options: FindAndUpdateOptions<TEntity>
  ): Promise<TEntity | null>

  findOneAndDelete(
    where: WhereCondition<TEntity>
  ): Promise<AffectedRowsResult | null>

  delete(
    criteria: WhereCondition<TEntity> | WhereCondition<TEntity>[]
  ): Promise<AffectedRowsResult>

  increment(options: {
    where: WhereCondition<TEntity>
    propertyPath: string
    value: number | string
  }): Promise<AffectedRowsResult>

  getCount(options: FindOptions<TEntity>): Promise<number>
}
