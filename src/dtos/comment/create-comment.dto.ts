import { Expose, Type } from 'class-transformer'
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUrl,
  Length,
  ValidateNested
} from 'class-validator'
import { CommentImage, CommentTypes } from '../../entities/commentImage.entity'

export class CreateCommentImageDto {
  @Expose()
  @IsNotEmpty()
  @IsEnum(CommentTypes)
  commentType: CommentTypes

  @Expose()
  @IsNotEmpty()
  @IsNumber()
  commentId: number

  @Expose()
  @IsNotEmpty()
  @IsUrl()
  imageUrl: string
}

export class CreateCommentDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  @Length(1, 1000)
  content: string

  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateCommentImageDto)
  images: CreateCommentImageDto[]
}
