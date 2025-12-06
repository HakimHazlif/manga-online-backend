import {
  DeepPartial,
  FindOneOptions,
  FindOptionsSelect,
  FindOptionsSelectProperty,
  FindOptionsWhere,
  ObjectLiteral,
  Repository,
  SelectQueryBuilder
} from 'typeorm'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppError from '../utils/appError.class'
import { Filter } from '../utils/filter.class'
import { BaseFilterParams } from '../common/filter.params'
import { AllService } from '../common/allService.interface'

export abstract class BaseService<
  TEntity extends { id: number } & ObjectLiteral,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> implements AllService<TEntity>
{
  protected selectedUserProperties = {
    id: true,
    username: true,
    avatar: true,
    providerId: true
  }

  constructor(
    protected repository: Repository<TEntity>,
    public table: string
  ) {}

  async findAll(
    filters?: TFilterParams,
    pagination?: PaginationParams,
    sortation?: SortationParams
  ): Promise<[TEntity[], number]> {
    const query = this.repository.createQueryBuilder(this.table)

    // addWhere for each filter
    if (filters) {
      const filterCluase = new Filter(this.table, filters).giveWhereClause()
      filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))
    }

    // orderBy
    if (sortation)
      query.orderBy(`${this.table}.${sortation.sortBy}`, sortation.sortOrder)

    // pagination
    if (pagination) query.skip(pagination.offset).take(pagination.limit)

    return query.getManyAndCount()
  }

  async findOneById(
    id: number,
    joinedTable: string | null = null
  ): Promise<TEntity> {
    const options = {
      where: { id } as FindOptionsWhere<TEntity>,
      relations: joinedTable ? [joinedTable] : []
    } as FindOneOptions<TEntity>

    if (joinedTable === 'user' || joinedTable === 'users') {
      options.select = {
        [joinedTable]: this.selectedUserProperties
      } as FindOptionsSelect<TEntity>
    }

    const item = await this.findOneOrFail(options)

    return item
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity>,
    ...joinedTables: string[]
  ): Promise<TEntity> {
    const options = {
      where,
      relations: joinedTables.length ? joinedTables : []
    } as FindOneOptions<TEntity>

    if (joinedTables?.includes('user')) {
      options.select = {
        user: this.selectedUserProperties
      } as unknown as FindOptionsSelect<TEntity>
    }
    if (joinedTables?.includes('users')) {
      options.select = {
        users: this.selectedUserProperties
      } as unknown as FindOptionsSelect<TEntity>
    }

    const item = await this.findOneOrFail(options)

    return item
  }

  async findManyBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null = null
  ): Promise<TEntity[]> {
    const options = {
      where,
      relations: joinedTable ? [joinedTable] : []
    } as FindOneOptions<TEntity>

    if (joinedTable === 'user' || joinedTable === 'users') {
      options.select = {
        [joinedTable]: this.selectedUserProperties
      } as FindOptionsSelect<TEntity>
    }

    const item = await this.repository.find(options)

    return item
  }

  async createOne(createItemDto: DeepPartial<TEntity>): Promise<TEntity> {
    const newItem = this.repository.create(createItemDto)

    return await this.repository.save(newItem)
  }

  async createMany(createItemDto: DeepPartial<TEntity>[]): Promise<TEntity[]> {
    const newItem = this.repository.create(createItemDto)

    return await this.repository.save(newItem)
  }

  async update(
    id: number,
    updateItemDto: DeepPartial<TEntity>
  ): Promise<TEntity> {
    const oldItem = await this.findOneOrFail({
      where: { id }
    } as FindOneOptions<TEntity>)

    // clean the updateItemDto of undefineds to protect our data
    for (const key in updateItemDto) {
      if (updateItemDto[key] === undefined) {
        delete updateItemDto[key]
      }
    }

    const item = Object.assign(oldItem, updateItemDto)

    const updatedItem = await this.repository.save(item) // that doesn't prevent to change unwanted fields, regardless that could create other item/update unwanted item if you pass new ID/past ID
    return updatedItem
  }

  async findOneAndUpdate(
    where: FindOptionsWhere<TEntity>,
    updateItemDto: DeepPartial<TEntity>,
    joinedTable: string | null = null
  ): Promise<TEntity> {
    const options = {
      ...where,
      relations: joinedTable ? [joinedTable] : []
    } as FindOneOptions<TEntity>

    if (joinedTable === 'user' || joinedTable === 'users') {
      options.select = {
        [joinedTable]: this.selectedUserProperties
      } as FindOptionsSelect<TEntity>
    }

    const oldItem = await this.findOneOrFail(options)

    // clean the updateItemDto of undefineds to protect our data
    for (const key in updateItemDto) {
      if (updateItemDto[key] === undefined) {
        delete updateItemDto[key]
      }
    }

    const item = Object.assign(oldItem, updateItemDto)

    const updatedItem = await this.repository.save(item) // that doesn't prevent to change unwanted fields, regardless that could create other item/update unwanted item if you pass new ID/past ID
    return updatedItem
  }

  async deleteById(id: number): Promise<void> {
    // await this.findOneOrFail({
    //   where: {id}
    // })

    await this.repository.delete(id)
  }

  async deleteBy(where: FindOptionsWhere<TEntity>) {
    await this.findOneOrFail({ where })

    await this.repository.delete(where)
  }

  protected async findOneOrFail(
    where: FindOneOptions<TEntity>
  ): Promise<TEntity> {
    const item = await this.repository.findOne(where)

    if (!item)
      throw new AppError(
        `لم يتم العثور على ${this.table.endsWith('s') ? this.table.slice(0, -1) : this.table}. تأكد من أنك تمرر params صالحة`,
        404
      )

    this.increaseViews(item.id)
    return item
  }

  private async increaseViews(id: number): Promise<void> {
    if (this.table === 'manga' || this.table === 'chapter')
      await this.repository.increment(
        { id } as FindOptionsWhere<TEntity>,
        'views',
        1
      )
  }
}
