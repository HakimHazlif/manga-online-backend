import {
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
  private operatorsMap = new Map(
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
    private table: string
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
        query.andWhere(`manga.${realKey} ${op} (:...${realKey})`, {
          [realKey]: value.split(',')
        })
      } else if (op === 'LIKE') {
        query.andWhere(`manga.${realKey} ${op} :${realKey}`, {
          [realKey]: `%${value}%`
        })
      } else {
        query.andWhere(`manga.${realKey} ${op} :${realKey}`, {
          [realKey]: value
        })
      }
    })

    // search
    if (search?.trim() && this.table === 'manga') {
      query.andWhere(
        'manga.name LIKE :search OR manga.otherNames LIKE :search',
        { search: `%${search}%` }
      )
    }

    // orderBy
    query.orderBy(`manga.${sortation.sortBy}`, sortation.sortOrder)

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

    return item
  }

  async findOneBy(
    where: FindOptionsWhere<TEntity>,
    joinedTable: string | null = null
  ) {
    const options = {
      where,
      relations: joinedTable ? [joinedTable] : []
    }

    const item = await this.repository.findOne(options)

    if (!item) return null

    return item
  }
}
