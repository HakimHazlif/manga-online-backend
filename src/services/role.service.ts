import { BaseService } from '../core/base.service'
import { Permissions } from '../entities/permissions.entity'
import { Roles } from '../entities/roles.entity'
import { roleRepository } from '../config/instances'
import { Repository } from 'typeorm'

export class RolesService extends BaseService<Roles> {
  constructor(roleRepository: Repository<Roles>) {
    super(roleRepository, 'roles')
  }
}
