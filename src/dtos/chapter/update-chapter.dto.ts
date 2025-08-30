import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  Length
} from 'class-validator'
import { Expose } from 'class-transformer'

export class UpdateChapterDto {
  @Expose()
  @IsOptional()
  @Length(3, 250)
  @IsString()
  slug?: string | null

  @Expose()
  @IsOptional()
  @Length(3, 250)
  @IsString()
  name?: string | null

  @Expose()
  @IsOptional()
  @IsInt()
  @IsPositive()
  number?: number

  @Expose()
  @IsOptional()
  @IsPositive()
  @IsInt()
  volume?: number | null

  @Expose()
  @IsPositive()
  @IsInt()
  @IsOptional()
  mangaId?: number
}
