import { BaseService } from '../../../core/base.service'
import {
  IBaseRepository,
  RepositoryConfig
} from '../../../types/base.repository'
import { IRole } from './role.interface'

export class RolesService extends BaseService<IRole> {
  constructor(
    protected readonly roleRepository: IBaseRepository<IRole, RepositoryConfig>
  ) {
    super(roleRepository, 'roles')
  }
}
