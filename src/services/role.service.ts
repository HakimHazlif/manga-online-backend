import { BaseService } from '../core/base.service'
import { Roles } from '../entities/roles.entity'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class RolesService extends BaseService<Roles> {
  constructor(
    protected readonly roleRepository: IBaseRepository<Roles, RepositoryConfig>
  ) {
    super(roleRepository, 'roles')
  }
}
