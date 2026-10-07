import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { BaseFilterParams, FilterParams } from '../../common/filter.params'
import {
  FindOneOptions,
  FindOptions,
  RelationConfig,
  WhereCondition
} from './RepositoryOptions'

export interface IReadService<TEntity> {
  findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]>

  findOneById(
    findOptions: Omit<FindOneOptions<TEntity>, 'where'> & { id: string }
  ): Promise<TEntity>

  findOneBySlug(
    findOptions: Omit<FindOneOptions<TEntity>, 'where'> & { slug: string }
  ): Promise<TEntity>

  findOneBy(find: FindOneOptions<TEntity>): Promise<TEntity>

  findManyBy(find: FindOptions<TEntity>): Promise<TEntity[]>
}

export interface IWriteService<TEntity> {
  createOne(createItemDto: Partial<TEntity>): Promise<TEntity>

  createMany(createItemDto: Partial<TEntity>[]): Promise<TEntity[]>

  update(updateOptions: {
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[]
    update: Partial<TEntity>
  }): Promise<TEntity>

  findOneAndUpdate(updateOptions: {
    find: FindOneOptions<TEntity>
    update: Partial<TEntity>
  }): Promise<TEntity>
}

export interface IDeleteService<TEntity> {
  deleteById(id: string): Promise<void>

  deleteBy(where: WhereCondition<TEntity>): Promise<void>
}

export interface AllService<TEntity>
  extends
    IReadService<TEntity>,
    IWriteService<TEntity>,
    IDeleteService<TEntity> {}
