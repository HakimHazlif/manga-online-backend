import { IsOptional, IsString } from 'class-validator'
import { TFilterParams } from '../../core/base.controller'

export class FindCategoryParams implements TFilterParams {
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
  createdAt?: string

  @IsOptional()
  @IsString()
  updatedAt?: string
}
