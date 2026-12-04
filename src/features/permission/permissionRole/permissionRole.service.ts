import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { SelectConfig } from '../../../core/ports/RepositoryOptions'
import { BaseService } from '../../../core/services/base.service'
import { IPermissionRole } from './permissionRole.interface'

export class PermissionRoleService extends BaseService<IPermissionRole> {
  constructor(
    protected readonly permissionRoleRepository: IBaseRepository<IPermissionRole>
  ) {
    const selectPermissionRole: SelectConfig<IPermissionRole> = {
      roleId: true,
      permissionId: true
    }
    super(permissionRoleRepository, selectPermissionRole, 'permission_role')
  }
}
