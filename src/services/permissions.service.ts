import { BaseService } from '../core/base.service'
import { TypeOrmRepositoryAdapter } from '../core/tpyeOrm.repository'
import { PermissionRole } from '../entities/permissionRole.entity'
import { Permissions } from '../entities/permissions.entity'

export class PermissionsService extends BaseService<Permissions> {
  constructor() {
    super(new TypeOrmRepositoryAdapter(Permissions), 'permissions')
  }

  async findPermissionByRoleId(
    roleId: number,
    names: string[]
  ): Promise<Permissions[] | null> {
    const query = await this.repository
      .createQueryBuilder('p')
      .innerJoin('permission_role', 'pr', 'p.id = pr.permissionId')
      .where('pr.roleId = :roleId AND p.name IN (:names)', { roleId, names })
      .getMany()

    if (!query || !query.length) return null

    return query
  }
}
