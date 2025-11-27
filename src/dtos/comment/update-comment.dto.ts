import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  ValidateNested
} from 'class-validator'
import { CommentStatus } from '../../types/commentStatus.enum'
import { Expose, Type } from 'class-transformer'
import { CreateCommentImageDto } from './create-comment.dto'

export class UpdateCommentImageDto {
  @Expose()
  @IsOptional()
  @IsNumber()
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

  @Expose()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateCommentImageDto)
  images?: UpdateCommentImageDto[]
}
