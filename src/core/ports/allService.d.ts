import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { BaseFilterParams } from '../../common/filter.params'
import { WhereCondition } from './FindOptions'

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
    where: WhereCondition | WhereCondition[],
    joinedTable: string | null
  ): Promise<TEntity>

  findManyBy(
    where: WhereCondition,
    joinedTable: string | null
  ): Promise<TEntity[]>
}

export interface IWriteService<TEntity> {
  createOne(createItemDto: Partial<TEntity>): Promise<TEntity>

  createMany(createItemDto: Partial<TEntity>[]): Promise<TEntity[]>

  update(id: number, updateItemDto: Partial<TEntity>): Promise<TEntity>

  findOneAndUpdate(
    where: WhereCondition,
    updateItemDto: Partial<TEntity>
  ): Promise<TEntity>
}

export interface IDeleteService {
  deleteById(id: number): Promise<void>

  deleteBy(where: WhereCondition): Promise<void>
}

export interface AllService<TEntity>
  extends IReadService<TEntity>,
    IWriteService<TEntity>,
    IDeleteService {}
