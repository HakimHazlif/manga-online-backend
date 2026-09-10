import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { PermissionRole } from './permissionRole.entity'
import { IPermission } from '../../../features/permission/permission.interface'

@Index('permissions_name_unique', ['name'], { unique: true })
@Entity('permissions', { schema: 'manga_online' })
export class Permission implements IPermission {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
  id: string

  @Column('varchar', { name: 'name', unique: true, length: 255 })
  name: string

  @Column('varchar', { name: 'display_name', length: 255 })
  displayName: string

  @CreateDateColumn({
    type: 'timestamp',
    name: 'created_at',
    insert: false,
    update: false
  })
  createdAt: Date

  @UpdateDateColumn({
    type: 'timestamp',
    name: 'updated_at',
    insert: false,
    update: false
  })
  updatedAt: Date

  @OneToMany(
    () => PermissionRole,
    (permissionRole) => permissionRole.permission
  )
  permissionRoles: PermissionRole[]
}
