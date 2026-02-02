import {
  FindOptions,
  FindOptionsBuilder,
  SelectConfig,
  WhereCondition
} from './findOptions'

export interface RepositoryConfig {
  findManyOptions: FindOptions
  findOneOptions: FindOptions
  whereOptions: WhereCondition
  deleteResult: any
  updateResult: any
  deepPartial: any
  objectId: any
  findOptionsSelect: SelectConfig
}

export interface IBaseRepository<TEntity, T extends RepositoryConfig> {
  createQueryBuilder: (alias?: string) => QueryBuilder<TEntity>

  find: (options?: T['findManyOptions']) => Promise<TEntity[]>

  findOne: (options: T['findOneOptions']) => Promise<TEntity | null>

  findOneBy: (
    where: T['whereOptions'] | T['whereOptions'][]
  ) => Promise<TEntity | null>

  create<E extends T['deepPartial'] | T['deepPartial'][]>(
    entityLike: E
  ): E extends T['deepPartial'][] ? TEntity[] : TEntity

  save<E extends TEntity | T['deepPartial'] | TEntity[] | T['deepPartial'][]>(
    entityLike: E
  ): E extends (TEntity | T['deepPartial'])[]
    ? Promise<TEntity[]>
    : Promise<TEntity>

  delete: (
    criteria:
      | string
      | number
      | string[]
      | T['whereOptions']
      | Date
      | T['whereOptions'][]
      | T['objectId']
      | number[]
      | Date[]
      | T['objectId'][]
  ) => Promise<T['deleteResult']>

  increment: (
    conditions: T['whereOptions'],
    propertyPath: string,
    value: number | string
  ) => Promise<T['updateResult']>
}
