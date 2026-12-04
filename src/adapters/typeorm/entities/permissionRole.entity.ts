import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique
} from 'typeorm'
import { Role } from './role.entity'
import { IPermissionRole } from '../../../features/permission/permissionRole/permissionRole.interface'
import { Permission } from './permissions.entity'

@Unique(['permissionId', 'roleId'])
@Entity('permission_role', { schema: 'manga_online' })
export class PermissionRole implements IPermissionRole {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
  id: string

  @Column('uuid', { name: 'permission_id' })
  permissionId: string

  @Column('uuid', { name: 'role_id' })
  roleId: string

  @ManyToOne(() => Permission, (permissions) => permissions.permissionRoles, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'permission_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_permission_permission_role'
    }
  ])
  permission: Permission

  @ManyToOne(() => Role, (role) => role.permissionRoles, {
    onDelete: 'CASCADE',
    onUpdate: 'NO ACTION'
  })
  @JoinColumn([
    {
      name: 'role_id',
      referencedColumnName: 'id',
      foreignKeyConstraintName: 'fk_role_permission_role'
    }
  ])
  role: Role
}
