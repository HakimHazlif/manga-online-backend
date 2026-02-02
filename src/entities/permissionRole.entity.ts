import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique
} from 'typeorm'
import { Roles } from './roles.entity'
import { IPermissionRole } from '../types/entities/permissionRole.interface'
import { Permission } from './permissions.entity'

@Unique(['permissionId', 'roleId'])
@Entity('permission_role', { schema: 'manga_online' })
export class PermissionRole implements IPermissionRole {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('int', { name: 'permission_id', unsigned: true })
  permissionId: number

  @Column('int', { name: 'role_id', unsigned: true })
  roleId: number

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

  @ManyToOne(() => Roles, (roles) => roles.permissionRoles, {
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
  role: Roles
}
