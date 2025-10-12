import {
  IsDateString,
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

export class UpdateUsernameDto {
  @Expose()
  @IsNotEmpty()
  @Length(4, 150)
  @IsString()
  username: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  currentPassword: string
}

export class UpdateUserDto {
  username?: string
  providerId?: string
  bio?: string
  avatar?: string
  theme?: Theme
  notify?: number
}
