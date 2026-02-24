import { IsOptional, IsString } from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose } from 'class-transformer'

export class FindCategoryParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @IsString()
  slug?: string
}
