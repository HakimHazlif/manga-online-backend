import { PageService } from './page.service'
import { BaseController } from '../../../core/base.controller'
import { IPage } from './page.interface'

export class PageController extends BaseController<IPage, PageService> {
  constructor(pageService: PageService) {
    super(pageService)
  }
}
