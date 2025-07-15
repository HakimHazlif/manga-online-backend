import pool from '../database'
import {
  addOne,
  deleteOne,
  getAll,
  getOne,
  populateRelatedIds
} from './handleFactory'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'
import HttpError from '../types/error'
import { QueryResult, ResultSetHeader } from 'mysql2'

export const getMangas = getAll('manga')
export const getMangaBySlug = getOne(
  'manga',
  'WHERE slug = ?',
  'No manga found',
  true
)
export const getMangaById = getOne('manga', 'WHERE id = ?', 'No manga found')

export const getMangaByCategory = populateRelatedIds(
  'category_manga',
  'WHERE category_id = ?',
  'manga',
  'manga_id',
  'No manga found in this category'
)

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

export const addManga = addOne('manga', 'manga')

export const updateManga = catchAsync(async (req, res, next): Promise<void> => {
  const { id } = req.params

  if (!id) return next(new AppError('Missing required parameter: id', 400))

  const keys = Object.keys(req.body)
    .map((key) => `${key} = ?`)
    .join(', ')
  const values = Object.values(req.body)

  const [result] = await pool.query<ResultSetHeader>(
    `
      UPDATE manga 
      SET ${keys}
      WHERE id = ?;
    `,
    [...values, id]
  )

  if (result.affectedRows === 0)
    return next(new AppError('No manga found with this ID', 404))

  res.status(200).json({
    status: 'success',
    message: `The manga has been updated successfully`
  })
})

export const deleteManga = deleteOne('manga', 'manga', 'WHERE id = ?', false)
