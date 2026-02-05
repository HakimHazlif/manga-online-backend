import {
  IBaseRepository,
  RepositoryConfig
} from '../../core/ports/BaseRepository'
import { BaseService } from '../../core/services/base.service'
import { IPermission } from './permission.interface'

export class PermissionsService extends BaseService<IPermission> {
  constructor(
    protected readonly permissionRepository: IBaseRepository<
      IPermission,
      RepositoryConfig
    >
  ) {
    super(permissionRepository, 'permissions')
  }

  async findPermissionByRoleId(
    roleId: number,
    names: string[]
  ): Promise<IPermission[] | null> {
    const query = await this.repository
      .createQueryBuilder('p')
      .innerJoin('permission_role', 'pr', 'p.id = pr.permissionId')
      .where('pr.roleId = :roleId AND p.name IN (:names)', { roleId, names })
      .getMany()

    if (!query || !query.length) return null

    return query
  }
}
