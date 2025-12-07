import { Expose } from 'class-transformer'
import { IsNotEmpty, IsNumber, IsString } from 'class-validator'

export class DeleteCommentImagesDto {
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
