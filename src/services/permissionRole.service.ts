import { permissionRoleRepository } from '../config/instances'
import { PermissionRole } from '../entities/permissionRole.entity'
import { BaseService } from './base.service'

export class PermissionRoleService extends BaseService<PermissionRole> {
  constructor() {
    super(permissionRoleRepository, PermissionRole, 'permission_role')
  }
}
