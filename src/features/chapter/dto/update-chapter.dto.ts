import { Exclude, Expose } from 'class-transformer'
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Matches,
  Min,
  ValidateIf
} from 'class-validator'

export class UpdateChapterDto {
  // `null` must be rejected, which @IsOptional() would let through.
  @Expose()
  @ValidateIf((_, value) => value !== undefined)
  @IsNumber()
  @Min(0)
  number?: number

  @Expose()
  @ValidateIf((_, value) => value !== undefined)
  @Length(3, 250)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string

  @Expose()
  @IsOptional()
  @Length(3, 250)
  @IsString()
  name?: string | null

  @Expose()
  @IsOptional()
  @IsPositive()
  @IsInt()
  volume?: number | null
}
