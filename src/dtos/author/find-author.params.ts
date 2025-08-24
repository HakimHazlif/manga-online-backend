import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator'
import { BaseFilterParams } from '../../common/filter.params'

export class FindAuthorParams implements Partial<BaseFilterParams> {
  @IsOptional()
  @IsString()
  name?: string
}
