import { permissionRoleRepository } from '../config/instances'
import { PermissionRole } from '../entities/permissionRole.entity'
import { BaseService } from '../core/base.service'

export class PermissionRoleService extends BaseService<PermissionRole> {
  constructor() {
    super(permissionRoleRepository, 'permission_role')
  }
}
