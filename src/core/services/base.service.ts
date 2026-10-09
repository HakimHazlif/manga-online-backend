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
import { IUser } from '../../features/user/user.interface'
import { CACHE_DISABLED, CachePolicy } from '../cache/cachePolicy'
import { cacheService } from '../../config/cache'
import { CacheService } from '../cache/cache.service'

export abstract class BaseService<
  TEntity extends ObjectLiteral
> implements AllService<TEntity> {
  protected selectedUserProperties: SelectConfig<IUser> = {
    id: true,
    username: true,
    avatar: true,
    providerId: true
  }

  /**
   * Caching rules of this service. OFF by default: a feature service opts in
   * (see cachePolicy), and only for public, read-heavy data.
   */
  protected readonly cachePolicy: CachePolicy = CACHE_DISABLED

  /** A field, so a unit test can replace it. */
  protected readonly cache: CacheService = cacheService

  constructor(
    protected readonly repository: IBaseRepository<TEntity>,
    protected readonly defaultModelSelection: SelectConfig<TEntity>,
    public table: string
  ) {}

  private buildFindAllOptions(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): FindOptions<TEntity> {
    const orderBy: OrderConfig<TEntity> = {}
    if (sorting) orderBy[sorting.sortBy as keyof TEntity] = sorting.sortOrder

    return FindOptionsBuilder.create<TEntity>()
      .where(new QueriesFilter().giveWhere(filters || {}))
      .select(this.defaultModelSelection)
      .orderBy(orderBy)
      .skip(pagination?.offset ?? 0)
      .take(pagination?.limit ?? 20)
      .build()
  }

  async findAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    const options = this.buildFindAllOptions(filters, pagination, sorting)
    return this.repository.findAndCount(options)
  }

  async readAll(
    filters?: FilterParams<TEntity>,
    pagination?: PaginationParams,
    sorting?: SortingParams<TEntity>
  ): Promise<[TEntity[], number]> {
    const options = this.buildFindAllOptions(filters, pagination, sorting)

    return this.cached('list', options, () =>
      this.repository.findAndCount(options)
    )
  }

  async findOneById(
    id: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)
    const findOptions: FindOneOptions<TEntity> = { where: { id }, ...find }

    return await this.findOneOrFail(findOptions)
  }

  async readOneById(
    id: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)
    const options: FindOneOptions<TEntity> = { where: { id }, ...find }

    return await this.cached('one', options, () => this.findOneOrFail(options))
  }

  async findOneBySlug(
    slug: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)
    const findOptions: FindOneOptions<TEntity> = { where: { slug }, ...find }

    return await this.findOneOrFail(findOptions)
  }

  async readOneBySlug(
    slug: string,
    find: Omit<FindOneOptions<TEntity>, 'where'>
  ): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)
    const options: FindOneOptions<TEntity> = { where: { slug }, ...find }

    return await this.cached('one', options, () => this.findOneOrFail(options))
  }

  async findOneBy(find: FindOneOptions<TEntity>): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)

    return await this.findOneOrFail(find)
  }

  async readOneBy(find: FindOneOptions<TEntity>): Promise<TEntity> {
    if (find.include) find.include = this.applyUserSelection(find.include)

    return await this.cached('one', find, () => this.findOneOrFail(find))
  }

  async findManyBy(find: FindOptions<TEntity>): Promise<TEntity[]> {
    if (find.include) find.include = this.applyUserSelection(find.include)
    if (!find.select) find.select = this.defaultModelSelection

    return await this.repository.find(find)
  }

  async readManyBy(find: FindOptions<TEntity>): Promise<TEntity[]> {
    if (find.include) find.include = this.applyUserSelection(find.include)
    if (!find.select) find.select = this.defaultModelSelection

    return await this.cached('list', find, () => this.repository.find(find))
  }

  async createOne(createItemDto: Partial<TEntity>): Promise<TEntity> {
    const item = await this.repository.createOne({ data: createItemDto })

    await this.invalidateCache()
    return item
  }

  async createMany(createItemsDto: Partial<TEntity>[]): Promise<TEntity[]> {
    const items = await this.repository.createMany({ data: createItemsDto })

    await this.invalidateCache()
    return items
  }

  async update({
    where,
    update
  }: {
    where: WhereCondition<TEntity>
    update: Partial<TEntity>
  }): Promise<TEntity> {
    // clean the updateItemDto from undefineds to protect our data
    this.removeUndefined(update)

    const updatedItem = await this.repository.findOneAndUpdate({
      find: { where, select: this.defaultModelSelection },
      update
    })

    if (!updatedItem)
      throw new AppError('لم يتم العثور على العنصر المراد تحديثه', 404)

    this.invalidateCache()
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
    if (find.include) find.include = this.applyUserSelection(find.include)
    if (!find.select) find.select = this.defaultModelSelection

    this.removeUndefined(update)

    const updatedItem = await this.repository.findOneAndUpdate({
      find,
      update
    })

    if (!updatedItem)
      throw new AppError('لم يتم العثور على العنصر المراد تحديثه', 404)

    this.invalidateCache()
    return updatedItem
  }

  async deleteById(id: string): Promise<void> {
    await this.findOneOrFail({
      where: { id }
    })

    await this.repository.delete({ id })
    await this.invalidateCache()
  }

  async deleteBy(where: WhereCondition<TEntity>): Promise<void> {
    await this.findOneOrFail({ where })

    await this.repository.delete(where)
    await this.invalidateCache()
  }

  protected async findOneOrFail(find: FindOptions<TEntity>): Promise<TEntity> {
    if (!find.select) find.select = this.defaultModelSelection

    const item = await this.repository.findOne(find)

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

  private removeUndefined(update: Partial<TEntity>): void {
    // clean the update object of undefineds to protect our data
    for (const key in update) {
      if (update[key] === undefined) {
        delete update[key]
      }
    }
  }

  protected cached<T>(
    kind: 'one' | 'list',
    params: unknown,
    loader: () => Promise<T>
  ): Promise<T> {
    const policy = this.cachePolicy

    if (!policy.enabled) return loader()

    return this.cache.remember(
      {
        table: this.table,
        dependsOn: policy.dependsOn,
        kind,
        params,
        ttl: kind === 'list' ? policy.listTtl : policy.oneTtl
      },
      loader
    )
  }

  /**
   * Marks the cached reads of this table as stale. Call it from any
   * feature-specific method that writes to the repository directly.
   */
  protected async invalidateCache(): Promise<void> {
    await this.cache.invalidate(this.table)
  }
}
