import { pageRepository } from '../config/instances'
import { FindPageParams } from '../dtos/page/find-page.params'
import { Page } from '../entities/page.entity'
import { BaseService } from '../core/base.service'

export class PageService extends BaseService<Page> {
  constructor() {
    super(pageRepository, 'page')
  }
}
