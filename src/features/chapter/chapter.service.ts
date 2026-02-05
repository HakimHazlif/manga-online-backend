import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { FindChapterParams } from './dto/find-chapter.params'
import { Chapter } from '../../adapters/typeorm/entities/chapter.entity'
import { SearchClause } from '../../utils/clause.class'
import { Filter } from '../../utils/filter.class'
import {
  IBaseRepository,
  RepositoryConfig
} from '../../core/ports/BaseRepository'
import { IChapter } from './chapter.interface'
import { QueryBuilder } from '../../core/ports/QueryBuilder'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { BaseService } from '../../core/services/base.service'

export class ChapterService extends BaseService<IChapter, FindChapterParams> {
  constructor(
    protected readonly chapterRepository: IBaseRepository<
      IChapter,
      RepositoryConfig
    >
  ) {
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
    const options = FindOptionsBuilder.create()
      .where({ slug, mangaId })
      .relations({ pages: true })
      .build()

    // const options = {
    //   where: { slug, mangaId } as RepositoryConfig['whereOptions'],
    //   relations: ['pages']
    // } as RepositoryConfig['findOneOptions']

    const item = await this.findOneOrFail(options)

    const { nextSlug, prevSlug } = await this.findPreviousAndNextChaptersSlug(
      Number(item.number),
      mangaId
    )

    return {
      ...item,
      nextSlug,
      prevSlug
    }
  }

  private async findPreviousAndNextChaptersSlug(
    currentChpterId: number,
    mangaId: number
  ): Promise<{ nextSlug: string | null; prevSlug: string | null }> {
    const nextSlug = await this.createChapterSlugQuery(
      currentChpterId,
      mangaId,
      { operator: '>' }
    ).getRawOne()

    const prevSlug = await this.createChapterSlugQuery(
      currentChpterId,
      mangaId,
      { operator: '<' }
    ).getRawOne()

    return {
      nextSlug: nextSlug?.slug || null,
      prevSlug: prevSlug?.slug || null
    }
  }

  private createChapterSlugQuery(
    currentChapter: number,
    mangaId: number,
    { operator }: { operator: '>' | '<' } = { operator: '>' }
  ): QueryBuilder<Chapter> {
    return this.repository
      .createQueryBuilder('c')
      .select(['id', 'slug', 'number'])
      .where('c.manga_id = :mangaId', { mangaId })
      .andWhere(`CAST(c.number AS UNSIGNED) ${operator} :currentChapter`, {
        currentChapter
      })
      .orderBy(
        'CAST(c.number AS UNSIGNED)',
        `${operator === '<' ? 'DESC' : 'ASC'}`
      )
  }

  async findAllChapters(mangaId: number): Promise<Chapter[]> {
    const query = this.repository
      .createQueryBuilder('chapter')
      .where('chapter.mangaId = :mangaId', { mangaId })
      .orderBy('CAST(chapter.number AS UNSIGNED)', 'ASC')

    return await query.getMany()
  }
}
