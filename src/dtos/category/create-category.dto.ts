import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, Length } from 'class-validator'

export class CreateCategoryDto {
  @Expose()
  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  name: string

  @Expose()
  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  slug: string
}
