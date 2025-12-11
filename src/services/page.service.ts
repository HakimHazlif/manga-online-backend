import { Page } from '../entities/page.entity'
import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'

export class PageService extends BaseService<Page> {
  constructor(entity: EntityTarget<Page>) {
    super(entity, 'page')
  }
}
