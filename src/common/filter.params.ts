import { Expose, Type } from 'class-transformer'
import { IsDate, IsOptional, IsUUID } from 'class-validator'

export interface BaseFilterParams {
  createdAt?: Date
  updatedAt?: Date
  createdBefore?: Date
  updatedBefore?: Date
  createdAfter?: Date
  updatedAfter?: Date
}

export type FilterParams<T> = BaseFilterParams & {
  [K in keyof T]?: T[K]
}

export class FindParams implements BaseFilterParams {
  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAt?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updatedAt?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdBefore?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updatedBefore?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  createdAfter?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  updatedAfter?: Date
}
