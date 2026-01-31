import { PageService } from '../services/page.service'
import { BaseController } from '../core/base.controller'
import { IPage } from '../types/entities/page.interface'

export class PageController extends BaseController<IPage, PageService> {
  constructor(pageService: PageService) {
    super(pageService)
  }
}
