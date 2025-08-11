import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString
} from 'class-validator'
import { Theme } from '../../types/user.types'

export class UpdateUserDto {
  @IsNotEmpty()
  @IsString()
  username?: string

  @IsNotEmpty()
  @IsEmail()
  email?: string

  @IsNumber()
  isVerified?: number

  @IsString()
  bio?: string

  @IsString()
  avatar?: string

  @IsEnum(Theme)
  theme?: Theme

  @IsNumber()
  notify?: number

  @IsDateString()
  lastLogin?: Date
}
