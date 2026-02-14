import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { BaseService } from '../../../core/services/base.service'
import { IPage } from './page.interface'

export class PageService extends BaseService<IPage> {
  constructor(protected readonly pageRepository: IBaseRepository<IPage>) {
    super(pageRepository, 'page')
  }
}
