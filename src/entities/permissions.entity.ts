import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn
} from 'typeorm'
import { PermissionRole } from './permissionRole.entity'

@Index('permissions_name_unique', ['name'], { unique: true })
@Entity('permissions', { schema: 'manga_online' })
export class Permissions {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', unique: true, length: 255 })
  name: string

  @Column('varchar', { name: 'display_name', length: 255 })
  displayName: string

  @Column('timestamp', {
    name: 'created_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  createdAt: Date

  @Column('timestamp', {
    name: 'updated_at',
    default: () => 'CURRENT_TIMESTAMP'
  })
  updatedAt: Date

  // @OneToMany(
  //   () => PermissionRole,
  //   (permissionRole) => permissionRole.permission
  // )
  // permissionRoles: PermissionRole[]
}
