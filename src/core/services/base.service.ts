import { AllService } from '../ports/allService'
import { BaseFilterParams, FilterParams } from '../../common/filter.params'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import AppError from '../../utils/error/AppError'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { FindOptionsBuilder } from '../builders/FindOptionsBuilder'
import { IBaseRepository } from '../ports/BaseRepository'
import { ObjectLiteral } from '../ports/Objectliteral'
import {
  FindOneOptions,
  FindOptions,
  OrderConfig,
  IncludeConfig,
  SelectConfig,
  WhereCondition
} from '../ports/RepositoryOptions'

export abstract class BaseService<
  TEntity extends ObjectLiteral
> implements AllService<TEntity> {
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
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    const orderBy: OrderConfig<TEntity> = {}
    if (sorting) orderBy[sorting.sortBy as keyof TEntity] = sorting.sortOrder

    const query = FindOptionsBuilder.create<TEntity>()
      .where(new QueriesFilter().giveWhere(filters || {}))
      .orderBy(orderBy)
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)

    return this.repository.findAndCount(query.build())
  }

  async findOneById(
    find: Omit<FindOneOptions<TEntity>, 'where'> & { id: string }
  ): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)

    return await this.findOneOrFail(find)
  }

  async findOneBySlug(
    find: Omit<FindOneOptions<TEntity>, 'where'> & { slug: string }
  ): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)

    return await this.findOneOrFail(find)
  }

  async findOneBy(find: FindOneOptions<TEntity>): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)

    return await this.findOneOrFail(find)
  }

  async findManyBy(find: FindOptions<TEntity>): Promise<TEntity[]> {
    if (find.include) find.include = this.applyUserSelection(find.include)

    return await this.repository.find(find)
  }

  async createOne(createItemDto: Partial<TEntity>): Promise<TEntity> {
    return await this.repository.createOne({ data: createItemDto })
  }

  async createMany(createItemsDto: Partial<TEntity>[]): Promise<TEntity[]> {
    return await this.repository.createMany({ data: createItemsDto })
  }

  async update({
    where,
    update
  }: {
    where: WhereCondition<TEntity>
    update: Partial<TEntity>
  }): Promise<TEntity> {
    // clean the updateItemDto from undefineds to protect our data
    for (const key in update) {
      if (update[key] === undefined) {
        delete update[key]
      }
    }

    const updatedItem = await this.repository.findOneAndUpdate({
      find: { where },
      update
    })

    if (!updatedItem)
      throw new AppError('لم يتم العثور على العنصر المراد تحديثه', 404)

    return updatedItem
  }

  // TODO: for clarity, use one object as an parameter instead of three.
  // Apply the same idea across all methods
  async findOneAndUpdate({
    find,
    update
  }: {
    find: FindOneOptions<TEntity>
    update: Partial<TEntity>
  }): Promise<TEntity> {
    if (find.include) {
      find.include = this.applyUserSelection(find.include)
    }

    // clean the updateItemDto of undefineds to protect our data
    for (const key in update) {
      if (update[key] === undefined) {
        delete update[key]
      }
    }

    const updatedItem = await this.repository.findOneAndUpdate({
      find,
      update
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

    // TODO: after moving increaseViews method to manga service and chapter service, remove this line
    this.increaseViews(item.id)
    return item
  }

  // TODO: move this method to manga service and chapter service, because not all entities have views property
  private async increaseViews(id: string): Promise<void> {
    if (this.table === 'manga' || this.table === 'chapter')
      await this.repository.increment({
        where: { id },
        propertyPath: 'views',
        value: 1
      })
  }

  // TODO: delete this method from docs as well
  private refactorFindOptions(
    where: WhereCondition<TEntity> | WhereCondition<TEntity>[],
    select?: SelectConfig<TEntity>,
    include?: IncludeConfig<TEntity>
  ): FindOptions<TEntity> {
    const query = FindOptionsBuilder.create<TEntity>().where(where)

    if (include) {
      query.include(this.applyUserSelection(include))
    }
    if (select) query.select(select)

    return query.build()
  }

  private applyUserSelection(
    include: IncludeConfig<TEntity>
  ): IncludeConfig<TEntity> {
    const relations: Record<string, unknown> = { ...include }
    for (const key of ['user', 'users']) {
      if (relations[key] === true) {
        relations[key] = { select: this.selectedUserProperties }
      }
    }
    return relations as IncludeConfig<TEntity>
  }
}
