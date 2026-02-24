import { Expose, Type } from 'class-transformer'
import { IsNumber, IsOptional } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export class FindFavoriteParams extends FindParams {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  mangaId: number | null

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  chapterId: number | null
}
