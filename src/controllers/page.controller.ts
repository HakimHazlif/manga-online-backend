import { PageService } from '../services/page.service'
import { BaseController } from '../core/base.controller'
import { IPage } from '../types/entities/page.interface'

export class PageContoller extends BaseController<IPage, PageService> {
  constructor(pageService: PageService) {
    super(pageService)
  }
}
