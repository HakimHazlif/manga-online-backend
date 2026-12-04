import { commonSelector } from '../../../adapters/prisma/selectors/common.selector'
import { pageSelector } from '../../../adapters/prisma/selectors/page.selector'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { BaseService } from '../../../core/services/base.service'
import { IPage } from './page.interface'

export class PageService extends BaseService<IPage> {
  constructor(protected readonly pageRepository: IBaseRepository<IPage>) {
    const selectPage = {
      ...commonSelector,
      ...pageSelector
    }
    super(pageRepository, selectPage, 'page')
  }
}
