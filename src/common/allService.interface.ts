import { DeepPartial, FindOneOptions, FindOptionsWhere } from 'typeorm'
import { PaginationParams } from './pagination.params'
import { SortationParams } from './sortation.params'
import { BaseFilterParams } from './filter.params'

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
    where: FindOptionsWhere<TEntity> | FindOptionsWhere<TEntity>[],
    joinedTable: string | null
  ): Promise<TEntity>

  findManyBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null
  ): Promise<TEntity[]>
}

export interface IWriteService<TEntity> {
  createOne(createItemDto: DeepPartial<TEntity>): Promise<TEntity>

  createMany(createItemDto: DeepPartial<TEntity>[]): Promise<TEntity[]>

  update(id: number, updateItemDto: DeepPartial<TEntity>): Promise<TEntity>

  findOneAndUpdate(
    where: FindOptionsWhere<TEntity>,
    updateItemDto: DeepPartial<TEntity>
  ): Promise<TEntity>
}

export interface IDeleteService<TEntity> {
  deleteById(id: number): Promise<void>

  deleteBy(where: FindOptionsWhere<TEntity>): Promise<void>
}

export interface AllService<TEntity>
  extends IReadService<TEntity>,
    IWriteService<TEntity>,
    IDeleteService<TEntity> {}
