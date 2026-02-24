import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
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
  @IsString()
  slug?: string

  @Expose()
  @IsOptional()
  @IsString()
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
  @IsString()
  userId?: string

  @Expose()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  cover?: boolean | null

  @Expose()
  @IsOptional()
  @Type(() => Boolean)
  @IsBoolean()
  hot?: boolean | null

  @Expose()
  @IsOptional()
  @IsString()
  caution?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  releaseDate?: string

  @Expose()
  @IsOptional()
  @MinLength(3)
  @IsString()
  search?: string
}
