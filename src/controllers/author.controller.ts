import { ResultSetHeader } from 'mysql2'
import pool from '../database'
import catchAsync from '../utils/catchAsync'
import { addOne, getOneToOne } from './handleFactory'
import AppError from '../utils/appError'
import Author from '../models/author.model'
import AuthorMangaReference from '../models/authorManga.model'

export const getAuthorManga = getOneToOne({
  Model: AuthorMangaReference,
  otherTable: 'manga',
  joinOn: 'manga.id = author_manga.manga_id',
  modelCols: '',
  joinedCols: '*',
  sortBy: 'manga.id'
})

/*
`SELECT * FROM author_manga AS author
JOIN manga ON manga.id = author.manga_id
WHERE author_id = ? AND type = ?

`
*/

export const addAuthor = addOne(Author, 'author')
export const linkAuthorToManga = catchAsync(async (req, res, next) => {
  const authorId = req.params.id
  const { mangaId, type } = req.body

  const [result] = await pool.query<ResultSetHeader>(
    `
      INSERT INTO author_manga (manga_id, author_id, type)
      VALUES (?, ?, ?)
    `,
    [mangaId, authorId, type]
  )

  if (result.affectedRows === 0) return next(new AppError(`No data found`, 400))

  res.status(201).json({
    status: 'success',
    message: `data has added successfully`
  })
})
