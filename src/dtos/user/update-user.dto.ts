import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString
} from 'class-validator'
import { Theme } from '../../types/user.types'
import { Expose } from 'class-transformer'

export class UpdateUserDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  username?: string

  @Expose()
  @IsNotEmpty()
  @IsEmail()
  email?: string

  @Expose()
  @IsString()
  bio?: string

  @Expose()
  @IsString()
  avatar?: string

  @Expose()
  @IsEnum(Theme)
  theme?: Theme

  @Expose()
  @IsNumber()
  notify?: number
}

export class UpdatedAuthDto {
  @Expose()
  @IsNumber()
  isVerified?: number

  @Expose()
  @IsString()
  passwordResetToken?: string | null

  @Expose()
  @IsDateString()
  passwordResetExpires?: Date | null

  @Expose()
  @IsDateString()
  passwordChangedAt?: Date | null

  @Expose()
  @IsDateString()
  updatedAt?: Date

  @Expose()
  @IsDateString()
  lastLogin?: Date
}
