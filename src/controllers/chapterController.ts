import { NextFunction, Request, Response } from 'express'
import pool from '../database'
import { getOffsetByPageParam } from '../utils/helperFuns'
import { Chapter, Page } from '../types/chapter'
import { ResultSetHeader, RowDataPacket } from 'mysql2'

export const getChapters = async (
  req: Request,
  res: Response
): Promise<void> => {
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

export const getTargetChapter = async (
  req: Request,
  res: Response
): Promise<void> => {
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
      SELECT id, image, slug, external, created_at FROM page 
      WHERE chapter_id = ? 
      ORDER BY slug ASC
    `,
    [id]
  )

  if (!pageRows || (Array.isArray(pageRows) && pageRows.length === 0))
    res.status(404).json({
      status: 'failed',
      message: 'Pages not found'
    })

  const chapter: Chapter = {
    ...(chapterRow[0] as Chapter),
    pages: pageRows as Page[]
  }

  res.status(200).json({
    status: 'success',
    data: chapter
  })
}

const addPages =
  (id: number) => async (req: Request, res: Response, next: NextFunction) => {
    const { pages } = req.body

    const failedImages: string[] = []
    const addedIds: number[] = []

    for (const page of pages) {
      const [result] = await pool.query<ResultSetHeader>(
        `
          INSERT INTO page (image, slug, external, chapter_id)
          VALUES (?, ?, ?, ?)
        `,
        [page.image, page.slug, page.external, id]
      )

      if (!result.insertId) failedImages.push(page?.image ?? String(page.slug))
      else addedIds.push(result.insertId)
    }

    if (failedImages.length > 0)
      return res.status(400).json({
        status: 'failed',
        message: `Some pages were not added: ${failedImages.join(', ')}`
      })

    res.locals.pageIds = addedIds
    next()
  }
export const addChapter = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { name, slug, number, volume, manga_id, user_id } = req.body

  try {
    const [result] = await pool.query<ResultSetHeader>(
      `
        INSERT INTO chapter (name, slug, number, volume, manga_id, user_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [name, slug, number, volume, manga_id, user_id]
    )

    if (!result.insertId)
      res.status(400).json({
        status: 'failed',
        message: 'Chapter not added'
      })

    const chapterId = result.insertId

    await addPages(chapterId)(req, res, () => {
      res.status(201).json({
        status: 'success',
        data: {
          chapterId,
          pageIds: res.locals.pageIds || []
        }
      })
    })
  } catch (error) {
    res.status(500).json({
      status: 'failed',
      message: `Something went wrong: ${error}`
    })
  }
}

export const deleteTaregtPages = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const { id } = req.params

  try {
    const [result] = await pool.query<ResultSetHeader>(
      `
        DELETE FROM page
        WHERE chapter_id = ?
      `,
      [id]
    )

    console.log(`${result.affectedRows} pages deleted`)

    next()
  } catch (error) {
    res.status(500).json({
      status: 'failed',
      message: `Something went wrong: ${error}`
    })
  }
}

export const deleteChapter = async (
  req: Request,
  res: Response
): Promise<void> => {
  const { id } = req.params

  try {
    const [result] = await pool.query<ResultSetHeader>(
      `
        DELETE FROM chapter
        WHERE id = ?
      `,
      [id]
    )

    if (result.affectedRows === 0)
      res.status(404).json({
        status: 'failed',
        message: `Chapter with id ${id} not found`
      })

    res.status(200).json({
      status: 'success',
      message: `Chapter with id ${id} deleted successfully`
    })
  } catch (error) {
    res.status(500).json({
      status: 'failed',
      message: `Something went wrong: ${error}`
    })
  }
}
