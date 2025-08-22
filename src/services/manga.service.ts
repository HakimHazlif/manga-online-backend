import { isUppercase } from 'class-validator'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppDataSource from '../config/db'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Manga } from '../entities/manga.entity'
import { BaseService } from './base.service'
import { Chapter } from '../entities/chapter.entity'
import { toSnakeCase } from '../utils/helperFuns'
import { Filter } from '../utils/filter.class'
import { SearchClause } from '../utils/clause.class'

export class MangaService extends BaseService<Manga, FindMangaParams> {
  mangaRepository = AppDataSource.getRepository(Manga)

  constructor() {
    super(Manga, 'manga')
  }

  async findAll(
    filters: FindMangaParams,
    pagination: PaginationParams,
    sortation: SortationParams,
    search: string | null = null
  ): Promise<[Manga[], number]> {
    const query = this.repository.createQueryBuilder(this.table)

    // addWhere for each filter
    const filterCluase = new Filter(this.table, filters).giveWhereClause()
    filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))

    // search
    if (search?.trim()) {
      const searchClause = new SearchClause(
        this.table as 'manga',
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
}
