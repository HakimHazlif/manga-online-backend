import { ResultSetHeader } from 'mysql2'
import pool from '../database'
import catchAsync from '../utils/catchAsync'
import { addOne, BaseController, getOneToOne } from './handleFactory'
import AppError from '../utils/appError'
// import Author from '../models/author.model'
import AuthorMangaReference from '../models/authorManga.model'
import { Author } from '../entities/author.entity'
import { AuthorService } from '../services/author.service'
import { FindAuthorParams } from '../dtos/author/find-author.params'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'

export class AuthorController extends BaseController<
  Author,
  AuthorService,
  FindAuthorParams
> {
  constructor() {
    super(new AuthorService())
  }

  findOwnManga = catchAsync(async (req, res, next) => {
    const { authorId, type } = req.params
    const pagination: PaginationParams = req.pagination ?? {
      limit: 20,
      offset: 0
    }
    const sortation: SortationParams = req.sortation ?? {
      sortBy: 'createdAt',
      sortOrder: 'DESC'
    }

    const [manga, total] = await this.service.findMangaByAuthorAndType(
      Number(authorId),
      type,
      pagination,
      sortation
    )

    res.status(200).json({
      status: 'seccuss',
      data: manga,
      metadata: {
        page: pagination.offset === 0 ? 1 : pagination.offset / 20 + 1,
        resultsNumber: manga?.length || 0,
        pages: pagination.limit > 0 ? Math.ceil(total / pagination.limit) : 0,
        total
      }
    })
  })
}

// export const getAuthorManga = getOneToOne({
//   Model: AuthorMangaReference,
//   otherTable: 'manga',
//   joinOn: 'manga.id = author_manga.manga_id',
//   modelCols: '',
//   joinedCols: '*',
//   sortBy: 'manga.id'
// })

// export const addAuthor = addOne(Author, 'author')
// export const linkAuthorToManga = catchAsync(async (req, res, next) => {
//   const authorId = req.params.id
//   const { mangaId, type } = req.body

//   const [result] = await pool.query<ResultSetHeader>(
//     `
//       INSERT INTO author_manga (manga_id, author_id, type)
//       VALUES (?, ?, ?)
//     `,
//     [mangaId, authorId, type]
//   )

//   if (result.affectedRows === 0) return next(new AppError(`No data found`, 400))

//   res.status(201).json({
//     status: 'success',
//     message: `data has added successfully`
//   })
// })
