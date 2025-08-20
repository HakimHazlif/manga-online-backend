import { FindPageParams } from '../dtos/page/find-page.params'
import { Page } from '../entities/page.entity'
import Chapter from '../models/chapter.model'
import { MangaService } from '../services/manga.service'
import { PageService } from '../services/page.service'
import {
  addManyToOne,
  addOne,
  BaseController,
  deleteOne,
  getOne,
  updateOne
} from './handleFactory'

export class PageContoller extends BaseController<
  Page,
  PageService,
  FindPageParams
> {
  constructor() {
    super(new PageService())
  }
}

// export const getPage = getOne({
//   Model: Page
// })
// export const addPages = addManyToOne(Page, Chapter, 'pages', 'chapter_id')
// export const addOnePage = addOne(Page, 'page')
// export const updateOnePage = updateOne(Page, 'page')
// export const deleteOnePage = deleteOne(Page, 'page')
// export const deleteChapterPages = deleteOne(Page, 'page', 'chapter_id', true)
