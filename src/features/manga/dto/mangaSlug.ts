import { Expose } from 'class-transformer'
import { IsNotEmpty, Matches, MaxLength } from 'class-validator'
import { SLUG_PATTERN } from '../../../utils/regex'

export class MangaSlugParam {
  @Expose()
  @IsNotEmpty()
  @MaxLength(255)
  @Matches(SLUG_PATTERN)
  slug: string
}
