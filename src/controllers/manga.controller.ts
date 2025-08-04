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
import { RowDataPacket } from 'mysql2'
import Manga from '../models/manga.model'

export const getMangas = getAll({ Model: Manga, tableLabel: 'manga' })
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

export const getHotManga = catchAsync(async (req, res, next) => {
  const [manga] = await pool.query(
    `
      SELECT * FROM manga
      WHERE hot = ?
      ORDER BY updated_at DESC
      LIMIT 20;
    `,
    [1]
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

export const getSearchedManga = catchAsync(async (req, res, next) => {
  const { search } = req.body

  const [results] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, slug, name, releaseDate, otherNames, cover FROM manga
      WHERE name LIKE ? OR otherNames LIKE ?
      LIMIT 20 OFFSET 0
    `,
    [`%${search}%`, `%${search}%`]
  )

  res.status(200).json({
    status: 'success',
    data: {
      manga: results ?? []
    },
    results: results?.length || 0
  })
})

export const addManga = addOne('manga', 'manga')
export const updateManga = updateOne('manga', 'manga')
export const deleteManga = deleteOne('manga', 'manga', 'WHERE id = ?', false)
