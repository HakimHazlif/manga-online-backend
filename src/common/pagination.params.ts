import { IsInt, IsOptional, Max, Min } from 'class-validator'
import { Type, ClassConstructor, Expose } from 'class-transformer'

export class PaginationParams {
  limit: number = 20
  offset: number = 0
}

export class ClientPaginationParams {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 20

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1
}
