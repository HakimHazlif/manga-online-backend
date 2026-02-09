import { Expose } from 'class-transformer'
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length
} from 'class-validator'
import { Theme } from '../../../types/user.enum'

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
