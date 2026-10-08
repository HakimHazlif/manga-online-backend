import { Manga } from '../../adapters/typeorm/entities/manga.entity'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { convertKeysToCamelCase, toSnakeCase } from '../../utils/helperFuns'
import { FindAuthorParams } from './dto/find-author.params'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { IAuthor } from './author.interface'
import { ObjectLiteral } from '../../core/ports/Objectliteral'
import { BaseService } from '../../core/services/base.service'
import { OrmModule } from '../../core/ports/OrmModule'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { authorSelector } from '../../adapters/prisma/selectors/author.selector'

// TODO: Don't use the raw sql query, use the repository instead.
export class AuthorService extends BaseService<IAuthor> {
  constructor(
    protected readonly authorRepository: IBaseRepository<IAuthor>,
    private readonly ormModule: OrmModule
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
  ): Promise<[Manga[], number]> {
    const mangaRow = await this.ormModule.sqlQuery(
      `
        SELECT m.*, t.total
        FROM author_manga am
        JOIN manga m ON m.id = am.manga_id
        JOIN (
            SELECT COUNT(*) as total
            FROM author_manga am2
            JOIN manga m2 ON m2.id = am2.manga_id
            WHERE am2.author_id = ? AND am2.type = ?
        ) t ON 1=1
        WHERE am.author_id = ? AND am.type = ?
        ORDER BY m.created_at DESC
        LIMIT ? OFFSET ?
      `,
      [authorId, type, authorId, type, pagination.limit, pagination.offset]
    )
    const total = Number(mangaRow[0].total)
    const manga = mangaRow.map((m: ObjectLiteral) => {
      const { total, ...rest } = m
      return convertKeysToCamelCase(rest)
    })

    return [manga, total]
  }

  async sepecifyAuthorOfManga(
    authorId: string,
    mangaId: string,
    type: string
  ): Promise<void> {
    const result = await this.ormModule.sqlQuery(
      `
      INSERT INTO author_manga (manga_id, author_id, type)
      VALUES (?, ?, ?)
      `,
      [mangaId, authorId, type]
    )
  }
}
