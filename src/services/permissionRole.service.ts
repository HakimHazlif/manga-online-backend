import { PermissionRole } from '../entities/permissionRole.entity'
import { BaseService } from '../core/base.service'
import { EntityTarget, Repository } from 'typeorm'

export class PermissionRoleService extends BaseService<PermissionRole> {
  constructor(entity: EntityTarget<PermissionRole>) {
    super(entity, 'permission_role')
  }
}
