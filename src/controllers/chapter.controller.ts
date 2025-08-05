import Chapter from '../models/chapter.model'
import {
  addOne,
  deleteOne,
  getAll,
  getOne,
  getOneToMany,
  updateOne
} from './handleFactory'

export const getChapters = getAll({ Model: Chapter, tableLabel: 'chapters' })
export const getChaptersOfManga = getAll({
  Model: Chapter,
  tableLabel: 'chapters'
})
export const getTargetChapter = getOneToMany({
  Model: Chapter,
  otherTable: 'page',
  joinOn: 'page.chapter_id = chapter.id',
  modelCols:
    'id, name, slug, number, volume, reviews_count, manga_id, user_id, created_at',
  joinedCols: 'id, image, slug,created_at, updated_at'
})
export const addChapter = addOne(Chapter, 'chapter', true)
export const updateChapter = updateOne('chapter', 'chapter')
export const deleteChapter = deleteOne('chapter', 'chapter', 'WHERE id = ?')
