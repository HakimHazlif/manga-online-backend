import { Expose, Type } from 'class-transformer'
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  ValidateNested
} from 'class-validator'

export class CommentImageDto {
  @Expose()
  @IsNotEmpty()
  @IsNumber()
  id: number

  @Expose()
  @IsNotEmpty()
  @IsString()
  imageUrl: string

  @Expose()
  @IsNotEmpty()
  @IsNumber()
  commentId: number
}

export class DeleteCommentImagesDto {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommentImageDto)
  images: CommentImageDto[]
}
