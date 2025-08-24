import { BaseService } from './base.service'
import { Permissions } from '../entities/permissions.entity'
import { Roles } from '../entities/roles.entity'
import { roleRepository } from '../config/instances'

export class RolesService extends BaseService<Roles> {
  constructor() {
    super(roleRepository, Roles, 'roles')
  }
}
