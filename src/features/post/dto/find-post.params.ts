import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches
} from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose, Type } from 'class-transformer'

export class FindPostParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsUUID()
  userId?: string

  @Expose()
  @IsOptional()
  @IsString()
  title?: string

  @Expose()
  @IsOptional()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  status?: string

  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId: string

  @Expose()
  @IsOptional()
  @IsString()
  keywords: string
}
