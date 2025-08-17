import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { Theme, UserStatus } from '../types/user.types'

// @Unique('users_username_unique', ['username'])
// @Unique('users_email_unique', ['email'])
@Entity('users', { schema: 'manga_online' })
@Unique('users_username_unique', ['username'])
@Unique('users_email_unique', ['email'])
export class Users {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  // @Index('users_username_unique', { unique: true })
  @Column('varchar', { name: 'username', length: 255, unique: true })
  username: string

  // @Index('users_email_unique', { unique: true })
  @Column('varchar', { name: 'email', length: 255, unique: true })
  email: string

  @Column('varchar', { name: 'bio', nullable: true, length: 400 })
  bio: string | null

  @Column('varchar', { name: 'password', nullable: true, length: 255 })
  password: string | null

  @Column('varchar', { name: 'avatar', nullable: true, length: 255 })
  avatar: string | null

  @Column({ type: 'enum', enum: Theme, default: Theme.dark })
  theme: Theme

  @Column('tinyint', {
    name: 'notify',
    nullable: true,
    width: 1,
    default: () => "'0'"
  })
  notify: boolean | null

  @Column('tinyint', {
    name: 'role_id',
    nullable: true,
    unsigned: true,
    default: () => "'3'"
  })
  roleId: number | null

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.active })
  status: UserStatus

  @Column('varchar', { name: 'refresh_token', nullable: true, length: 255 })
  refreshToken: string | null

  @Column('tinyint', { name: 'is_verified', width: 1, default: () => "'0'" })
  isVerified: boolean

  @CreateDateColumn({
    type: 'timestamp',
    name: 'created_at'
  })
  createdAt: Date

  @UpdateDateColumn({
    type: 'timestamp',
    name: 'updated_at'
  })
  updatedAt: Date

  @Column('timestamp', {
    name: 'last_login',
    nullable: true,
    default: () => 'CURRENT_TIMESTAMP'
  })
  lastLogin: Date

  @Column('varchar', {
    name: 'password_reset_token',
    nullable: true,
    length: 255
  })
  passwordResetToken: string | null

  @Column('timestamp', { name: 'password_reset_expires', nullable: true })
  passwordResetExpires: Date | null

  @Column('timestamp', { name: 'password_changed_at', nullable: true })
  passwordChangedAt: Date | null

  // @OneToMany(() => Chapter, (chapter) => chapter.user)
  // chapters: Chapter[]

  // @OneToMany(() => CommentLikes, (commentLikes) => commentLikes.user)
  // commentLikes: CommentLikes[]

  // @OneToMany(
  //   () => CommentReactions,
  //   (commentReactions) => commentReactions.user
  // )
  // commentReactions: CommentReactions[]

  // @OneToMany(() => Comments, (comments) => comments.user)
  // comments: Comments[]

  // @OneToMany(() => Manga, (manga) => manga.user)
  // manga: Manga[]

  // @OneToMany(() => ReviewReactions, (reviewReactions) => reviewReactions.user)
  // reviewReactions: ReviewReactions[]

  // @OneToMany(() => Reviews, (reviews) => reviews.user)
  // reviews: Reviews[]
}
