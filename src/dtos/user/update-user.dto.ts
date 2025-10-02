import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length
} from 'class-validator'
import { Theme } from '../../types/user.enum'
import { Expose } from 'class-transformer'

export class UpdateUserDto {
  @Expose()
  @IsOptional()
  @Length(4, 150)
  @IsString()
  username?: string

  @Expose()
  @IsOptional()
  @Length(5, 2000)
  @IsString()
  bio?: string

  @Expose()
  @IsOptional()
  @IsString()
  avatar?: string

  @Expose()
  @IsOptional()
  @IsEnum(Theme)
  theme?: Theme

  @Expose()
  @IsOptional()
  @IsIn([0, 1])
  @IsInt()
  notify?: number

  @Expose()
  @IsOptional()
  @IsString()
  providerId?: string
}

export class UpdateAuthDto {
  @Expose()
  @IsNumber()
  isVerified?: boolean

  @Expose()
  @IsString()
  refreshToken?: string | null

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
