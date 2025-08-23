import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator'
import { TFilterParams } from '../../controllers/handleFactory'

export class FindMangaParams implements TFilterParams {
  @IsOptional()
  @IsString()
  id?: string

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
