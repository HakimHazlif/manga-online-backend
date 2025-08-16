import {
  DeepPartial,
  EntityTarget,
  FindOneOptions,
  FindOptionsWhere,
  ObjectLiteral,
  Repository
} from 'typeorm'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppDataSource from '../config/db'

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

    // excludes search and sort params from filters
    const filtersQuery = { ...filters }

    // addWhere for each filter
    Object.entries(filtersQuery).forEach(([key, value]) => {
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
  ): Promise<TEntity | null> {
    const options = {
      where: { id } as FindOptionsWhere<TEntity>,
      relations: joinedTable ? [joinedTable] : []
    }

    const item = await this.repository.findOne(options)

    if (!item) return null

    if (this.table === 'manga' || this.table === 'chapter')
      await this.repository.increment(
        { id } as FindOptionsWhere<TEntity>,
        'views',
        1
      )

    return item
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null = null
  ): Promise<TEntity | null> {
    const options = {
      where,
      relations: joinedTable ? [joinedTable] : []
    }

    const item = await this.repository.findOne(options)

    if (!item) return null

    return item
  }

  async create(createItemDto: DeepPartial<TEntity>): Promise<TEntity> {
    const newItem = this.repository.create(createItemDto)

    return await this.repository.save(newItem)
  }

  async createManyByInsetedId(
    insertId: number,
    instedCol: string,
    createItemDtos: DeepPartial<TEntity>[]
  ): Promise<TEntity[]> {
    const items = createItemDtos.map((item) => ({
      [instedCol]: insertId,
      ...item
    }))

    return await this.repository.save(items)
  }
}
