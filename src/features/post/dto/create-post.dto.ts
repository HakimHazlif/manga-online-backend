import { Expose } from 'class-transformer'
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length
} from 'class-validator'

export class CreatePostDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(2, 255)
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
  @IsUUID()
  userId: string

  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId: string | null

  @Expose()
  @IsOptional()
  @IsEnum([0, 1])
  status: number

  @Expose()
  @IsOptional()
  keywords: string | null
}
