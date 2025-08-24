import { pageService } from '../config/instances'
import { Page } from '../entities/page.entity'
import { PageService } from '../services/page.service'
import {
  addManyToOne,
  addOne,
  BaseController,
  deleteOne,
  getOne,
  updateOne
} from '../core/base.controller'

export class PageContoller extends BaseController<Page, PageService> {
  constructor() {
    super(pageService)
  }
}
