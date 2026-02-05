import { Expose } from 'class-transformer'
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length
} from 'class-validator'

export class CreatePostDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(5, 255)
  title: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(5, 255)
  slug: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(5, 4000)
  content: string

  @Expose()
  @IsNotEmpty()
  @IsInt()
  userId: number

  @Expose()
  @IsOptional()
  mangaId: number | null

  @Expose()
  @IsOptional()
  @IsEnum([0, 1])
  status: number

  @Expose()
  @IsOptional()
  keywords: string | null
}
