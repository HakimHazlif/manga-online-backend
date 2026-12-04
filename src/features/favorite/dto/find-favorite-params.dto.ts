import { Expose } from 'class-transformer'
import { IsOptional, IsString, IsUUID } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

// TODO: split this DTO to diticted manga DTO and diticted chapter DTO
// Same for bookmark
export class FindFavoriteParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId: string | null

  @Expose()
  @IsOptional()
  @IsUUID()
  chapterId: string | null
}
