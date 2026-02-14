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

export class FindUserParams {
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

  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus

  @IsOptional()
  @IsDateString()
  createdAt?: Date

  @IsOptional()
  @IsDateString()
  updatedAt?: Date

  @IsOptional()
  @IsDateString()
  lastLogin?: Date
}
