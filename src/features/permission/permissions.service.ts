import { IBaseRepository } from '../../core/ports/BaseRepository'
import { OrmModule } from '../../core/ports/OrmModule'
import { BaseService } from '../../core/services/base.service'
import { camelizeSqlResult } from '../../utils/helperFuns'
import { IPermission } from './permission.interface'

export class PermissionsService extends BaseService<IPermission> {
  constructor(
    protected readonly permissionRepository: IBaseRepository<IPermission>,
    private readonly ormModule: OrmModule
  ) {
    super(permissionRepository, 'permissions')
  }

  async findPermissionByRoleId(
    roleId: number,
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
