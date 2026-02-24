import { IsNumber, IsOptional, IsString } from 'class-validator'
import { FindParams } from '../../../common/filter.params'
import { Expose, Type } from 'class-transformer'

export class FindPostParams extends FindParams {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  userId?: number

  @Expose()
  @IsOptional()
  @IsString()
  title?: string

  @Expose()
  @IsOptional()
  @IsString()
  slug?: string

  @Expose()
  @IsOptional()
  @IsString()
  status?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  mangaId: number

  @Expose()
  @IsOptional()
  @IsString()
  keywords: string
}
