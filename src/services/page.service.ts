import { pageRepository } from '../config/instances'
import { FindPageParams } from '../dtos/page/find-page.params'
import { Page } from '../entities/page.entity'
import { BaseService } from './base.service'

export class PageService extends BaseService<Page> {
  constructor() {
    super(pageRepository, Page, 'page')
  }
}
