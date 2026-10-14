import { IsOptional, IsString, IsUUID, Matches } from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose } from 'class-transformer'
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
  @IsString()
  number?: string

  @Expose()
  @IsOptional()
  @IsString()
  volume?: string

  @Expose()
  @IsOptional()
  @IsString()
  views?: number

  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId?: number

  @Expose()
  @IsOptional()
  @IsUUID()
  userId?: number
}
