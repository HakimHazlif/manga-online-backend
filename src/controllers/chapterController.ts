import { NextFunction, Request, Response } from 'express'
import pool from '../database'
import { ResultSetHeader, RowDataPacket } from 'mysql2'
import { addOne, deleteOne, getAll, getOne } from './handleFactory'

export const getChapters = getAll('chapter')
export const getChaptersOfManga = getAll('chapter', 'WHERE manga_id = ?', true)
export const getTargetChapter = getOne(
  'chapter',
  'WHERE id = ?',
  'page',
  'WHERE chapter_id = ? ORDER BY slug ASC'
)

export const addChapter = addOne('chapter', 'page', 'pages', 'chapter_id')

export const deleteTaregtPages = deleteOne('page', 'WHERE chapter_id = ?', true)
export const deleteChapter = deleteOne('chapter', 'WHERE id = ?')
