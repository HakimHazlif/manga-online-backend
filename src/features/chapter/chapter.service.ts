import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IChapter } from './chapter.interface'
import { FindOptionsBuilder } from '../../core/builders/FindOptionsBuilder'
import { BaseService } from '../../core/services/base.service'
import {
  OrderConfig,
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { chapterSelector } from '../../adapters/prisma/selectors/chapter.selector'
import { pageSelector } from '../../adapters/prisma/selectors/page.selector'
import { Op } from '../../core/constants/Operators'
import { ViewCounter } from '../../core/cache/viewCounter'
import { escapeLike } from '../../utils/escapeLike'

export class ChapterService extends BaseService<IChapter> {
  selectChapter: SelectConfig<IChapter>
  constructor(
    protected readonly chapterRepository: IBaseRepository<IChapter>,
    private readonly viewCounter: ViewCounter
  ) {
    const selectChapter: SelectConfig<IChapter> = {
      ...commonSelector,
      ...chapterSelector
    }
    super(chapterRepository, selectChapter, 'chapter')
    this.selectChapter = selectChapter
  }

  async countView(id: string, viewer: string): Promise<Boolean> {
    if (!(await this.viewCounter.shouldCount(`chapter:${id}`, viewer)))
      return false

    try {
      await this.incrementBy({ where: { id }, field: 'views', value: 1 })
      return true
    } catch (error) {
      console.error('[views] could not increment the chapter views', error)
      return false
    }
  }

  async search(
    { name }: { name: string },
    pagination?: PaginationParams,
    sorting?: SortingParams<IChapter>
  ): Promise<[IChapter[], number]> {
    const where: WhereCondition<IChapter> = { name: Op.ilike(escapeLike(name)) }

    return await this.chapterRepository.findAndCount({
      where,
      take: pagination?.limit || 20,
      skip: pagination?.offset || 0,
      ...(sorting && {
        orderBy: {
          [sorting.sortBy]: sorting.sortOrder
        }
      })
    })

    // const filterObj = filters || {}
    // if (search?.trim()) {
    //   filterObj.name = '[contains]' + search
    // }
    // const queryFilters = new QueriesFilter()
    // const whereClause = queryFilters.giveRawWhereClause(filterObj, 'c')
    // const subWhereClause = queryFilters.giveRawWhereClause(filterObj, 'cc')

    // let rawSqlString: string = `
    //     SELECT c.*,
    //       (
    //         SELECT COUNT(cc.id) FROM chapter cc
    //         ${subWhereClause.clause ? `WHERE ${subWhereClause.clause}` : ''}
    //       ) count
    //     FROM chapter c
    //     ${whereClause.clause ? `WHERE ${whereClause.clause}` : ''}
    //     GROUP BY c.id
    //   `
    // let sqlParamters: any[] = [
    //   ...whereClause.parameters,
    //   ...subWhereClause.parameters
    // ]

    // // orderBy
    // if (sorting) {
    //   if (sorting.sortBy === 'number') {
    //     rawSqlString += ` ORDER BY CAST(c.number AS UNSIGNED) ${sorting.sortOrder}`
    //   } else {
    //     rawSqlString += ` ORDER BY c.${toSnakeCase(sorting.sortBy)} ${sorting.sortOrder}`
    //   }
    // }

    // // pagination

    // rawSqlString += ' LIMIT ? OFFSET ?'
    // sqlParamters = [
    //   ...sqlParamters,
    //   pagination?.limit ?? 20,
    //   pagination?.offset ?? 0
    // ]

    // const result = await this.ormModule.sqlQuery(rawSqlString, sqlParamters)

    // return [camelizeSqlResult(result), Number(result[0].count)]
    // // return this.repository.findAndCount(query.build())
  }

  async findBySlug(slug: string, mangaId: string) {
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
      item.number,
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
    const [prevSlug, nextSlug] = await this.getSlugs(currentChpter, mangaId)

    return {
      prevSlug,
      nextSlug
    }
  }

  private async getSlugs(
    currentChapter: number,
    mangaId: string
  ): Promise<[string | null, string | null]> {
    const [prev, next] = await Promise.all([
      this.chapterRepository.find({
        select: { id: true, slug: true, number: true },
        where: { mangaId, number: Op.lessThan(currentChapter) },
        orderBy: { number: 'DESC' },
        take: 1
      }),
      this.chapterRepository.find({
        select: { id: true, slug: true, number: true },
        where: { mangaId, number: Op.greatThan(currentChapter) },
        orderBy: { number: 'ASC' },
        take: 1
      })
    ])

    return [prev[0]?.slug || null, next[0]?.slug || null]
  }

  async findAllChapters(mangaId: string): Promise<IChapter[]> {
    return await this.chapterRepository.find({
      select: this.selectChapter,
      where: { mangaId },
      orderBy: { number: 'ASC' }
    })

    // const result = await this.ormModule.sqlQuery(
    //   `
    //     SELECT * FROM chapter c
    //     WHERE c.manga_id = ?
    //     ORDER BY CAST(c.number AS UNSIGNED) ASC
    //   `,
    //   [mangaId]
    // )

    // return camelizeSqlResult(result)
  }
}
