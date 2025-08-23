import { DeepPartial, FindOptionsWhere } from 'typeorm'
import { TFilterParams } from './filter.params'
import { PaginationParams } from './pagination.params'
import { SortationParams } from './sortation.params'

export interface AllService<TEntity> {
  findAll(
    filters?: TFilterParams,
    pagination?: PaginationParams,
    sortation?: SortationParams
  ): Promise<[TEntity[], number]>

  findOneById(id: number, joinedTable?: string): Promise<TEntity>

  findOneBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null
  ): Promise<TEntity>

  findManyBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null
  ): Promise<TEntity[]>

  createOne(createItemDto: DeepPartial<TEntity>): Promise<TEntity>

  // createMany(createItemDto: DeepPartial<TEntity[]>): Promise<TEntity[]>

  update(id: number, updateItemDto: DeepPartial<TEntity>): Promise<TEntity>

  deleteById(id: number): Promise<void>

  deleteBy(where: FindOptionsWhere<TEntity>): Promise<void>
}
