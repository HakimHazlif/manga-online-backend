import { Expose } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsNumber } from 'class-validator'
import { BookmarkStatus } from '../../types/bookmark.type'

export class CreateBookmarkForMangaDto {
  @Expose()
  @IsNotEmpty()
  @IsNumber()
  userId: number

  @Expose()
  @IsNotEmpty()
  @IsNumber()
  mangaId: number

  @Expose()
  @IsNotEmpty()
  @IsEnum(BookmarkStatus)
  status: BookmarkStatus
}

export class CreateBookmarkForChapterDto {
  @Expose()
  @IsNotEmpty()
  @IsNumber()
  userId: number

  @Expose()
  @IsNotEmpty()
  @IsNumber()
  mangaId: number

  @Expose()
  @IsNotEmpty()
  @IsNumber()
  chapterId: number

  @Expose()
  @IsNotEmpty()
  @IsEnum(BookmarkStatus)
  status: BookmarkStatus
}
