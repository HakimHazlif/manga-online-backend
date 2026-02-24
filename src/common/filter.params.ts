import { Expose, Type } from 'class-transformer'
import { IsDate, IsNumber, IsOptional, IsString } from 'class-validator'

export interface BaseFilterParams {
  id?: number
  createdAt?: Date
  updatedAt?: Date

  [key: string]: any // Index Signature
}

export class FindParams implements Partial<BaseFilterParams> {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  id?: number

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
