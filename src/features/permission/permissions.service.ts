import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { permissionSelector } from '../../adapters/prisma/selectors/permission.selector'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { SelectConfig } from '../../core/ports/RepositoryOptions'
import { BaseService } from '../../core/services/base.service'
import { camelizeSqlResult } from '../../utils/helperFuns'
import { IPermission } from './permission.interface'

export class PermissionsService extends BaseService<IPermission> {
  constructor(
    protected readonly permissionRepository: IBaseRepository<IPermission>,
    private readonly ormModule: OrmModule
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
    const query = await this.ormModule.sqlQuery(
      `
        SELECT * FROM permissions p
        INNER JOIN permission_role pr ON p.id = pr.permission_id
        WHERE pr.role_id = ? AND p.name IN (?)
      `,
      [roleId, names]
    )

    if (!query || !query.length) return null

    return camelizeSqlResult(query)
  }
}
