import { AllService } from '../ports/allService'
import { BaseFilterParams, FilterParams } from '../../common/filter.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import AppError from '../../utils/error/AppError'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { FindOptionsBuilder } from '../builders/FindOptionsBuilder'
import { IBaseRepository } from '../ports/BaseRepository'
import { ObjectLiteral } from '../ports/Objectliteral'
import { FindOptions, WhereCondition } from '../ports/RepositoryOptions'

export abstract class BaseService<TEntity extends ObjectLiteral>
  implements AllService<TEntity>
{
  protected selectedUserProperties = {
    id: true,
    username: true,
    avatar: true,
    providerId: true
  }

  constructor(
    protected readonly repository: IBaseRepository<TEntity>,
    public table: string
  ) {}

  async findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams
  ): Promise<[TEntity[], number]> {
    const query = FindOptionsBuilder.create()
      .where(new QueriesFilter().giveWhere(filters || {}))
      .orderBy(
        sorting
          ? {
              [sorting.sortBy]: sorting.sortOrder
            }
          : {}
      )
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return this.repository.findAndCount(query.build())
  }

  async findOneById(id: string, ...joinedTables: string[]): Promise<TEntity> {
    let options = this.refactorFindOptions({ id }, joinedTables)

    return await this.findOneOrFail(options)
  }

  async findOneBySlug(
    slug: string,
    ...joinedTables: string[]
  ): Promise<TEntity> {
    let options = this.refactorFindOptions({ slug }, joinedTables)

    return await this.findOneOrFail(options)
  }

  async findOneBy(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[],
    ...joinedTables: string[]
  ): Promise<TEntity> {
    const options = this.refactorFindOptions(where, joinedTables)

    const item = await this.findOneOrFail(options)

    return item
  }

  async findManyBy(
    where: WhereCondition<TEntity>,
    ...joinedTables: string[]
  ): Promise<TEntity[]> {
    const options = this.refactorFindOptions(where, joinedTables)

    const item = await this.repository.find(options)

    return item
  }

  async createOne(createItemDto: Partial<TEntity>): Promise<TEntity> {
    return await this.repository.createOne({ data: createItemDto })
  }

  async createMany(createItemsDto: Partial<TEntity>[]): Promise<TEntity[]> {
    return await this.repository.createMany({ data: createItemsDto })
  }

  async update(id: string, updateItemDto: Partial<TEntity>): Promise<TEntity> {
    // clean the updateItemDto from undefineds to protect our data
    for (const key in updateItemDto) {
      if (updateItemDto[key] === undefined) {
        delete updateItemDto[key]
      }
    }

    const updatedItem = await this.repository.findOneAndUpdate({
      findOptions: FindOptionsBuilder.create<TEntity>().where({ id }).build(),
      data: updateItemDto
    }) // that doesn't prevent to change unwanted fields, regardless that could create other item/update unwanted item if you pass new ID/past ID
    return updatedItem as TEntity
  }

  // Task: for clarity, use one object as an parameter instead of three.
  // Apply the same idea across all methods
  async findOneAndUpdate(
    where: WhereCondition<TEntity>,
    updateItemDto: Partial<TEntity>,
    ...joinedTables: string[]
  ): Promise<TEntity> {
    const options = this.refactorFindOptions(where, joinedTables)

    // clean the updateItemDto of undefineds to protect our data
    for (const key in updateItemDto) {
      if (updateItemDto[key] === undefined) {
        delete updateItemDto[key]
      }
    }

    const updatedItem = await this.repository.findOneAndUpdate({
      findOptions: options,
      data: updateItemDto
    }) // that doesn't prevent to change unwanted fields, regardless that could create other item/update unwanted item if you pass new ID/past ID
    return updatedItem as TEntity
  }

  async deleteById(id: string): Promise<void> {
    // await this.findOneOrFail({
    //   where: {id}
    // })

    await this.repository.delete({ id })
  }

  async deleteBy(where: WhereCondition<TEntity>) {
    await this.findOneOrFail({ where })

    await this.repository.delete(where)
  }

  protected async findOneOrFail(where: FindOptions<TEntity>): Promise<TEntity> {
    const item = await this.repository.findOne(where)

    if (!item)
      throw new AppError(
        `لم يتم العثور على ${this.table.endsWith('s') ? this.table.slice(0, -1) : this.table}. تأكد من أنك تمرر params صالحة`,
        404
      )

    // Task: after moving increaseViews method to manga service and chapter service, remove this line
    this.increaseViews(item.id)
    return item
  }

  // Task: move this method to manga service and chapter service, because not all entities have views property
  private async increaseViews(id: number): Promise<void> {
    if (this.table === 'manga' || this.table === 'chapter')
      await this.repository.increment({
        where: { id },
        propertyPath: 'views',
        value: 1
      })
  }

  private refactorFindOptions(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[],
    joinedTables: string[]
  ): FindOptions<TEntity> {
    // const whereOptions = {
    //   where,
    //   relations: joinedTables.length ? joinedTables : []
    // } as FindOptions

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
      // } as SelectConfig
    } else if (joinedTables.includes('users')) {
      whereOptions.select({
        users: this.selectedUserProperties
      })
      // whereOptions.select = {
      //   ...whereOptions.select,
      //   users: this.selectedUserProperties
      // } as SelectConfig
    }

    return whereOptions.build()
  }
}
