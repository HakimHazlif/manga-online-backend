import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString
} from 'class-validator'
import { Theme, User } from '../../entities/user.entity'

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
  bio: string

  @IsOptional()
  avatar: string

  @IsEnum(Theme)
  theme: Theme

  @IsNumber()
  notify: number

  @IsNumber()
  role_id: number

  @IsDateString()
  created_at: Date

  @IsDateString()
  updated_at: Date

  @IsDateString()
  last_login: Date

  constructor(user: User) {
    this.id = user.id
    this.username = user.username
    this.email = user.email
    this.bio = user.bio
    this.avatar = user.avatar
    this.theme = user.theme
    this.notify = user.notify
    this.role_id = user.role_id
    this.created_at = user.created_at
    this.updated_at = user.updated_at
    this.last_login = user.last_login
  }
}
