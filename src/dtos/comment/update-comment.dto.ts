import { IsEnum, IsOptional, IsString, Length } from 'class-validator'
import { PartialDTO } from '../../types/partial.dto'
import { CommentStatus } from '../../types/review-comment.type'
import { CreateCommentDto } from './create-comment.dto'
import { Expose } from 'class-transformer'

export class UpdateCommentDto implements PartialDTO<CreateCommentDto> {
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
