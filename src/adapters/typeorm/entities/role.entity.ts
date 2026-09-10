import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'
import { PermissionRole } from './permissionRole.entity'
import { IRole } from '../../../features/permission/role/role.interface'
import { User } from './users.entity'

@Index('roles_name_unique', ['name'], { unique: true })
@Index('roles_slug_unique', ['slug'], { unique: true })
@Entity('roles', { schema: 'manga_online' })
export class Role implements IRole {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
  id: string

  @Column('varchar', { name: 'name', unique: true, length: 255 })
  name: string

  @Column('varchar', { name: 'slug', unique: true, length: 255 })
  slug: string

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

  @OneToMany(() => PermissionRole, (permissionRole) => permissionRole.role)
  permissionRoles: PermissionRole[]

  @OneToMany(() => User, (user) => user.role)
  users: User[]
}
