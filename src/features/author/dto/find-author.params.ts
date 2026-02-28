import { IsOptional, IsString } from 'class-validator'
import { Expose } from 'class-transformer'
import { FindParams } from '../../../common/filter.params'

export class FindAuthorParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  name?: string
}
