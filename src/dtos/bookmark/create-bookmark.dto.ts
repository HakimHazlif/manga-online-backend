import { Expose } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsNumber, IsOptional } from 'class-validator'
import { BookmarkStatus } from '../../types/bookmark.type'

export class CreateBookmarkDto {
  @Expose()
  @IsOptional()
  @IsEnum(BookmarkStatus)
  status: BookmarkStatus
}
