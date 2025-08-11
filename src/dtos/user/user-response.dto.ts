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
import { Users } from '../../entities/users.entity'
import { Theme } from '../../types/user.types'

export class UserResponseDto {
  @IsNumber()
  @IsNotEmpty()
  id: number

  @IsNotEmpty()
  @IsString()
  username: string

  @IsNotEmpty()
  @IsEmail()
  email: string

  @IsOptional()
  bio: string | null

  @IsOptional()
  avatar: string | null

  @IsEnum(Theme)
  theme: Theme

  @IsBoolean()
  notify: boolean | null

  @IsNumber()
  roleId: number | null

  @IsDateString()
  createdAt: Date

  @IsDateString()
  updatedAt: Date

  @IsDateString()
  lastLogin: Date

  @IsString()
  @IsOptional()
  password: string | null | undefined

  constructor(user: Users, addPassword: boolean = false) {
    this.id = user.id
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
