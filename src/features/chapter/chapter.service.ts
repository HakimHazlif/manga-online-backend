import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { FindChapterParams } from './dto/find-chapter.params'
import { Chapter } from '../../adapters/typeorm/entities/chapter.entity'
import { SearchClause } from '../../utils/clause.class'
import { QueriesFilter } from '../../utils/filter.class'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IChapter } from './chapter.interface'
import { QueryBuilder } from '../../core/ports/QueryBuilder'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { BaseService } from '../../core/services/base.service'
import { Op } from '../../core/constants/Operators'
import { ormModule } from '../../config/ormModule'

export class ChapterService extends BaseService<IChapter, FindChapterParams> {
  constructor(protected readonly chapterRepository: IBaseRepository<IChapter>) {
    super(chapterRepository, 'chapter')
  }

  async findAll(
    filters?: FindChapterParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    search?: string
  ): Promise<[Chapter[], number]> {
    const query = FindOptionsBuilder.create().where(
      new QueriesFilter(filters || {}).giveWhereClause()
    )

    // search
    if (search?.trim()) {
      query.andWhere({
        name: Op.like(`${search}`)
      })
    }

    // orderBy
    if (sortation) {
      if (sortation.sortBy === 'number')
        throw new Error(
          "don't forget to implement the other endpoint only return Order BY CAST(c.number AS UNSIGNED)"
        )
      else query.orderBy({ [sortation.sortBy]: sortation.sortOrder })
    }

    // pagination
    if (pagination) query.skip(pagination.offset).take(pagination.limit)

    return this.repository.findAndCount(query.build())
  }

  async findChapterBySlug(slug: string, mangaId: number) {
    const options = FindOptionsBuilder.create()
      .where({ slug, mangaId })
      .relations({ pages: true })
      .build()

    // const options = {
    //   where: { slug, mangaId } as FindOptions,
    //   relations: ['pages']
    // } as FindOptions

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
    )

    const prevSlug = await this.createChapterSlugQuery(
      currentChpterId,
      mangaId,
      { operator: '<' }
    )

    return {
      nextSlug: nextSlug?.slug || null,
      prevSlug: prevSlug?.slug || null
    }
  }

  private async createChapterSlugQuery(
    currentChapter: number,
    mangaId: number,
    { operator }: { operator: '>' | '<' } = { operator: '>' }
  ): Promise<Chapter | null> {
    const result = await ormModule.sqlQuery(
      `
    SELECT c.id, c.slug, c.number FROM chapter c
    WHERE c.manga_id = ? 
    AND CAST(c.number AS UNSIGNED) ${operator} ?
    ORDER BY CAST(c.number AS UNSIGNED) ${operator === '<' ? 'DESC' : 'ASC'}
    LIMIT 1;
  `,
      [mangaId, currentChapter]
    )

    if (Array.isArray(result) && !result.length) return null

    return result[0]
  }

  async findAllChapters(mangaId: number): Promise<Chapter[]> {
    const result = await ormModule.sqlQuery(
      `
      SELECT * FROM chapter c
      WHERE c.manga_id = ?
      ORDER BY CAST(c.number AS UNSIGNED) ASC
      `,
      [mangaId]
    )

    return result
  }
}
