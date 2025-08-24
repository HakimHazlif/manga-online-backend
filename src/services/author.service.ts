import { ObjectLiteral, Repository } from 'typeorm'
import AppDataSource from '../config/db'
import { Author } from '../entities/author.entity'
import { BaseService } from '../core/base.service'
import { Manga } from '../entities/manga.entity'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import { toSnakeCase } from '../utils/helperFuns'
import { FindAuthorParams } from '../dtos/author/find-author.params'

export class AuthorService extends BaseService<Author, FindAuthorParams> {
  constructor(authorRepository: Repository<Author>) {
    super(authorRepository, 'author')
  }

  async findMangaByAuthorAndType(
    authorId: number,
    type: string,
    pagination: PaginationParams,
    sortation: SortationParams
  ): Promise<[Manga[], number]> {
    // because we cannot create author_manga entity that for some reason that don't accept type column as primary key, we cannot use these createQueryBuilder. instead, we used the pure SQL query that shown below
    // const query = AppDataSource.createQueryBuilder()
    //   .select('*')
    //   .from('author_manga', 'am')
    //   .innerJoin('manga', 'm', 'm.id = am.mangaId')
    //   .where('am.author_id = :authorId', { authorId })
    //   .andWhere('am.type = :type', { type })

    sortation.sortBy = toSnakeCase(sortation.sortBy)

    const mangaRow = await AppDataSource.query(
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
      return rest
    })

    return [manga, total]
  }

  async sepecifyAuthorOfManga(
    authorId: number,
    mangaId: number,
    type: string
  ): Promise<void> {
    const result = await AppDataSource.query(
      `
      INSERT INTO author_manga (manga_id, author_id, type)
      VALUES (?, ?, ?)
      `,
      [mangaId, authorId, type]
    )
  }
}
//   const authorId = req.params.id
//   const { mangaId, type } = req.body

//   const [result] = await pool.query<ResultSetHeader>(
//     `
//       INSERT INTO author_manga (manga_id, author_id, type)
//       VALUES (?, ?, ?)
//     `,
//     [mangaId, authorId, type]
//   )
