import { Expose, Transform } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches
} from 'class-validator'
import { NUMERIC_STRING, SLUG_PATTERN } from '../../../utils/regex'
import { emptyToNull, toBoolean, toIdList } from './manga-form.transforms'
import { MAX_MANGA_CATEGORIES } from './create-manga.dto'

/** Same fields as `CreateMangaDto`, all optional. `null` clears a field. */
export class UpdateMangaDto {
  @Expose()
  @IsOptional()
  @Length(2, 250)
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @Matches(SLUG_PATTERN)
  slug?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  statusId?: string

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(2, 250)
  author?: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(2, 250)
  otherNames?: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Matches(NUMERIC_STRING)
  releaseDate?: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(10, 5000)
  summary?: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(2, 250)
  artist?: string | null

  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @Length(3, 250)
  bulkStatus?: string | null

  @Expose()
  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean()
  caution?: boolean

  @Expose()
  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean()
  hot?: boolean

  /** `false` removes the cover. Uploading a file sets it to `true`. */
  @Expose()
  @Transform(toBoolean)
  @IsOptional()
  @IsBoolean()
  cover?: boolean

  /** `null` (or an empty field) clears the type. */
  @Expose()
  @Transform(emptyToNull)
  @IsOptional()
  @IsUUID()
  typeId?: string | null

  /** Replaces the whole set. Existing categories only. */
  @Expose()
  @IsOptional()
  @Transform(toIdList)
  @IsArray()
  @ArrayUnique()
  @ArrayMaxSize(MAX_MANGA_CATEGORIES)
  @IsUUID('all', { each: true })
  categoryIds?: string[]
}
