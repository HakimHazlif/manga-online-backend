import { commonSelector } from '../../../adapters/prisma/selectors/common.selector'
import { roleSelector } from '../../../adapters/prisma/selectors/role.selector'
import { IBaseRepository } from '../../../core/ports/BaseRepository'
import { SelectConfig } from '../../../core/ports/RepositoryOptions'
import { BaseService } from '../../../core/services/base.service'
import { IRole } from './role.interface'

export class RolesService extends BaseService<IRole> {
  constructor(protected readonly roleRepository: IBaseRepository<IRole>) {
    const selectRole: SelectConfig<IRole> = {
      ...roleSelector,
      ...commonSelector
    }
    super(roleRepository, selectRole, 'roles')
  }
}
