import { Expose, Type } from 'class-transformer'
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  ValidateNested
} from 'class-validator'

export class CreateCommentImageDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  imageUrl: string
}

export class CreateCommentDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(1, 1000)
  content: string

  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCommentImageDto)
  images?: CreateCommentImageDto[]
}
