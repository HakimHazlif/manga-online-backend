import {
  IsBoolean,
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
  @IsString()
  cover?: boolean | null

  @Expose()
  @IsOptional()
  @IsString()
  hot?: boolean | null

  @Expose()
  @IsOptional()
  @IsString()
  caution?: string

  @Expose()
  @IsOptional()
  @IsString()
  releaseDate?: string

  @Expose()
  @IsOptional()
  @MinLength(3)
  @IsString()
  search?: string
}
