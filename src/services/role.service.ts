import { BaseService } from '../core/base.service'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'
import { Roles } from '../entities/roles.entity'

export class RolesService extends BaseService<Roles> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Roles), 'roles')
  }
}
