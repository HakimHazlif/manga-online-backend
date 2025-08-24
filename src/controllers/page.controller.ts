import { Page } from '../entities/page.entity'
import { PageService } from '../services/page.service'
import { BaseController } from '../core/base.controller'

export class PageContoller extends BaseController<Page, PageService> {
  constructor(pageService: PageService) {
    super(pageService)
  }
}
