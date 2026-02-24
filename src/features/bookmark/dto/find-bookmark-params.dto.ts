import { Expose, Type } from 'class-transformer'
import { IsEnum, IsNumber, IsOptional, IsString } from 'class-validator'
import { BookmarkStatus } from '../enums/BookmarkStatus'
import { FindParams } from '../../../common/filter.params'

export class FindBookmarkParams extends FindParams {
  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  mangaId?: number | null

  @Expose()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  chapterId?: number | null

  @Expose()
  @IsOptional()
  @IsEnum(BookmarkStatus)
  status?: BookmarkStatus
}
