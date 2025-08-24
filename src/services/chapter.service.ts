import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { chapterRepository } from '../config/instances'
import { FindChapterParams } from '../dtos/chapter/find-chapter.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Chapter } from '../entities/chapter.entity'
import { SearchClause } from '../utils/clause.class'
import { Filter } from '../utils/filter.class'
import { BaseService } from './base.service'

export class ChapterService extends BaseService<Chapter> {
  constructor() {
    super(chapterRepository, Chapter, 'chapter')
  }

  async findAll(
    filters: FindChapterParams,
    pagination: PaginationParams,
    sortation: SortationParams,
    search: string | null = null
  ): Promise<[Chapter[], number]> {
    const query = this.repository.createQueryBuilder(this.table)

    // addWhere for each filter
    const filterCluase = new Filter(this.table, filters).giveWhereClause()
    filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))

    // search
    if (search?.trim()) {
      const searchClause = new SearchClause(
        this.table as 'chapter',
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
