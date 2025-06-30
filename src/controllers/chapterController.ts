import { Request, Response } from 'express'
import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { Chapter, Page } from '../types/chapter'
import { RowDataPacket } from 'mysql2'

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

export const getTargetChapter = async (req: Request, res: Response) => {
  const { id } = req.params

  const [chapterRow] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, slug, name, number, volume, manga_id, created_at, updated_at FROM chapter
      WHERE chapter.id = ?
    `,
    [id]
  )

  if (!chapterRow || (Array.isArray(chapterRow) && chapterRow.length === 0))
    res.status(404).json({
      status: 'failed',
      message: 'Chapter not found'
    })

  const [pageRows] = await pool.query<RowDataPacket[]>(
    `
      SELECT id, image, slug, external FROM page 
      WHERE chapter_id = ? 
      ORDER BY slug ASC
    `,
    [id]
  )

  const chapter: Chapter = {
    ...(chapterRow[0] as Chapter),
    pages: pageRows as Page[]
  }

  res.status(200).json({
    status: 'success',
    data: chapter
  })
}
