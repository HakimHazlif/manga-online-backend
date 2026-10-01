import { IsEnum, IsIn, IsOptional } from 'class-validator'

// Task: whitelist sortBy values against the entity properties to prevent SQL injection
export class SortingParams {
  @IsOptional()
  sortBy: string = 'createdAt'

  @IsOptional()
  @IsEnum(['ASC', 'DESC'])
  sortOrder: 'ASC' | 'DESC' = 'DESC'
}
