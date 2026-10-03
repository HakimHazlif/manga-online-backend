import { Expose, Type } from 'class-transformer'
import { IsOptional, IsString } from 'class-validator'

export interface BaseFilterParams {
  id?: string
  createdAt?: string
  updatedAt?: string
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
  @IsString()
  createdAt?: string

  @Expose()
  @IsOptional()
  @IsString()
  updatedAt?: string
}
