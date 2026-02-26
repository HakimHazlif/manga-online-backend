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
import { Expose, Type } from 'class-transformer'
import { FindParams } from '../../../common/filter.params'

export class FindUserParams extends FindParams {
  @IsOptional()
  @IsString()
  username?: string

  @IsOptional()
  @IsEmail()
  email?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  roleId?: number

  @IsOptional()
  @IsEnum(Theme)
  theme?: Theme

  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  notify?: boolean

  @Expose()
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus
}
