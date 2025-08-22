import {
  DeepPartial,
  EntityTarget,
  FindOneOptions,
  FindOptionsWhere,
  ObjectLiteral,
  Repository,
  WhereExpressionBuilder
} from 'typeorm'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppDataSource from '../config/db'
import AppError from '../utils/appError.class'
import {
  InClause,
  LikeClause,
  SearchClause,
  WhereClause
} from '../utils/clause.class'
import { Filter, filterQuery } from '../utils/filter.class'

export abstract class BaseService<
  TEntity extends { id: number } & ObjectLiteral,
  TFilterParams extends Object
> {
  protected repository: Repository<TEntity>
  public operatorsMap = new Map(
    Object.entries({
      eq: '=',
      ne: '!=',
      lt: '<',
      lte: '<=',
      gt: '>',
      gte: '>=',
      contains: 'LIKE',
      in: 'IN'
    })
  )
  private readonly squareBracketsRegex = /^([^\[]+)\[([^\]]+)\]$/

  constructor(
    entity: { new (): TEntity },
    public table: string
  ) {
    this.repository = AppDataSource.getRepository(entity)
  }

  async findAll(
    filters: TFilterParams,
    pagination: PaginationParams,
    sortation: SortationParams,
    search: string | null = null
  ): Promise<[TEntity[], number]> {
    const query = this.repository.createQueryBuilder(this.table)

    // addWhere for each filter
    const filterCluase = new Filter(this.table, filters).giveWhereClause()
    filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))

    // search
    if (
      (search?.trim() && this.table === 'manga') ||
      (search?.trim() && this.table === 'chapter')
    ) {
      const searchClause = new SearchClause(
        this.table,
        search
      ).giveWhereClause()
      query.andWhere(searchClause.andWhere, searchClause.value)
    }

    // orderBy
    query.orderBy(`${this.table}.${sortation.sortBy}`, sortation.sortOrder)

    // pagination
    query.skip(pagination.offset).take(pagination.limit)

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

    const item = await this.findOneOrFail(options)

    return item
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null = null
  ): Promise<TEntity> {
    const options = {
      where,
      relations: joinedTable ? [joinedTable] : []
    } as FindOneOptions<TEntity>

    const item = await this.findOneOrFail(options)

    return item
  }

  async createOne(createItemDto: DeepPartial<TEntity>): Promise<TEntity> {
    const newItem = this.repository.create(createItemDto)

    return await this.repository.save(newItem)
  }

  // I'm still not sure to add method for createMany, because I must to refactor sanitizeBodyFields middleware to sanitize objects through array as well

  async update(
    id: number,
    updateItemDto: DeepPartial<TEntity>
  ): Promise<TEntity> {
    const oldItem = await this.findOneOrFail({
      where: { id }
    } as FindOneOptions<TEntity>)

    const item = Object.assign(oldItem, updateItemDto)
    return await this.repository.save(item) // that doesn't prevent to change unwanted fields, regardless that could create other item/update unwanted item if you pass new ID/past ID
  }

  async deleteOne(id: number): Promise<void> {
    await this.repository.delete(id)
  }

  private async findOneOrFail(
    where: FindOneOptions<TEntity>
  ): Promise<TEntity> {
    const item = await this.repository.findOne(where)

    if (!item)
      throw new AppError(
        `${this.table.endsWith('s') ? this.table.slice(0, -1) : this.table} not found. Make sure you pass a correct params`,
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
