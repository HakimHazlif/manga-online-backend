import { isUppercase } from 'class-validator'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppDataSource from '../config/db'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from '../core/base.service'
import { Chapter } from '../entities/chapter.entity'
import { toSnakeCase } from '../utils/helperFuns'
import { Filter } from '../utils/filter.class'
import { SearchClause } from '../utils/clause.class'
import { Repository } from 'typeorm'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  constructor(mangaRepository: Repository<Manga>) {
    super(mangaRepository, 'manga')
  }

  async findAll(
    filters?: FindMangaParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    search?: string
  ): Promise<[Manga[], number]> {
    const query = this.repository.createQueryBuilder(this.table)

    // addWhere for each filter
    if (filters) {
      const filterCluase = new Filter(this.table, filters).giveWhereClause()
      filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))
    }

    // search
    if (search?.trim()) {
      const searchClause = new SearchClause(
        this.table as 'manga',
        search
      ).giveWhereClause()
      query.andWhere(searchClause.andWhere, searchClause.value)
    }

    // orderBy
    if (sortation)
      query.orderBy(`${this.table}.${sortation.sortBy}`, sortation.sortOrder)

    // pagination
    if (pagination) query.skip(pagination.offset).take(pagination.limit)

    return query.getManyAndCount()
  }
}
