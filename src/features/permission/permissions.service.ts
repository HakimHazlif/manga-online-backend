import { ormModule } from '../../config/ormModule'
import { IBaseRepository } from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { camelizeSqlResult } from '../../utils/helperFuns'
import { IPermission } from './permission.interface'

export class PermissionsService extends BaseService<IPermission> {
  constructor(
    protected readonly permissionRepository: IBaseRepository<IPermission>
  ) {
    super(permissionRepository, 'permissions')
  }

  async findPermissionByRoleId(
    roleId: number,
    names: string[]
  ): Promise<IPermission[] | null> {
    const query = await ormModule.sqlQuery(
      `
        SELECT * FROM permission p
        INNER JOIN permission_role pr ON p.id = pr.permission_id
        WHERE pr.role_id = ? AND p.name IN (?)
      `,
      [roleId, names]
    )

    if (!query || !query.length) return null

    return camelizeSqlResult(query)
  }
}
