import {
  DeepPartial,
  EntityTarget,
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
import AppDataSource from '../config/db'

export abstract class BaseService<
  TEntity extends { id: number } & ObjectLiteral,
  TFilterParams extends BaseFilterParams = BaseFilterParams
> implements AllService<TEntity>
{
  protected repository: Repository<TEntity>
  protected selectedUserProperties = {
    id: true,
    username: true,
    avatar: true,
    providerId: true
  }

  constructor(
    protected entity: EntityTarget<TEntity>,
    public table: string
  ) {
    this.repository = AppDataSource.getRepository(entity)
  }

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

  async findOneById(id: number, ...joinedTables: string[]): Promise<TEntity> {
    let options = this.refactorWhereOptions(
      { id } as FindOptionsWhere<TEntity>,
      joinedTables
    )

    return await this.findOneOrFail(options)
  }

  async findOneBySlug(
    slug: string,
    ...joinedTables: string[]
  ): Promise<TEntity> {
    let options = this.refactorWhereOptions(
      { slug } as unknown as FindOptionsWhere<TEntity>,
      joinedTables
    )

    return await this.findOneOrFail(options)
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity> | FindOptionsWhere<TEntity>[],
    ...joinedTables: string[]
  ): Promise<TEntity> {
    const options = this.refactorWhereOptions(where, joinedTables)

    const item = await this.findOneOrFail(options)

    return item
  }

  async findManyBy(
    where: FindOptionsWhere<TEntity>,
    ...joinedTables: string[]
  ): Promise<TEntity[]> {
    const options = this.refactorWhereOptions(where, joinedTables)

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
    ...joinedTables: string[]
  ): Promise<TEntity> {
    const options = this.refactorWhereOptions(where, joinedTables)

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

  private refactorWhereOptions(
    where: FindOptionsWhere<TEntity> | FindOptionsWhere<TEntity>[],
    joinedTables: string[]
  ): FindOneOptions<TEntity> {
    const whereOptions = {
      where,
      relations: joinedTables.length ? joinedTables : []
    } as FindOneOptions<TEntity>

    if (joinedTables.includes('user')) {
      whereOptions.select = {
        ...whereOptions.select,
        user: this.selectedUserProperties
      } as FindOptionsSelect<TEntity>
    } else if (joinedTables.includes('users')) {
      whereOptions.select = {
        ...whereOptions.select,
        users: this.selectedUserProperties
      } as FindOptionsSelect<TEntity>
    }

    return whereOptions
  }
}
