import { Expose, Type } from 'class-transformer'
import { IsOptional, IsUUID } from 'class-validator'

export interface BaseFilterParams {
  id?: string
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
  createdAt?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  updatedAt?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  createdBefore?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  updatedBefore?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  createdAfter?: Date

  @Expose()
  @IsOptional()
  @Type(() => Date)
  updatedAfter?: Date
}
