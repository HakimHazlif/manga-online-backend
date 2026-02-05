import {
  IBaseRepository,
  RepositoryConfig
} from '../../../core/ports/BaseRepository'
import { BaseService } from '../../../core/services/base.service'
import { IPage } from './page.interface'

export class PageService extends BaseService<IPage> {
  constructor(
    protected readonly pageRepository: IBaseRepository<IPage, RepositoryConfig>
  ) {
    super(pageRepository, 'page')
  }
}
