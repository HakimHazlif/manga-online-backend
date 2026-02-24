import { IsNumber, IsOptional, IsString } from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose, Type } from 'class-transformer'

export class FindChapterParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  slug?: string

  @Expose()
  @IsOptional()
  @IsString()
  name?: string

  @Expose()
  @IsOptional()
  @IsString()
  number?: string

  @Expose()
  @IsOptional()
  @IsString()
  volume?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  views?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  mangaId?: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  userId?: number
}
