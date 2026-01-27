import { BaseService } from '../core/base.service'
import { Permissions } from '../entities/permissions.entity'
import { IBaseRepository, RepositoryConfig } from '../types/base.repository'

export class PermissionsService extends BaseService<Permissions> {
  constructor(
    protected readonly permissionRepository: IBaseRepository<
      Permissions,
      RepositoryConfig
    >
  ) {
    super(permissionRepository, 'permissions')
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
