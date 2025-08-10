import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm'
import { Chapter } from './chapter.entity'
import { CommentLikes } from './commentLikes.entity'
import { CommentReactions } from './commentReactions.entity'
import { Comments } from './comments.entity'
import { Manga } from './manga.entity'
import { ReviewReactions } from './reviewReactions.entity'
import { Reviews } from './reviews.entity'
import { Theme, UserStatus } from '../types/user.types'

@Entity('users', { schema: 'manga_online' })
export class Users {
  @PrimaryGeneratedColumn('increment', {
    type: 'int',
    name: 'id',
    unsigned: true
  })
  id: number

  @Column('varchar', { name: 'username', length: 255 })
  username: string

  @Column('varchar', { name: 'email', length: 255 })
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

  @Column('timestamp', { name: 'last_login', nullable: true })
  lastLogin: Date | null

  @Column('varchar', {
    name: 'password_reset_token',
    nullable: true,
    length: 255
  })
  passwordResetToken: string | null

  @Column('bigint', { name: 'password_reset_expires', nullable: true })
  passwordResetExpires: string | null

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
