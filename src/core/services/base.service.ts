import { AllService } from '../ports/allService'
import { BaseFilterParams } from '../../common/filter.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import AppError from '../../utils/error/AppError'
import { Filter } from '../../utils/filter.class'
import { FindOptionsBuilder } from '../builders/FindOptionsBuilder'
import { IBaseRepository, RepositoryConfig } from '../ports/BaseRepository'
import { ObjectLiteral } from '../ports/Objectliteral'

export abstract class BaseService<
  TEntity extends ObjectLiteral,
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
    protected readonly repository: IBaseRepository<TEntity, RepositoryConfig>,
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

    return await query.getManyAndCount()
  }

  async findOneById(id: number, ...joinedTables: string[]): Promise<TEntity> {
    let options = this.refactorWhereOptions({ id }, joinedTables)

    return await this.findOneOrFail(options)
  }

  async findOneBySlug(
    slug: string,
    ...joinedTables: string[]
  ): Promise<TEntity> {
    let options = this.refactorWhereOptions(
      { slug } as unknown as RepositoryConfig['whereOptions'],
      joinedTables
    )

    return await this.findOneOrFail(options)
  }

  async findOneBy(
    where:
      | RepositoryConfig['whereOptions']
      | RepositoryConfig['whereOptions'][],
    ...joinedTables: string[]
  ): Promise<TEntity> {
    const options = this.refactorWhereOptions(where, joinedTables)

    const item = await this.findOneOrFail(options)

    return item
  }

  async findManyBy(
    where: RepositoryConfig['whereOptions'],
    ...joinedTables: string[]
  ): Promise<TEntity[]> {
    const options = this.refactorWhereOptions(where, joinedTables)

    const item = await this.repository.find(options)

    return item
  }

  async createOne(
    createItemDto: RepositoryConfig['deepPartial']
  ): Promise<TEntity> {
    const newItem = this.repository.create(createItemDto)

    return (await this.repository.save(newItem)) as TEntity
  }

  async createMany(
    createItemsDto: RepositoryConfig['deepPartial'][]
  ): Promise<TEntity[]> {
    const newItems = this.repository.create(createItemsDto)

    return await this.repository.save(newItems)
  }

  async update(
    id: number,
    updateItemDto: RepositoryConfig['deepPartial']
  ): Promise<TEntity> {
    const oldItem = await this.findOneOrFail({
      where: { id }
    } as RepositoryConfig['findOneOptions'])

    // clean the updateItemDto of undefineds to protect our data
    for (const key in updateItemDto) {
      if (updateItemDto[key] === undefined) {
        delete updateItemDto[key]
      }
    }

    const item = Object.assign(oldItem, updateItemDto)

    const updatedItem = await this.repository.save(item) // that doesn't prevent to change unwanted fields, regardless that could create other item/update unwanted item if you pass new ID/past ID
    return updatedItem as TEntity
  }

  async findOneAndUpdate(
    where: RepositoryConfig['whereOptions'],
    updateItemDto: RepositoryConfig['deepPartial'],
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
    return updatedItem as TEntity
  }

  async deleteById(id: number): Promise<void> {
    // await this.findOneOrFail({
    //   where: {id}
    // })

    await this.repository.delete(id)
  }

  async deleteBy(where: RepositoryConfig['whereOptions']) {
    await this.findOneOrFail({ where })

    await this.repository.delete(where)
  }

  protected async findOneOrFail(
    where: RepositoryConfig['findOneOptions']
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
        { id } as RepositoryConfig['whereOptions'],
        'views',
        1
      )
  }

  private refactorWhereOptions(
    where:
      | RepositoryConfig['whereOptions']
      | RepositoryConfig['whereOptions'][],
    joinedTables: string[]
  ): RepositoryConfig['findOneOptions'] {
    // const whereOptions = {
    //   where,
    //   relations: joinedTables.length ? joinedTables : []
    // } as RepositoryConfig['findOneOptions']

    const whereOptions = FindOptionsBuilder.create()
      .where(where)
      .relations(
        joinedTables.reduce((map, table) => {
          if (table)
            return {
              ...map,
              [table]: true
            }

          return map
        }, {})
      )

    if (joinedTables.includes('user')) {
      whereOptions.select({
        user: this.selectedUserProperties
      })

      // whereOptions.select = {
      //   ...whereOptions.select,
      //   user: this.selectedUserProperties
      // } as RepositoryConfig['findOptionsSelect']
    } else if (joinedTables.includes('users')) {
      whereOptions.select({
        users: this.selectedUserProperties
      })
      // whereOptions.select = {
      //   ...whereOptions.select,
      //   users: this.selectedUserProperties
      // } as RepositoryConfig['findOptionsSelect']
    }

    return whereOptions.build()
  }
}
