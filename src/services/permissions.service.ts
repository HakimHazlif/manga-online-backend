import { BaseService } from '../core/base.service'
import { PermissionRole } from '../entities/permissionRole.entity'
import { Permissions } from '../entities/permissions.entity'
import { EntityTarget, Repository } from 'typeorm'

export class PermissionsService extends BaseService<Permissions> {
  constructor(entity: EntityTarget<Permissions>) {
    super(entity, 'permissions')
  }

  async findPermissionByRoleId(
    roleId: number,
    names: string[]
  ): Promise<Permissions[] | null> {
    const query = await this.repository
      .createQueryBuilder('p')
      .innerJoin(PermissionRole, 'pr', 'p.id = pr.permissionId')
      .where('pr.roleId = :roleId AND p.name IN (:names)', { roleId, names })
      .getMany()

    if (!query || !query.length) return null

    return query
  }
}
