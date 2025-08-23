import { BaseService } from './base.service'
import { Permissions } from '../entities/permissions.entity'

export class PermissionsService extends BaseService<Permissions> {
  constructor() {
    super(Permissions, 'permissions')
  }
}
