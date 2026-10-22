import { Exclude, Expose } from 'class-transformer'
import {
  IsBoolean,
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
import { NUMERIC_STRING, SLUG_PATTERN } from '../../../utils/regex'

export class CreateMangaDto {
  @Expose()
  @IsNotEmpty()
  @Length(2, 250)
  @IsString()
  name: string

  @Expose()
  @IsNotEmpty()
  @Matches(SLUG_PATTERN)
  slug: string

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  statusId: number

  @Expose()
  @IsOptional()
  @Length(2, 250)
  author: string | null

  @Expose()
  @IsOptional()
  @Length(2, 250)
  otherNames: string | null

  @Expose()
  @IsOptional()
  @Matches(NUMERIC_STRING)
  releaseDate: string | null

  @Expose()
  @IsOptional()
  @Length(10, 5000)
  summary: string | null

  @Expose()
  @IsOptional()
  @IsBoolean()
  cover: boolean

  @Expose()
  @IsOptional()
  @IsBoolean()
  hot: boolean

  @Expose()
  @IsOptional()
  @IsBoolean()
  caution: boolean

  @Expose()
  @IsOptional()
  @Length(3, 250)
  bulkStatus: string | null

  @Expose()
  @IsOptional()
  @Length(2, 250)
  artist: string | null

  @Expose()
  @IsOptional()
  @IsUUID()
  typeId: string | null
}
