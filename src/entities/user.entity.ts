import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from 'typeorm'

export enum UserStatus {
  active = 'active',
  unactive = 'unactive'
}
export enum Theme {
  light = 'light',
  dark = 'dark'
}

@Entity()
export class User {
  @PrimaryGeneratedColumn('increment')
  id!: number

  @Column({
    type: 'varchar',
    unique: true,
    length: 255,
    nullable: false
  })
  username!: string

  @Column({
    type: 'varchar',
    unique: true,
    length: 255,
    nullable: false
  })
  email!: string

  @Column({
    type: 'varchar',
    length: 400,
    default: null
  })
  bio!: string

  @Column({
    type: 'varchar',
    length: 255,
    default: null
  })
  password!: string

  @Column({
    type: 'varchar',
    length: 255,
    default: null
  })
  avatar!: string

  @Column({
    type: 'enum',
    enum: Theme,
    default: Theme.dark
  })
  theme!: Theme

  @Column({
    type: 'tinyint',
    default: 0
  })
  notify!: number

  @Column({
    type: 'tinyint',
    default: 3
  })
  role_id!: number

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.active
  })
  status!: UserStatus

  @Column({
    type: 'varchar',
    length: 255,
    default: null
  })
  refresh_token!: string

  @Column({
    type: 'tinyint',
    default: 0
  })
  is_verified!: string

  @CreateDateColumn()
  created_at!: Date

  @UpdateDateColumn()
  updated_at!: Date

  @Column({
    default: null
  })
  last_login!: Date

  @Column({
    type: 'varchar',
    length: 255,
    default: null
  })
  password_reset_token!: string

  @Column({ type: 'varchar', length: 255, default: null })
  password_reset_expires!: string
}
