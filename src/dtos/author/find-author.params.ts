import { IsBoolean, IsOptional, IsString, MinLength } from 'class-validator'

export class FindAuthorParams {
  @IsOptional()
  @IsString()
  name?: string
}
