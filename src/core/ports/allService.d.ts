import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { BaseFilterParams } from '../../common/filter.params'
import { RepositoryConfig } from './BaseRepository'

export interface IReadService<
  TEntity,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> {
  findAll(
    filters?: TFilterParams,
    pagination?: PaginationParams,
    sortation?: SortationParams
  ): Promise<[TEntity[], number]>

  findOneById(id: number, joinedTable?: string): Promise<TEntity>

  findOneBySlug(slug: string, joinedTable?: string): Promise<TEntity>

  findOneBy(
    where:
      | RepositoryConfig['whereOptions']
      | RepositoryConfig['whereOptions'][],
    joinedTable: string | null
  ): Promise<TEntity>

  findManyBy(
    where: RepositoryConfig['whereOptions'],
    joinedTable: string | null
  ): Promise<TEntity[]>
}

export interface IWriteService<TEntity> {
  createOne(createItemDto: RepositoryConfig['deepPartial']): Promise<TEntity>

  createMany(
    createItemDto: RepositoryConfig['deepPartial'][]
  ): Promise<TEntity[]>

  update(
    id: number,
    updateItemDto: RepositoryConfig['deepPartial']
  ): Promise<TEntity>

  findOneAndUpdate(
    where: RepositoryConfig['whereOptions'],
    updateItemDto: RepositoryConfig['deepPartial']
  ): Promise<TEntity>
}

export interface IDeleteService {
  deleteById(id: number): Promise<void>

  deleteBy(where: RepositoryConfig['whereOptions']): Promise<void>
}

export interface AllService<TEntity>
  extends IReadService<TEntity>,
    IWriteService<TEntity>,
    IDeleteService {}
