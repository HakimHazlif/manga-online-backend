import { IUser } from '../user.interface'
import { Theme } from '../enums/Theme.enum'
import { OAuthProviders } from '../oauth/enums/OAuthProviders.enum'

export class UserResponseDto {
  id: string
  providerId: string | null | undefined
  authProvider: OAuthProviders | null | undefined
  username: string
  email: string
  bio: string | null
  avatar: string | null
  theme: Theme
  isVerified: boolean
  notify: boolean
  roleId: string
  role: { name?: string }
  createdAt: Date
  updatedAt: Date
  lastLogin: Date
  verificationToken?: string | null
  passwordChangedAt?: Date | null
  password?: string | null
  pendingEmail?: string | null

  constructor(user: IUser, addPassword: boolean = false) {
    this.id = user.id
    this.providerId = user.providerId ? user.providerId : undefined
    this.authProvider = user.authProvider ? user.authProvider : undefined
    this.username = user.username
    this.email = user.email
    this.bio = user.bio
    this.avatar = user.avatar
    this.theme = user.theme
    this.isVerified = user.isVerified
    this.notify = user.notify
    this.roleId = user.roleId
    this.createdAt = user.createdAt
    this.updatedAt = user.updatedAt
    this.lastLogin = user.lastLogin
    this.role = { name: user.role?.name }
    this.verificationToken = user.verificationToken
    this.passwordChangedAt = user.passwordChangedAt
    this.password = addPassword ? user.password : undefined
    this.pendingEmail = user.pendingEmail
  }
}
