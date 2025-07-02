import { Request, Response, NextFunction } from 'express'
import pool from '../database'
import { Manga } from '../types/manga'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import { getOffsetByPageParam } from '../utils/helperFuns'

export const getMangas = async (req: Request, res: Response) => {
  try {
    const page =
      req.query.page && typeof Number(req.query.page) === 'number'
        ? getOffsetByPageParam(Number(req.query.page))
        : 0
    const sortParam = req.query.sort
    const sort = sortParam === 'asc' ? 'ASC' : 'DESC'

    const filters = []
    const values = []

    if (req.query.author) {
      filters.push('author = ?')
      const authorQuery = req.query.author
      let author = ''

      if (typeof authorQuery === 'string') {
        author = authorQuery
          .split('_')
          .map(
            (name: string) => name.charAt(0).toUpperCase() + name.substring(1)
          )
          .join(' ')
      }

      values.push(author)
    }
    if (req.query.releaseYear) {
      filters.push('releaseDate = ?')
      values.push(req.query.releaseYear)
    }

    const whereClause =
      filters.length > 0 ? `WHERE ${filters.join('AND ')}` : ''

    const [manga] = await pool.query(
      `
      SELECT * FROM manga
      ${whereClause}
      ORDER BY id ${sort}
      LIMIT 20 OFFSET ?;
      `,
      [...values, page]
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
      },
      page: page === 0 ? 1 : page / 20 + 1
    })
  } catch (err) {
    res.status(500).json({
      status: 'faild',
      message: err
    })
  }
}

export const getTargetManga = async (req: Request, res: Response) => {
  const { id } = req.params

  if (!id)
    res.status(400).json({
      status: 'failed',
      message: 'Missing required parameter: id'
    })

  const [manga] = await pool.query<RowDataPacket[]>(
    `
      SELECT * FROM manga
      WHERE id = ?
      `,
    [id]
  )

  if (!manga || (Array.isArray(manga) && manga.length === 0))
    res.status(404).json({
      status: 'failed',
      message: 'Manga not found'
    })

  res.status(200).json({
    status: 'success',
    data: manga[0] as Manga | undefined
  })
}

export const mostViewedManga = async (req: Request, res: Response) => {
  console.log('start')
  try {
    const [manga] = await pool.query(
      `
      SELECT * FROM manga
      ORDER BY views DESC
      LIMIT 20;
      `
    )
    console.log('data:', manga)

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

export const addManga = async (req: Request, res: Response): Promise<void> => {
  const {
    name,
    slug,
    status_id,
    author,
    otherNames,
    releaseDate,
    summary,
    cover,
    type_id,
    user_id
  } = req.body

  try {
    const [result] = await pool.query<ResultSetHeader>(
      `
      INSERT INTO manga (name, slug, status_id, author, otherNames, releaseDate, summary, cover, type_id, user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [
        name,
        slug,
        status_id,
        author,
        otherNames,
        releaseDate,
        summary,
        cover,
        type_id,
        user_id
      ]
    )

    if (!result.insertId)
      res.status(400).json({
        status: 'failed',
        message: 'Manga not added'
      })

    res.status(201).json({
      status: 'success',
      data: {
        mangaId: result.insertId
      }
    })
  } catch (error) {
    res.status(500).json({
      status: 'failed',
      message: `Something went wrong: ${error}`
    })
  }
}
