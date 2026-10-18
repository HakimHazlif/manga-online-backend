import { IsOptional, IsString, Matches } from 'class-validator'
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
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string
}
