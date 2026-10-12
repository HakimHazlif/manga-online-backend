import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { permissionSelector } from '../../adapters/prisma/selectors/permission.selector'
import { Op } from '../../core/constants/Operators'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { BaseService } from '../../core/services/base.service'
import { IPermission } from './permission.interface'

export class PermissionsService extends BaseService<IPermission> {
  constructor(
    protected readonly permissionRepository: IBaseRepository<IPermission>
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
    const permissions = await this.permissionRepository.find({
      where: { name: Op.in(names), permissionRoles: { roleId } },
      select: {
        name: true,
        displayName: true,
        createdAt: true,
        updatedAt: true
      }
    })

    // const query = await this.ormModule.sqlQuery(
    //   `
    //     SELECT * FROM permissions p
    //     INNER JOIN permission_role pr ON p.id = pr.permission_id
    //     WHERE pr.role_id = ? AND p.name IN (?)
    //   `,
    //   [roleId, names]
    // )

    if (!permissions || !permissions.length) return null

    return permissions
  }
}
