import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length
} from 'class-validator'

export class CreatePostDto {
  @IsNotEmpty()
  @IsString()
  @Length(5, 255)
  title: string

  @IsNotEmpty()
  @IsString()
  slug: string

  @IsNotEmpty()
  @IsString()
  content: string

  @IsNotEmpty()
  @IsNumber()
  userId: number

  @IsOptional()
  mangaId: number | null

  @IsOptional()
  @IsEnum([0, 1])
  status: number

  @IsOptional()
  keywords: string | null
}
