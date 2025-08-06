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
export const updateOnePage = updateOne(Page, 'page')
export const deleteOnePage = deleteOne(Page, 'page')
export const deleteChapterPages = deleteOne(Page, 'page', 'chapter_id', true)
