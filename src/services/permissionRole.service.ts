import { PermissionRole } from '../entities/permissionRole.entity'
import { BaseService } from '../core/base.service'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class PermissionRoleService extends BaseService<PermissionRole> {
  constructor(
    protected readonly permissionRoleRepository: IBaseRepository<
      PermissionRole,
      RepositoryConfig
    >
  ) {
    super(permissionRoleRepository, 'permission_role')
  }
}
