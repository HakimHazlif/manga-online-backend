import { Expose } from 'class-transformer'
import { IsOptional, IsString, IsUUID, Length, Matches } from 'class-validator'
import { SLUG_PATTERN } from '../../../utils/regex'
export class UpdateMangaDto {
  @Expose()
  @IsOptional()
  @Length(2, 250)
  @IsString()
  name: string

  @Expose()
  @IsOptional()
  @Matches(SLUG_PATTERN)
  slug: string

  @Expose()
  @IsOptional()
  @IsUUID()
  statusId: number
}
