import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { FindChapterParams } from './dto/find-chapter.params'
import { QueriesFilter } from '../../utils/queriesFilter.class'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IChapter } from './chapter.interface'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { BaseService } from '../../core/services/base.service'
import { camelizeSqlResult, toSnakeCase } from '../../utils/helperFuns'
import { OrmModule } from '../../core/ports/OrmModule'
import { FilterParams } from '../../common/filter.params'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { chapterSelector } from '../../adapters/prisma/selectors/chapter.selector'
import { pageSelector } from '../../adapters/prisma/selectors/page.selector'

export class ChapterService extends BaseService<IChapter> {
  selectChapter: SelectConfig<IChapter>
  constructor(
    protected readonly chapterRepository: IBaseRepository<IChapter>,
    private readonly ormModule: OrmModule
  ) {
    const selectChapter: SelectConfig<IChapter> = {
      ...commonSelector,
      ...chapterSelector
    }
    super(chapterRepository, selectChapter, 'chapter')
    this.selectChapter = selectChapter
  }

  async findAll(
    filters?: FilterParams<IChapter>,
    pagination?: PaginationParams,
    sorting?: SortingParams<IChapter>,
    search?: string
  ): Promise<[IChapter[], number]> {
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
    if (sorting) {
      if (sorting.sortBy === 'number') {
        rawSqlString += ` ORDER BY CAST(c.number AS UNSIGNED) ${sorting.sortOrder}`
      } else {
        rawSqlString += ` ORDER BY c.${toSnakeCase(sorting.sortBy)} ${sorting.sortOrder}`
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

  async findChapterBySlug(slug: string, mangaId: string) {
    const selectChapterWithPages: SelectConfig<IChapter> = {
      ...this.selectChapter,
      pages: pageSelector
    }

    const options = FindOptionsBuilder.create<IChapter>()
      .where({ slug, mangaId })
      .select(selectChapterWithPages)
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
    currentChpter: number,
    mangaId: string
  ): Promise<{ nextSlug: string | null; prevSlug: string | null }> {
    const nextSlug = await this.getSlug(currentChpter, mangaId, {
      operator: '>'
    })

    const prevSlug = await this.getSlug(currentChpter, mangaId, {
      operator: '<'
    })

    return {
      nextSlug: nextSlug?.slug || null,
      prevSlug: prevSlug?.slug || null
    }
  }

  private async getSlug(
    currentChapter: number,
    mangaId: string,
    { operator }: { operator: '>' | '<' } = { operator: '>' }
  ): Promise<IChapter | null> {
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

  async findAllChapters(mangaId: number): Promise<IChapter[]> {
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
