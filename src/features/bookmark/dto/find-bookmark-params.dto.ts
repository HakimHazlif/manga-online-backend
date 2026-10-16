import { Expose } from 'class-transformer'
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator'
import { BookmarkStatus } from '../enums/BookmarkStatus'
import { FindParams } from '../../../common/filter.params'

export class FindBookmarkParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsUUID()
  mangaId?: number | null

  @Expose()
  @IsOptional()
  @IsUUID()
  chapterId?: number | null

  // TODO: test this if the query is ?status=Reading&status=Completed
  @Expose()
  @IsOptional()
  @IsEnum(BookmarkStatus)
  status?: BookmarkStatus
}
