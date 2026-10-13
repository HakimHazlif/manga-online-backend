import { IsOptional, IsString, Matches } from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose } from 'class-transformer'
import { trim } from 'validator'

export class FindCategoryParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  // TODO: apply the same regex to all slug fields to other DTOs
  @Expose()
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string
}
