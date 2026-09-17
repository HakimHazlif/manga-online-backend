import { Expose, Type } from 'class-transformer'
import { IsDate, IsOptional, IsString } from 'class-validator'

export interface BaseFilterParams {
  id?: string
  createdAt?: Date
  updatedAt?: Date
}

export type FilterParams<T> = BaseFilterParams & {
  [K in keyof T]?: T[K]
}

export class FindParams implements BaseFilterParams {
  @Expose()
  @IsOptional()
  @IsString()
  id?: string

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
}
