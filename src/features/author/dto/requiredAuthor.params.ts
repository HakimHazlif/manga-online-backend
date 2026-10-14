import { Expose } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator'
import { AuthorMangaType } from '../../../../prisma/generated/prisma'

export class RequiredAuthorManga {
  @Expose()
  @IsNotEmpty()
  @IsUUID()
  authorId: string

  @Expose()
  @IsNotEmpty()
  @IsEnum(AuthorMangaType)
  type: string
}
