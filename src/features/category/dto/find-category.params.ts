import { IsOptional, IsString } from 'class-validator'
import { BaseFilterParams } from '../../../common/filter.params'

export class FindCategoryParams implements Partial<BaseFilterParams> {
  @IsOptional()
  @IsString()
  name?: string

  @IsOptional()
  @IsString()
  slug?: string

  @IsOptional()
  @IsString()
  createdAt?: string

  @IsOptional()
  @IsString()
  updatedAt?: string
}
