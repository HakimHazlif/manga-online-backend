import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn
} from 'typeorm'
import { Chapter } from './chapter.entity'
import { Manga } from './manga.entity'
import { Rating } from './rating.entity'
import { Comment } from './comment.entity'
import { Reaction } from './reaction.entity'
import { Post } from './post.entity'
import { Bookmark } from './bookmark.entity'
import { Favorite } from './favorite.entity'
import { IUser } from '../../../features/user/user.interface'
import { Theme } from '../../../features/user/enums/Theme.enum'
import { UserStatus } from '../../../features/user/enums/UserStatus.enum'
import { OAuthProviders } from '../../../features/user/oauth/enums/OAuthProviders.enum'
import { Role } from './role.entity'

@Entity('users', { schema: 'manga_online' })
@Check(
  'chk_email_nullable',
  "('email' IS NOT NULL) OR ('provider_id' IS NOT NULL AND 'auth_provider' = 'x')"
)
export class User implements IUser {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id'
  })
  id: string

  @Column('varchar', {
    name: 'provider_id',
    nullable: true,
    length: 255,
    default: null
  })
  providerId: string | null

  @Column({
    name: 'auth_provider',
    type: 'enum',
    enum: OAuthProviders,
    default: null
  })
  authProvider: OAuthProviders | null

  @Column('varchar', { name: 'username', length: 255 })
  @Unique('users_username_unique', ['username'])
  username: string

  @Column('varchar', { name: 'email', length: 255, nullable: true })
  @Unique('users_email_unique', ['email'])
  email: string

  @Column('varchar', {
    name: 'password',
    nullable: true,
    length: 255,
    default: null
  })
  password: string | null

  @Column('varchar', {
    name: 'bio',
    nullable: true,
    length: 400,
    default: null
  })
  bio: string | null

  @Column('varchar', {
    name: 'avatar',
    nullable: true,
    length: 255,
    default: null
  })
  avatar: string | null

  @Column({ type: 'enum', enum: Theme, default: Theme.dark })
  theme: Theme

  @Column('tinyint', {
    name: 'notify',
    width: 1,
    default: 0
  })
  notify: boolean

  // Task: add a default User role to sign up handler
  @Column('uuid', {
    name: 'role_id'
  })
  roleId: string

  @Column({ type: 'enum', enum: UserStatus, default: UserStatus.active })
  status: UserStatus

  @Column('varchar', {
    name: 'refresh_token',
    nullable: true,
    length: 255,
    default: null
  })
  refreshToken: string | null

  @Column('tinyint', { name: 'is_verified', width: 1, default: 0 })
  isVerified: boolean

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

  @Column('timestamp', {
    name: 'last_login',
    default: 'CURRENT_TIMESTAMP'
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

  @OneToMany(() => Chapter, (chapter) => chapter.user)
  chapters: Chapter[]

  @OneToMany(() => Manga, (manga) => manga.user)
  manga: Manga[]

  // @OneToMany(() => CommentLikes, (commentLikes) => commentLikes.user)
  // commentLikes: CommentLikes[]

  @ManyToOne(() => Role, (role) => role.users)
  role: Role

  @OneToMany(() => Reaction, (reaction) => reaction.user)
  reactions: Reaction[]

  @OneToMany(() => Comment, (comments) => comments.user)
  comments: Comment[]

  // @OneToMany(() => ReviewReactions, (reviewReactions) => reviewReactions.user)
  // reviewReactions: ReviewReactions[]

  @OneToMany(() => Rating, (rating) => rating.user)
  ratings: Rating[]

  @OneToMany(() => Post, (post) => post.user)
  posts: Post[]

  @OneToMany(() => Bookmark, (bookmarks) => bookmarks.user)
  bookmarks: Bookmark[]

  @OneToMany(() => Favorite, (favorite) => favorite.user)
  favorites: Favorite[]
}
