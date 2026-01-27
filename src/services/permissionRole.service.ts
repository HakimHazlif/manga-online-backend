import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'
import { IPermissionRole } from '../types/entities/permissionRole.interface'

export class PermissionRoleService extends BaseService<IPermissionRole> {
  constructor(
    protected readonly permissionRoleRepository: IBaseRepository<
      IPermissionRole,
      RepositoryConfig
    >
  ) {
    super(permissionRoleRepository, 'permission_role')
  }
}
