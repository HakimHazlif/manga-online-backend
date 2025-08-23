import { PermissionRole } from '../entities/permissionRole.entity'
import { BaseService } from './base.service'

export class PermissionRoleService extends BaseService<PermissionRole> {
  constructor() {
    super(PermissionRole, 'permission_role')
  }
}
