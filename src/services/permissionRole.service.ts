import { PermissionRole } from '../entities/permissionRole.entity'
import { BaseService } from '../core/base.service'
import { Repository } from 'typeorm'

export class PermissionRoleService extends BaseService<PermissionRole> {
  constructor(permissionRoleRepository: Repository<PermissionRole>) {
    super(permissionRoleRepository, 'permission_role')
  }
}
