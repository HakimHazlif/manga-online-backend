import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { FindChapterParams } from './dto/find-chapter.params'
import { Chapter } from '../../adapters/typeorm/entities/chapter.entity'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IChapter } from './chapter.interface'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { BaseService } from '../../core/services/base.service'
import { camelizeSqlResult, toSnakeCase } from '../../utils/helperFuns'
import { OrmModule } from '../../core/ports/OrmModule'

export class ChapterService extends BaseService<IChapter, FindChapterParams> {
  constructor(
    protected readonly chapterRepository: IBaseRepository<IChapter>,
    private readonly ormModule: OrmModule
  ) {
    super(chapterRepository, 'chapter')
  }

  async findAll(
    filters?: FindChapterParams,
    pagination?: PaginationParams,
    sortation?: SortationParams,
    search?: string
  ): Promise<[Chapter[], number]> {
    const filterObj = filters || {}
    if (search?.trim()) {
      filterObj.name = '[contains]' + search
    }
    const queryFilters = new QueriesFilter()
    const whereClause = queryFilters.giveRawWhereClause(filterObj, 'c')
    const subWhereClause = queryFilters.giveRawWhereClause(filterObj, 'cc')

    let rawSqlString: string = `
        SELECT c.*, 
          (
            SELECT COUNT(cc.id) FROM chapter cc 
            ${subWhereClause.clause ? `WHERE ${subWhereClause.clause}` : ''}
          ) count
        FROM chapter c
        ${whereClause.clause ? `WHERE ${whereClause.clause}` : ''}
        GROUP BY c.id
      `
    let sqlParamters: any[] = [
      ...whereClause.parameters,
      ...subWhereClause.parameters
    ]

    // orderBy
    if (sortation) {
      if (sortation.sortBy === 'number') {
        rawSqlString += ` ORDER BY CAST(c.number AS UNSIGNED) ${sortation.sortOrder}`
      } else {
        rawSqlString += ` ORDER BY c.${toSnakeCase(sortation.sortBy)} ${sortation.sortOrder}`
      }
    }

    // pagination

    rawSqlString += ' LIMIT ? OFFSET ?'
    sqlParamters = [
      ...sqlParamters,
      pagination?.limit ?? 20,
      pagination?.offset ?? 0
    ]

    const result = await this.ormModule.sqlQuery(rawSqlString, sqlParamters)

    return [camelizeSqlResult(result), Number(result[0].count)]
    // return this.repository.findAndCount(query.build())
  }

  async findChapterBySlug(slug: string, mangaId: number) {
    const options = FindOptionsBuilder.create()
      .where({ slug, mangaId })
      .relations({ pages: true })
      .build()

    const item = await this.findOneOrFail(options)

    const { nextSlug, prevSlug } = await this.findPrevNextSlugs(
      Number(item.number),
      mangaId
    )

    return {
      ...item,
      nextSlug,
      prevSlug
    }
  }

  private async findPrevNextSlugs(
    currentChpterId: number,
    mangaId: number
  ): Promise<{ nextSlug: string | null; prevSlug: string | null }> {
    const nextSlug = await this.getSlug(currentChpterId, mangaId, {
      operator: '>'
    })

    const prevSlug = await this.getSlug(currentChpterId, mangaId, {
      operator: '<'
    })

    return {
      nextSlug: nextSlug?.slug || null,
      prevSlug: prevSlug?.slug || null
    }
  }

  private async getSlug(
    currentChapter: number,
    mangaId: number,
    { operator }: { operator: '>' | '<' } = { operator: '>' }
  ): Promise<Chapter | null> {
    const result = await this.ormModule.sqlQuery(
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
    const result = await this.ormModule.sqlQuery(
      `
        SELECT * FROM chapter c
        WHERE c.manga_id = ?
        ORDER BY CAST(c.number AS UNSIGNED) ASC
      `,
      [mangaId]
    )

    return camelizeSqlResult(result)
  }
}
