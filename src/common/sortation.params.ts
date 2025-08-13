import { IsEnum, IsIn, IsOptional } from 'class-validator'

export class SortationParams {
  @IsOptional()
  sortBy: string = 'createdAt'

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC'
}
