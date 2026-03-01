import { Expose } from 'class-transformer'
import { IsOptional, IsString } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export class FindFavoriteParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  mangaId: number | null

  @Expose()
  @IsOptional()
  @IsString()
  chapterId: number | null
}
