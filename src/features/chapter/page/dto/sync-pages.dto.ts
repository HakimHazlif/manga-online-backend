import { Expose, plainToInstance, Transform } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsUUID,
  Min,
  ValidateIf,
  ValidateNested
} from 'class-validator'
import { MAX_CHAPTER_PAGES } from '../../utils/pages.file'

/** Exactly one of `id` (keep an existing page) or `upload` (a new file). */
export class PageOrderEntryDto {
  @Expose()
  @ValidateIf((entry: PageOrderEntryDto) => entry.upload === undefined)
  @IsUUID()
  id?: string

  @Expose()
  @ValidateIf((entry: PageOrderEntryDto) => entry.id === undefined)
  @IsInt()
  @Min(0)
  upload?: number
}

const parseOrder = (value: unknown): unknown => {
  if (typeof value !== 'string') return value

  try {
    const parsed: unknown = JSON.parse(value)

    return Array.isArray(parsed)
      ? parsed.map((entry) =>
          plainToInstance(PageOrderEntryDto, entry, {
            excludeExtraneousValues: true
          })
        )
      : parsed
  } catch {
    return value // rejected by @IsArray
  }
}

/** Body of `PUT /chapters/:id/pages` (multipart/form-data). */
export class SyncPagesDto {
  @Expose()
  @Transform(({ value }) => parseOrder(value))
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(MAX_CHAPTER_PAGES)
  @ValidateNested({ each: true })
  order: PageOrderEntryDto[]
}
