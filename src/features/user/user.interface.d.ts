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

  isVerified: boolean

  createdAt: Date

  updatedAt: Date

  lastLogin: Date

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
export interface TUser {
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

  role: TRole

  status: UserStatus

  refreshToken: string | null

  isVerified: boolean

  createdAt: Date

  updatedAt: Date

  lastLogin: Date

  passwordResetToken: string | null

  passwordResetExpires: Date | null

  passwordChangedAt: Date | null

  chapters: IChapter[]

  manga: IManga[]

  reactions: IReaction[]

  comments: IComment[]

  ratings: IRating[]

  posts: IPost[]

  bookmarks: IBookmark[]

  favorites: IFavorite[]
}
