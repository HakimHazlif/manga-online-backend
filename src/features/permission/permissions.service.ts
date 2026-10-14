import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { permissionSelector } from '../../adapters/prisma/selectors/permission.selector'
import { Op } from '../../core/constants/Operators'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { BaseService } from '../../core/services/base.service'
import { IPermission } from './permission.interface'
import { IPermissionRole } from './permissionRole/permissionRole.interface'

export class PermissionsService extends BaseService<IPermission> {
  constructor(
    protected readonly permissionRepository: IBaseRepository<IPermission>,
    protected readonly permissionRoleRepository: IBaseRepository<IPermissionRole>
  ) {
    const selectPermission: SelectConfig<IPermission> = {
      ...permissionSelector,
      ...commonSelector
    }
    super(permissionRepository, selectPermission, 'permissions')
  }

  async findPermissionByRoleId(
    roleId: string,
    names: string[]
  ): Promise<IPermission[] | null> {
    const candidates = await this.permissionRepository.find({
      where: { name: Op.in(names) },
      select: {
        id: true,
        name: true,
        displayName: true,
        createdAt: true,
        updatedAt: true
      }
    })

    if (candidates.length === 0) return []

    const links = await this.permissionRoleRepository.find({
      where: { roleId, permissionId: Op.in(candidates.map((p) => p.id)) },
      select: { permissionId: true }
    })

    const granted = new Set(links.map((link) => link.permissionId))

    return candidates.filter((permission) => granted.has(permission.id))
  }
}
