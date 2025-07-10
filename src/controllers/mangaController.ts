import pool from '../database'
import { addOne, deleteOne, getAll, getOne } from './handleFactory'
import catchAsync from '../utils/catchAsync'
import AppError from '../utils/appError'

export const getMangas = getAll('manga')
export const getMangaBySlug = getOne('manga', 'WHERE slug = ?', true)
export const getMangaById = getOne('manga', 'WHERE id = ?')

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
export const deleteManga = deleteOne(
  'manga',
  'WHERE id = ?',
  false,
  ['chapter', 'author_manga', 'category_manga', 'manga_tag', 'posts'],
  'manga_id'
)
