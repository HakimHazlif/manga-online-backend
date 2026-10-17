import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Min
} from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose, Type } from 'class-transformer'
export class FindChapterParams extends FindParams {
  @Expose()
  @IsOptional()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string

  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  number?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  volume?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  viewsMin?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  viewsMax?: number

  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  userId?: string
}
