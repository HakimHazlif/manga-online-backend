import {
  Column,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn
} from 'typeorm'
import { PermissionRole } from './permissionRole.entity'

@Index('roles_name_unique', ['name'], { unique: true })
@Index('roles_slug_unique', ['slug'], { unique: true })
@Entity('roles', { schema: 'manga_online' })
export class Roles {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'name', unique: true, length: 255 })
  name: string

  @Column('varchar', { name: 'slug', unique: true, length: 255 })
  slug: string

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

  // @OneToMany(() => PermissionRole, (permissionRole) => permissionRole.role)
  // permissionRoles: PermissionRole[]
}
