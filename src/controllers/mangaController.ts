import pool from '../database'
import {
  addOne,
  deleteOne,
  getAll,
  getOne,
  populateRelatedIds,
  updateOne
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
export const updateManga = updateOne('manga', 'manga')
export const deleteManga = deleteOne('manga', 'manga', 'WHERE id = ?', false)
