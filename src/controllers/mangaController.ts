import { Request, Response, NextFunction } from 'express'
import pool from '../database'
import { Manga } from '../types/manga'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { addOne, deleteOne, getAll, getOne } from './handleFactory'

export const getMangas = getAll('manga')

export const getTargetManga = getOne('manga', 'WHERE id = ?')

export const getMostViewedManga = async (req: Request, res: Response) => {
  try {
    const [manga] = await pool.query(
      `
        SELECT * FROM manga
        ORDER BY views DESC
        LIMIT 20;
      `
    )

    if (!manga || (Array.isArray(manga) && manga.length === 0))
      res.status(404).json({
        status: 'failed',
        message: 'Manga not found'
      })

    res.status(200).json({
      status: 'success',
      data: {
        manga
      }
    })
  } catch (err) {
    res.status(500).json({
      status: 'failed',
      message: err
    })
  }
}

export const addManga = addOne('manga')
export const deleteManga = deleteOne(
  'manga',
  'WHERE id = ?',
  false,
  ['chapter', 'author_manga', 'category_manga', 'manga_tag', 'posts'],
  'manga_id'
)
