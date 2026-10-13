import { IsInt, IsOptional, Max, Min } from 'class-validator'
import { Type, ClassConstructor } from 'class-transformer'

export class PaginationParams {
  limit: number = 20
  offset: number = 0
}

export class ClientPaginationParams {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  page: number = 0
}
