import { Expose } from 'class-transformer'
import { IsNotEmpty, IsString, Length, Matches } from 'class-validator'

export class CreateCategoryDto {
  @Expose()
  @Length(2, 50)
  @IsNotEmpty()
  @IsString()
  name: string

  @Expose()
  @Length(2, 50)
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string
}
