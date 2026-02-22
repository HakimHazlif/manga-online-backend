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

  findAndCount(options?: FindOptions): Promise<[TEntity[], number]>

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
    findOptions: FindOptions,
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

  getCount(options: FindOptions): Promise<number>
}
