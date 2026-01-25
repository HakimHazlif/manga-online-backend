import { PermissionRole } from '../entities/permissionRole.entity'
import { BaseService } from '../core/base.service'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'

export class PermissionRoleService extends BaseService<PermissionRole> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(PermissionRole), 'permission_role')
  }
}
