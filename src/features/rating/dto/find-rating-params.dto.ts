import { Expose, Type } from 'class-transformer'
import {
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min
} from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export class FindRatingParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  score: number

  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId: string | null
}
