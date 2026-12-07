import { IsOptional, IsString } from 'class-validator'
import { Expose } from 'class-transformer'
import { FindParams } from '../../../common/filter.params'

export class FindComictypeParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  label?: string
}
