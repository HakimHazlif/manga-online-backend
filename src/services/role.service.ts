import { BaseService } from './base.service'
import { Permissions } from '../entities/permissions.entity'
import { Roles } from '../entities/roles.entity'

export class RolesService extends BaseService<Roles> {
  constructor() {
    super(Roles, 'roles')
  }
}
