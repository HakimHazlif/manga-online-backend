import { Expose, Type } from 'class-transformer'
import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length
} from 'class-validator'

export class CreateCommentDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(1, 1000)
  content: string

  @Expose()
  @IsOptional()
  @IsArray()
  newImages?: string[]
}

export class CreateImagesDto {
  @Expose()
  @IsNotEmpty()
  @IsArray()
  newImages: string[]
}
