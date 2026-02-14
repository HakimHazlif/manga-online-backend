import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { BaseService } from '../../../core/services/base.service'
import { IRole } from './role.interface'

export class RolesService extends BaseService<IRole> {
  constructor(protected readonly roleRepository: IBaseRepository<IRole>) {
    super(roleRepository, 'roles')
  }
}
