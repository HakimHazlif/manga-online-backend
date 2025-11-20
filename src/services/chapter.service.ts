import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { FindChapterParams } from '../dtos/chapter/find-chapter.params'
import { FindMangaParams } from '../dtos/manga/find-manga.params'
import { Chapter } from '../entities/chapter.entity'
import { SearchClause } from '../utils/clause.class'
import { Filter } from '../utils/filter.class'
import { BaseService } from '../core/base.service'
import { FindOneOptions, FindOptionsWhere, Repository } from 'typeorm'

export class ChapterService extends BaseService<Chapter, FindChapterParams> {
  constructor(chapterRepository: Repository<Chapter>) {
    super(chapterRepository, 'chapter')
  }

  async findAll(
    filters?: FindChapterParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    search?: string
  ): Promise<[Chapter[], number]> {
    const query = this.repository.createQueryBuilder(this.table)

    // addWhere for each filter
    if (filters) {
      const filterCluase = new Filter(this.table, filters).giveWhereClause()
      filterCluase.forEach((flt) => query.andWhere(flt.where, flt.value))
    }

    // search
    if (search?.trim()) {
      const searchClause = new SearchClause(
        this.table as 'chapter',
        search
      ).giveWhereClause()
      query.andWhere(searchClause.andWhere, searchClause.value)
    }

    // orderBy
    if (sortation) {
      if (sortation.sortBy === 'number')
        query.orderBy('CAST(chapter.number AS UNSIGNED)', sortation.sortOrder)
      else
        query.orderBy(`${this.table}.${sortation.sortBy}`, sortation.sortOrder)
    }

    // pagination
    if (pagination) query.skip(pagination.offset).take(pagination.limit)

    return query.getManyAndCount()
  }

  async findChapterBySlugAndMangaIdWithPages(slug: string, mangaId: number) {
    const options = {
      where: { slug, mangaId } as FindOptionsWhere<Chapter>,
      relations: ['pages']
    } as FindOneOptions<Chapter>

    const item = await this.findOneOrFail(options)

    return item
  }
}
