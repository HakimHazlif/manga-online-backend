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
  id: number

  @Expose()
  @IsNotEmpty()
  @IsString()
  imageUrl: string

  @Expose()
  @IsNotEmpty()
  @IsUUID()
  commentId: number
}

export class DeleteCommentImagesDto {
  @Expose()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommentImageDto)
  images: CommentImageDto[]
}
