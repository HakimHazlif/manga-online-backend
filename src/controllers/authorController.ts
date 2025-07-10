import { RowDataPacket } from 'mysql2'
import catchAsync from '../utils/catchAsync'
import { getOffsetByPageParam } from '../utils/helperFuns'
import pool from '../database'
import AppError from '../utils/appError'

export const getAuthorManga = catchAsync(async (req, res, next) => {
  const { id } = req.params
  const page = Number(req.query.page)
  const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
  const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

  const [rows] = await pool.query<RowDataPacket[]>(
    `
      SELECT * FROM author_manga
      WHERE author_id = ?
      ORDER BY manga_id ${order}
      LIMIT 20 OFFSET ?;
    `,
    [id, offset]
  )

  if (!rows || (Array.isArray(rows) && rows.length === 0))
    return next(new AppError(`No manga found for this author`, 404))

  const mangaIds = rows.map((row) => row.manga_id)
  const placeholders = mangaIds.map(() => '?').join(', ')

  const [manga] = await pool.query<RowDataPacket[]>(
    `
      SELECT * FROM manga
      WHERE id IN (${placeholders})
    `,
    mangaIds
  )

  if (!manga || (Array.isArray(manga) && manga.length === 0))
    return next(new AppError(`No manga found for this author`, 404))

  res.status(200).json({
    status: 'success',
    data: manga,
    page: offset === 0 ? 1 : offset / 20 + 1,
    results: manga?.length || 0
  })
})
