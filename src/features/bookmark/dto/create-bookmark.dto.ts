import { Expose } from 'class-transformer'
import { IsEnum, IsOptional } from 'class-validator'
import { BookmarkStatus } from '../enums/BookmarkStatus'

export class CreateOrUpdateBookmarkDto {
  @Expose()
  @IsOptional()
  @IsEnum(BookmarkStatus)
  status: BookmarkStatus
}
