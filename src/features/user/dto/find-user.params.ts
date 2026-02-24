import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString
} from 'class-validator'
import { Theme } from '../enums/Theme.enum'
import { UserStatus } from '../enums/UserStatus.enum'
import { Expose } from 'class-transformer'

export class FindUserParams {
  @Expose()
  @IsOptional()
  @IsInt()
  @IsPositive()
  id?: number

  @IsOptional()
  @IsString()
  username?: string

  @IsOptional()
  @IsEmail()
  email?: string

  @Expose()
  @IsOptional()
  @IsInt()
  @IsPositive()
  roleId?: number

  @IsOptional()
  @IsEnum(Theme)
  theme?: Theme

  @IsOptional()
  @IsBoolean()
  notify?: boolean

  @Expose()
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus

  @Expose()
  @IsOptional()
  @IsDateString()
  createdAt?: Date

  @Expose()
  @IsOptional()
  @IsDateString()
  updatedAt?: Date

  @IsOptional()
  @IsDateString()
  lastLogin?: Date
}
