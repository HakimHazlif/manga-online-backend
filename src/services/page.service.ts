import { Page } from '../entities/page.entity'
import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class PageService extends BaseService<Page> {
  constructor(
    protected readonly pageRepository: IBaseRepository<Page, RepositoryConfig>
  ) {
    super(pageRepository, 'page')
  }
}
