import pool from '../database'
import { addOne, deleteOne, getAll, getOne } from './handleFactory'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { RowDataPacket } from 'mysql2'

export const getMangas = getAll('manga')
export const getMangaBySlug = getOne('manga', 'WHERE slug = ?', true)
export const getMangaById = getOne('manga', 'WHERE id = ?')

export const getMangaByCategory = catchAsync(async (req, res, next) => {
  const { categoryId } = req.params
  const page = Number(req.query.page)
  const offset = !isNaN(page) ? getOffsetByPageParam(page) : 0
  const order = req.query.order === 'asc' ? 'ASC' : 'DESC'

  const [rows] = await pool.query<RowDataPacket[]>(
    `
      SELECT * FROM category_manga
      WHERE category_id = ?
      ORDER BY manga_id ${order}
      LIMIT 20 OFFSET ?;
    `,
    [categoryId, offset]
  )

  if (!rows || (Array.isArray(rows) && rows.length === 0))
    return next(new AppError(`No manga found in this category`, 404))

  const mangaIds = rows.map((row) => row.manga_id)
  const placeholders = mangaIds.map(() => '?').join(', ')
  console.log(mangaIds, placeholders)

  const [manga] = await pool.query<RowDataPacket[]>(
    `
      SELECT * FROM manga
      WHERE id IN (${placeholders})
    `,
    mangaIds
  )

  if (!manga || (Array.isArray(manga) && manga.length === 0))
    return next(new AppError(`No manga found in this category`, 404))

  res.status(200).json({
    status: 'success',
    data: manga,
    page: offset === 0 ? 1 : offset / 20 + 1,
    results: manga?.length || 0
  })
})

export const getMostViewedManga = catchAsync(async (req, res, next) => {
  const [manga] = await pool.query(
    `
      SELECT * FROM manga
      ORDER BY views DESC
      LIMIT 20;
    `
  )

  if (!manga || (Array.isArray(manga) && manga.length === 0))
    return next(new AppError('Manga data not found', 404))

  res.status(200).json({
    status: 'success',
    data: {
      manga
    }
  })
})

export const addManga = addOne('manga')
export const deleteManga = deleteOne('manga', 'WHERE id = ?', false)
