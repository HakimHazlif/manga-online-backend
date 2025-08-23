import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator'
import { TFilterParams } from '../../controllers/handleFactory'

export class FindAuthorParams implements TFilterParams {
  @IsOptional()
  @IsString()
  id?: string

  @IsOptional()
  @IsString()
  name?: string
}
