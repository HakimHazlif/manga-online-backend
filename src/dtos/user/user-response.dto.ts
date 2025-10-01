import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString
} from 'class-validator'
import { User } from '../../entities/users.entity'
import { OAuthProviders, Theme } from '../../types/user.enum'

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

  constructor(user: User, addPassword: boolean = false) {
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
