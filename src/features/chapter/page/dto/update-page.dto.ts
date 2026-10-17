import { Expose, Type } from 'class-transformer'
import { CreatePageDto } from './create-page.dto'
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
  Min
} from 'class-validator'
import { IsPageImage } from '../../../../utils/validators/isPageImage'

export class UpdatePageDto {
  @Expose()
  @IsOptional()
  @Length(2, 250)
  @IsString()
  @IsPageImage()
  image?: string

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  slug?: number

  @Expose()
  @IsOptional()
  @IsBoolean()
  external?: boolean
}
