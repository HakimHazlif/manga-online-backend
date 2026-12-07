import { Expose, Transform } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches
} from 'class-validator'
import { NUMERIC_STRING, SLUG_PATTERN } from '../../../utils/regex'
import { emptyToNull, toBoolean, toIdList } from './manga-form.transforms'

export const MAX_MANGA_CATEGORIES = 50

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
  statusId: string

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(2, 250)
  author: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(2, 250)
  otherNames: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Matches(NUMERIC_STRING)
  releaseDate: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(10, 5000)
  summary: string | null

  @Expose()
  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean()
  cover: boolean

  @Expose()
  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean()
  hot: boolean

  @Expose()
  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean()
  caution: boolean

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(3, 250)
  bulkStatus: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(2, 250)
  artist: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @IsUUID()
  typeId: string | null

  /** Existing categories only; new ones are created through `POST /categories`. */
  @Expose()
  @IsOptional()
  @Transform(toIdList)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(MAX_MANGA_CATEGORIES)
  @IsUUID('all', { each: true })
  categoryIds?: string[]
}
