import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { BaseFilterParams, FilterParams } from '../../common/filter.params'
import { WhereCondition } from './RepositoryOptions'

export interface IReadService<TEntity> {
  findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]>

  findOneById(id: string, ...joinedTable: string[]): Promise<TEntity>

  findOneBySlug(slug: string, ...joinedTable: string[]): Promise<TEntity>

  findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[],
    ...joinedTable: string[]
  ): Promise<TEntity>

  findManyBy(
    where: WhereCondition<TEntity>,
    ...joinedTable: string[]
  ): Promise<TEntity[]>
}

export interface IWriteService<TEntity> {
  createOne(createItemDto: Partial<TEntity>): Promise<TEntity>

  createMany(createItemDto: Partial<TEntity>[]): Promise<TEntity[]>

  update(id: string, updateItemDto: Partial<TEntity>): Promise<TEntity>

  findOneAndUpdate(
    where: WhereCondition<TEntity>,
    updateItemDto: Partial<TEntity>
  ): Promise<TEntity>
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
