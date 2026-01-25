import { Page } from '../entities/page.entity'
import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class PageService extends BaseService<Page> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Page), 'page')
  }
}
