import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator'
import { TFilterParams } from '../../core/base.controller'

export class FindAuthorParams implements TFilterParams {
  @IsOptional()
  @IsString()
  id?: string

  @IsOptional()
  @IsString()
  name?: string
}
