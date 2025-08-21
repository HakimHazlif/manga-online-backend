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

export abstract class BaseService<
  TEntity extends { id: number } & ObjectLiteral,
  TFilterParams extends object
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
    Object.entries(filters).forEach(([key, value]) => {
      const match = key.match(/^([^\[]+)\[([^\]]+)\]$/) // from query like name[ne], releaseDate=[gte]2010

      const realKey = match ? match[1] : key
      const op = match ? this.operatorsMap.get(match[2]) : '='

      if (op === 'IN') {
        query.andWhere(`${this.table}.${realKey} ${op} (:...${realKey})`, {
          [realKey]: value.split(',')
        })
      } else if (op === 'LIKE') {
        query.andWhere(`${this.table}.${realKey} ${op} :${realKey}`, {
          [realKey]: `%${value}%`
        })
      } else {
        query.andWhere(`${this.table}.${realKey} ${op} :${realKey}`, {
          [realKey]: value
        })
      }
    })

    // search
    if (
      (search?.trim() && this.table === 'manga') ||
      (search?.trim() && this.table === 'chapter')
    ) {
      query.andWhere(
        `${this.table}.name LIKE :search ${
          this.table === 'manga'
            ? `OR ${this.table}.otherNames LIKE :search`
            : ''
        }`,
        { search: `%${search}%` }
      )
    }

    // orderBy
    query.orderBy(`${this.table}.${sortation.sortBy}`, sortation.sortOrder)

    // pagination
    query.skip(pagination.offset).take(pagination.limit)

    return query.getManyAndCount() as Promise<[TEntity[], number]>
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
