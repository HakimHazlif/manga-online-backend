import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Length
} from 'class-validator'
import { Theme } from '../../types/user.enum'
import { Expose } from 'class-transformer'

export class UpdateProfileDto {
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
}

export class UpdateAccountDto {
  @Expose()
  @IsOptional()
  @Length(4, 150)
  @IsString()
  username?: string
}

type Combine = UpdateAccountDto & UpdateProfileDto & { providerId?: string }

export class UpdateUserDto implements Combine {}
