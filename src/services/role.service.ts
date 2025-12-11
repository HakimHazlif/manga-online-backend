import { BaseService } from '../core/base.service'
import { Permissions } from '../entities/permissions.entity'
import { Roles } from '../entities/roles.entity'
import { EntityTarget } from 'typeorm'

export class RolesService extends BaseService<Roles> {
  constructor(entity: EntityTarget<Roles>) {
    super(entity, 'roles')
  }
}
