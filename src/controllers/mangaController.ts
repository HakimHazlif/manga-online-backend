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

export const getMangas = getAll({ table: 'manga', tableLabel: 'manga' })
export const getMangaBySlug = getOne({
  table: 'manga',
  whereClause: 'WHERE slug = ?',
  bySlug: true,
  errorMessage: 'No manga found'
})
export const getMangaById = getOne({
  table: 'manga',
  whereClause: 'WHERE id = ?',
  errorMessage: 'No manga found'
})

export const getMangaByCategory = populateRelatedIds({
  relationTable: 'category_manga',
  whereClause: 'WHERE category_id = ?',
  requiredTable: 'manga',
  mainProperty: 'manga_id',
  errorMessage: 'No manga found in this category'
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

export const addManga = addOne('manga', 'manga')
export const updateManga = updateOne('manga', 'manga')
export const deleteManga = deleteOne('manga', 'manga', 'WHERE id = ?', false)
