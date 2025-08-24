import { BaseService } from '../core/base.service'
import { Permissions } from '../entities/permissions.entity'
import { permissionsRepository } from '../config/instances'

export class PermissionsService extends BaseService<Permissions> {
  constructor() {
    super(permissionsRepository, 'permissions')
  }
}
