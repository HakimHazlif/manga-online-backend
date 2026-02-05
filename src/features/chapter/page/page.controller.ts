import { PageService } from './page.service'
import { IPage } from './page.interface'
import { BaseController } from '../../../core/controllers/base.controller'

export class PageController extends BaseController<IPage, PageService> {
  constructor(pageService: PageService) {
    super(pageService)
  }
}
