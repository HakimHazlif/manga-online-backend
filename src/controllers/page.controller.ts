import Chapter from '../models/chapter.model'
import Page from '../models/page.model'
import {
  addManyToOne,
  addOne,
  deleteOne,
  getOne,
  updateOne
} from './handleFactory'

export const getPage = getOne({
  Model: Page
})
export const addPages = addManyToOne(Page, Chapter, 'pages', 'chapter_id')
export const addOnePage = addOne(Page, 'page')
export const updateOnePage = updateOne('page', 'page')
export const deleteOnePage = deleteOne('page', 'page', 'WHERE id = ?')
export const deleteChapterPages = deleteOne(
  'page',
  'page',
  'WHERE chapter_id = ?',
  true
)
