import Chapter from '../models/chapter.model'
import { addOne, deleteOne, getAll, getOne, updateOne } from './handleFactory'

export const getChapters = getAll({ Model: Chapter, tableLabel: 'chapters' })
export const getChaptersOfManga = getAll({
  Model: Chapter,
  tableLabel: 'chapters'
})
export const getTargetChapter = getOne({
  table: 'chapter',
  whereClause: 'WHERE id = ?',
  errorMessage: 'No chapter found',
  childTable: 'page',
  childWhereClause: 'WHERE chapter_id = ? ORDER BY slug ASC',
  childErrorMessage: 'No page found for this chapter'
})
export const addChapter = addOne('chapter', 'chapter', true)
export const updateChapter = updateOne('chapter', 'chapter')
export const deleteChapter = deleteOne('chapter', 'chapter', 'WHERE id = ?')
