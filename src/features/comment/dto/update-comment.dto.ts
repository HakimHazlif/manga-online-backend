import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length
} from 'class-validator'
import { Expose } from 'class-transformer'
import { CommentStatus } from '../enums/CommentStatus'

export class UpdateCommentImageDto {
  @Expose()
  @IsOptional()
  @IsUUID()
  id?: number

  @Expose()
  @IsNotEmpty()
  @IsString()
  imageUrl: string
}

export class UpdateCommentDto {
  @Expose()
  @IsOptional()
  @IsString()
  @Length(1, 1000)
  content?: string

  @Expose()
  @IsEnum(CommentStatus)
  @IsOptional()
  status?: CommentStatus
}
