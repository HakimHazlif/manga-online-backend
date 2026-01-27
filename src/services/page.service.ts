import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { IPage } from '../types/entities/page.interface'

export class PageService extends BaseService<IPage> {
  constructor(
    protected readonly pageRepository: IBaseRepository<IPage, RepositoryConfig>
  ) {
    super(pageRepository, 'page')
  }
}
