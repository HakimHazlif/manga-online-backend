import { IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateCategoryDto {
  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  name: string

  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  slug: string
}
