import { Request, Response, NextFunction } from 'express'
import pool from '../database'
import { Manga } from '../types/manga'
import { RowDataPacket } from 'mysql2'

export const getMangas = async (req: Request, res: Response) => {
  try {
    const offset = Number(req.query.offset) || 0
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
      [...values, offset]
    )

    if (!manga)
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
  } catch (error) {
    res.status(500).json({
      status: 'faild',
      message: 'Something went wrong'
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

  if (!manga)
    res.status(404).json({
      status: 'failed',
      message: 'Manga not found'
    })

  res.status(200).json({
    status: 'success',
    data: manga[0] as Manga | undefined
  })
}
