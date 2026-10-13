import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IAuthor } from './author.interface'
import { BaseService } from '../../core/services/base.service'
import {
  SelectConfig,
  WhereCondition
} from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { authorSelector } from '../../adapters/prisma/selectors/author.selector'
import { IManga } from '../manga/manga.interface'
import { mangaSelector } from '../../adapters/prisma/selectors/manga.selector'
import { IAuthorManaga } from '../category/authorManga.interface'
import { Op } from '../../core/constants/Operators'
import { AuthorMangaType } from '../../../prisma/generated/prisma/enums'
import { cachePolicy } from '../../core/cache/cachePolicy'

export class AuthorService extends BaseService<IAuthor> {
  protected readonly cachePolicy = cachePolicy({
    listTtl: 60,
    dependsOn: ['manga']
  })
  private selectManga: SelectConfig<IManga> = {
    ...mangaSelector,
    ...commonSelector
  }
  constructor(
    protected readonly authorRepository: IBaseRepository<IAuthor>,
    private readonly authorMangaRepository: IBaseRepository<IAuthorManaga>
  ) {
    const selectAuthor: SelectConfig<IAuthor> = {
      ...commonSelector,
      ...authorSelector
    }
    super(authorRepository, selectAuthor, 'author')
  }

  async findMangaByAuthorAndType(
    authorId: string,
    type: string,
    pagination: PaginationParams,
    sorting: SortingParams<IAuthor>
  ): Promise<[IManga[], number]> {
    const where: WhereCondition<IAuthorManaga> = {
      authorId,
      type,
      mangaId: Op.isNotNull()
    }

    return this.cached(
      'list',
      { where, skip: pagination.offset, take: pagination.limit },
      async () => {
        const [rows, total] = await Promise.all([
          this.authorMangaRepository.find({
            where,
            include: {
              manga: {
                select: this.selectManga,
                orderBy: { createdAt: 'DESC' }
              }
            },
            skip: pagination.offset,
            take: pagination.limit
          }),
          this.authorMangaRepository.getCount({
            where
          })
        ])

        // const mangaRow = await this.ormModule.sqlQuery(
        //   `
        //     SELECT m.*, t.total
        //     FROM author_manga am
        //     JOIN manga m ON m.id = am.manga_id
        //     JOIN (
        //         SELECT COUNT(*) as total
        //         FROM author_manga am2
        //         JOIN manga m2 ON m2.id = am2.manga_id
        //         WHERE am2.author_id = ? AND am2.type = ?
        //     ) t ON 1=1
        //     WHERE am.author_id = ? AND am.type = ?
        //     ORDER BY m.created_at DESC
        //     LIMIT ? OFFSET ?
        //   `,
        //   [authorId, type, authorId, type, pagination.limit, pagination.offset]
        // )
        // const manga = mangaRow.map((m: ObjectLiteral) => {
        //   const { total, ...rest } = m
        //   return convertKeysToCamelCase(rest)
        // })

        const manga: IManga[] = rows.map((row) => row.manga)

        return [manga, total]
      }
    )
  }

  async bindAuthorToManga(
    authorId: string,
    mangaId: string,
    type: AuthorMangaType
  ): Promise<IAuthorManaga> {
    const tied = await this.authorMangaRepository.createOne({
      data: { mangaId, authorId, type }
    })

    await this.invalidateCache()
    return tied
  }
}
