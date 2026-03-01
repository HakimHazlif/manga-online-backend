import { IsEnum, IsIn, IsOptional } from 'class-validator'

export class SortingParams {
  @IsOptional()
  sortBy: string = 'createdAt'

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC'
}
