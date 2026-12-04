import {
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MinLength
} from 'class-validator'
import { BaseFilterParams, FindParams } from '../../../common/filter.params'
import { Expose, Transform, Type } from 'class-transformer'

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
  @Transform(({ value }) => {
    if (value === 'true') return true
    if (value === 'false') return false
    return value
  })
  @IsBoolean()
  cover?: boolean

  @Expose()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true
    if (value === 'false') return false
    return value
  })
  @IsBoolean()
  hot?: boolean

  @Expose()
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true
    if (value === 'false') return false
    return value
  })
  @IsBoolean()
  caution?: boolean

  @Expose()
  @IsOptional()
  @Matches(/^[0-9]+$/)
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
