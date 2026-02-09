import { IUser } from '../user.interface'
import { Theme } from '../enums/Theme.enum'
import { OAuthProviders } from '../oauth/enums/OAuthProviders.enum'

export class UserResponseDto {
  id: number
  providerId: string | null | undefined
  authProvider: OAuthProviders | null | undefined
  username: string
  email: string
  bio: string | null
  avatar: string | null
  theme: Theme
  notify: boolean
  roleId: number
  createdAt: Date
  updatedAt: Date
  lastLogin: Date
  password: string | null | undefined

  constructor(user: IUser, addPassword: boolean = false) {
    this.id = user.id
    this.providerId = user.providerId ? user.providerId : undefined
    this.authProvider = user.authProvider ? user.authProvider : undefined
    this.username = user.username
    this.email = user.email
    this.bio = user.bio
    this.avatar = user.avatar
    this.theme = user.theme
    this.notify = user.notify
    this.roleId = user.roleId
    this.createdAt = user.createdAt
    this.updatedAt = user.updatedAt
    this.lastLogin = user.lastLogin
    this.password = addPassword ? user.password : undefined
  }
}
