import { IsOptional, IsString } from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose } from 'class-transformer'

export class FindAuthorParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string
}
