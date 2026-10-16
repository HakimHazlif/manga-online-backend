import {
  IsBoolean,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength
} from 'class-validator'
import { BaseFilterParams, FindParams } from '../../../common/filter.params'
import { Expose, Type } from 'class-transformer'

export class FindMangaParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  statusId?: string

  @Expose()
  @IsOptional()
  @IsString()
  author?: string

  @Expose()
  @IsOptional()
  @IsString()
  artist?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  userId?: string

  @Expose()
  @IsOptional()
  @IsBoolean()
  cover?: boolean

  @Expose()
  @IsOptional()
  @IsBoolean()
  hot?: boolean

  @Expose()
  @IsOptional()
  @IsBoolean()
  caution?: boolean

  @Expose()
  @IsOptional()
  @IsString()
  releaseDate?: string

  @Expose()
  @IsOptional()
  @Matches(/^[0-9]+$/)
  releaseBefore?: string

  @Expose()
  @IsOptional()
  @Matches(/^[0-9]+$/)
  releaseAfter?: string
}
