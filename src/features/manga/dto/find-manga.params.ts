import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator'
import { BaseFilterParams } from '../../../common/filter.params'

export class FindMangaParams implements Partial<BaseFilterParams> {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsString()
  slug?: string

  @IsOptional()
  @IsString()
  statusId?: string

  @IsOptional()
  @IsString()
  author?: string

  @IsOptional()
  @IsString()
  artist?: string

  @IsOptional()
  @IsString()
  userId?: string

  @IsOptional()
  @IsBoolean()
  cover?: string

  @IsOptional()
  @IsBoolean()
  hot?: string

  @IsOptional()
  @IsString()
  caution?: string

  @IsOptional()
  releaseDate?: string

  @IsOptional()
  @MinLength(3)
  @IsString()
  search?: string
}
