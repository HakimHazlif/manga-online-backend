import { Request, Response } from 'express'
import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'

export const getChapters = async (req: Request, res: Response) => {
  const page =
    req.query.page && typeof Number(req.query.page) === 'number'
      ? getOffsetByPageParam(Number(req.query.page))
      : 0

  const [chapters] = await pool.query(
    `
      SELECT * FROM chapter
      LIMIT 20 OFFSET ?;
    `,
    [page]
  )

  if (!chapters || (Array.isArray(chapters) && chapters.length === 0))
    res.status(404).json({
      status: 'failed',
      message: 'chapters not found'
    })

  res.status(200).json({
    status: 'success',
    data: {
      chapters
    },
    page: page === 0 ? 1 : page / 20 + 1
  })
}
