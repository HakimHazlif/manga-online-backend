import {
  IBaseRepository,
  RepositoryConfig
} from '../../../core/ports/BaseRepository'
import { BaseService } from '../../../core/services/base.service'
import { IPermissionRole } from './permissionRole.interface'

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
