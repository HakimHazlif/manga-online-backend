import { Expose, Transform } from 'class-transformer'
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Length
} from 'class-validator'

export class CreatePageDto {
  @Expose()
  @Length(2, 250)
  @IsNotEmpty()
  @IsString()
  image: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  slug: string

  @Expose()
  @IsOptional()
  @IsIn([0, 1])
  external: number

  // @Expose()
  // @IsPositive()
  // @IsInt()
  // @IsNotEmpty()
  // chapterId: number
}
