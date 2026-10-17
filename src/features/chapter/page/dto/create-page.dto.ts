import { Expose, Transform, Type } from 'class-transformer'
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
  IsInt,
  Min
} from 'class-validator'
import { IsPageImage } from '../../../../utils/validators/isPageImage'

export class CreatePageDto {
  @Expose()
  @Length(2, 250)
  @IsNotEmpty()
  @IsString()
  @IsPageImage()
  image: string

  @Expose()
  @IsNotEmpty()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  slug: number

  @Expose()
  @IsOptional()
  @IsBoolean()
  external: boolean
}

export class CreateSinglePageDto extends CreatePageDto {
  @Expose()
  @IsNotEmpty()
  @IsUUID()
  chapterId: string
}
