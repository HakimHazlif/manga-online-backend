import { Page } from '../entities/page.entity'
import { BaseService } from '../core/base.service'
import { Repository } from 'typeorm'

export class PageService extends BaseService<Page> {
  constructor(pageRepository: Repository<Page>) {
    super(pageRepository, 'page')
  }
}
