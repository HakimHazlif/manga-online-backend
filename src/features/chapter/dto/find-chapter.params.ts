import { IsOptional, IsString } from 'class-validator'
import { BaseFilterParams } from '../../../common/filter.params'

export class FindChapterParams implements Partial<BaseFilterParams> {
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
