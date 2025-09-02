import { Expose } from 'class-transformer'
import { IsOptional, IsString, Length } from 'class-validator'

export class UpdateCategoryDto {
  @Expose()
  @Length(2, 50)
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @Length(2, 50)
  @IsOptional()
  @IsString()
  slug?: string
}
