import { Expose } from 'class-transformer'
import { IsEnum, IsOptional, IsString } from 'class-validator'
import { BookmarkStatus } from '../enums/BookmarkStatus'
import { FindParams } from '../../../common/filter.params'

export class FindBookmarkParams extends FindParams {
  @Expose()
  @IsOptional()
  @IsString()
  mangaId?: number | null

  @Expose()
  @IsOptional()
  @IsString()
  chapterId?: number | null

  @Expose()
  @IsOptional()
  @IsEnum(BookmarkStatus)
  status?: BookmarkStatus
}
