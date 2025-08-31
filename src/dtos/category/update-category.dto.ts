import { IsOptional, IsString, Length } from 'class-validator'

export class UpdateCategoryDto {
  @Length(2, 50)
  @IsOptional()
  @IsString()
  name?: string

  @Length(2, 50)
  @IsOptional()
  @IsString()
  slug?: string
}
