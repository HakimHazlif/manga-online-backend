import { Expose } from 'class-transformer'
import { IsOptional, IsString, Length, Matches } from 'class-validator'

export class UpdateCategoryDto {
  @Expose()
  @Length(2, 50)
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @Length(2, 50)
  @IsOptional()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string
}
