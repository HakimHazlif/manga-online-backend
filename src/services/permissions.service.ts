import { BaseService } from '../core/base.service'
import { Permissions } from '../entities/permissions.entity'
import { Repository } from 'typeorm'

export class PermissionsService extends BaseService<Permissions> {
  constructor(permissionsRepository: Repository<Permissions>) {
    super(permissionsRepository, 'permissions')
  }
}
