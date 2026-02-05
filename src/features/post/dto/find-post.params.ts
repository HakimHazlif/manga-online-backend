import { IsOptional, IsString } from 'class-validator'
import { BaseFilterParams } from '../../../common/filter.params'

export class FindPostParams implements Partial<BaseFilterParams> {
  @IsOptional()
  @IsString()
  userId: string

  @IsOptional()
  @IsString()
  title: string

  @IsOptional()
  @IsString()
  slug: string

  @IsOptional()
  @IsString()
  status: string

  @IsOptional()
  @IsString()
  mangaId: string

  @IsOptional()
  @IsString()
  keywords: string
}
