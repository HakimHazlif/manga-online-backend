import { IsEnum, IsOptional } from 'class-validator'
import { BaseFilterParams } from './filter.params'

export class SortByParams implements BaseFilterParams {
  createdAt?: Date
  updatedAt?: Date
}

export class SortingParams<T = unknown> {
  @IsOptional()
  sortBy: Extract<keyof T, string> | 'createdAt' = 'createdAt'

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC'
}

export const commonSortingParams = ['createdAt', 'updatedAt']
