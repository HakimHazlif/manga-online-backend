import { Expose, Type } from 'class-transformer'
import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export class FindRatingParams extends FindParams {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Max(5)
  @Min(0.5)
  score: number

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  mangaId: number | null
}
