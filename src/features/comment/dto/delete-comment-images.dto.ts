import { Expose, Type } from 'class-transformer'
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  ValidateNested
} from 'class-validator'

export class CommentImageDto {
  @Expose()
  @IsNotEmpty()
  @IsUUID()
  id: string

  @Expose()
  @IsNotEmpty()
  @IsString()
  imageUrl: string

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  commentId: string
}

export class DeleteCommentImagesDto {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommentImageDto)
  images: CommentImageDto[]
}
