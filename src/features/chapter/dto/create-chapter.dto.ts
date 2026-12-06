import { Exclude, Expose, Transform, Type } from 'class-transformer'
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Length,
  Matches,
  Min,
  ValidateNested
} from 'class-validator'
import { CreatePageDto } from '../page/dto/create-page.dto'

export class CreateChapterDto {
  @Expose()
  @IsNotEmpty()
  @Length(3, 250)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string

  @Expose()
  @IsOptional()
  @Length(3, 250)
  @IsString()
  name: string | null

  @Expose()
  @IsNotEmpty()
  @Type(() => Number) // multipart/form-data sends strings
  @IsNumber() // decimals allowed (10.5)
  @Min(0)
  number: number

  @Expose()
  @IsOptional()
  @Type(() => Number) // multipart/form-data sends strings
  @IsPositive()
  @IsInt()
  volume: number | null

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  mangaId: string

  @Expose()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreatePageDto)
  @IsArray()
  @ArrayMaxSize(500)
  pages: CreatePageDto[]
}
