import { IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator'
import { TFilterParams } from '../../controllers/handleFactory'

export class FindPageParams implements TFilterParams {
  @IsOptional()
  @IsString()
  id?: string

  @IsOptional()
  image?: string | null

  @IsOptional()
  @IsNumber()
  slug?: number

  @IsOptional()
  @IsBoolean()
  external?: boolean

  @IsOptional()
  @IsNumber()
  chapterId?: number
}
