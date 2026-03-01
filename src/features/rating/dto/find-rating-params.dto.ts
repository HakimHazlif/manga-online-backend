import { Expose, Type } from 'class-transformer'
import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export class FindRatingParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  score: number

  @Expose()
  @IsOptional()
  @IsString()
  mangaId: number | null
}
