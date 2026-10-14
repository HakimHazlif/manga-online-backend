import { Expose, Transform } from 'class-transformer'
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Length,
  Matches
} from 'class-validator'

export class CreatePageDto {
  @Expose()
  @Length(2, 250)
  @IsNotEmpty()
  @IsString()
  image: string

  @Expose()
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string

  @Expose()
  @IsOptional()
  @IsIn([0, 1])
  external: number

  static createUpdateDto() {
    class UpdateDto extends CreatePageDto {
      @Expose()
      @IsOptional()
      @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      slug: string

      @Expose()
      @Length(2, 250)
      @IsOptional()
      @IsString()
      image: string
    }

    return UpdateDto
  }
}

export class CreateSinglePageDto extends CreatePageDto {
  @Expose()
  @IsNotEmpty()
  @IsUUID()
  chapterId: number
}
