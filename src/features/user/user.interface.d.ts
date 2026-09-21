import { IRole, TRole } from '../permission/role/role.interface'
import { Theme } from './enums/Theme.enum'
import { UserStatus } from './enums/UserStatus.enum'

export interface IUser {
  id: string

  providerId: string | null

  authProvider: OAuthProviders | null

  username: string

  email: string

  password: string | null

  bio: string | null

  avatar: string | null

  theme: Theme

  notify: boolean

  roleId: string

  status: UserStatus

  refreshToken: string | null

  refreshTokenFamily: string | null

  refreshTokenIssuedAt: Date | null

  isVerified: boolean

  createdAt: Date

  updatedAt: Date

  lastLogin: Date

  verificationToken: string | null

  pendingEmail: string | null

  emailChangeToken: string | null

  lockedUntil: Date | null

  loginAttempts: number

  passwordResetToken: string | null

  passwordResetExpires: Date | null

  passwordChangedAt: Date | null

  role: IRole

  chapters: IChapter[]

  manga: IManga[]

  reactions: IReaction[]

  comments: IComment[]

  ratings: IRating[]

  posts: IPost[]

  bookmarks: IBookmark[]

  favorites: IFavorite[]
}
