import { IsEmail, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator'
import { Theme } from '../enums/Theme.enum'
import { UserStatus } from '../enums/UserStatus.enum'
import { Expose } from 'class-transformer'
import { FindParams } from '../../../common/filter.params'

export class FindUserParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  username?: string

  @Expose()
  @IsOptional()
  @IsEmail()
  email?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  roleId?: string

  @Expose()
  @IsOptional()
  @IsEnum(Theme)
  theme?: Theme

  @Expose()
  @IsOptional()
  @IsString()
  notify?: boolean

  @Expose()
  @IsOptional()
  @IsEnum(UserStatus)
  status?: UserStatus
}
