import { Exclude, Expose, Type } from 'class-transformer'
import { IsInt, Max, Min } from 'class-validator'
import { FindParams } from '../../../common/filter.params'

export class FindGrowthParams extends FindParams {
  @Expose()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  months: number

  // Override the inherited properties to exclude them from the DTO, as they are not relevant for this specific query
  @Exclude()
  createdAt?: Date

  @Exclude()
  updatedAt?: Date

  @Exclude()
  createdBefore?: Date

  @Exclude()
  updatedBefore?: Date

  @Exclude()
  createdAfter?: Date

  @Exclude()
  updatedAfter?: Date
}
