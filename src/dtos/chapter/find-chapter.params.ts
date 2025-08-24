import { IsOptional, IsString } from 'class-validator'
import { TFilterParams } from '../../core/base.controller'

export class FindChapterParams implements TFilterParams {
  @IsOptional()
  @IsString()
  id?: string

  @IsOptional()
  slug?: string

  @IsOptional()
  name?: string

  @IsOptional()
  number?: string

  @IsOptional()
  volume?: string

  @IsOptional()
  views?: string

  @IsOptional()
  mangaId?: string

  @IsOptional()
  userId?: string
}
