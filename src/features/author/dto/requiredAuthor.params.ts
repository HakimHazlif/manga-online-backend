import { Expose } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator'
import { AuthorMangaType } from '../../../../prisma/generated/prisma/enums'

export class RequiredAuthorManga {
  @Expose()
  @IsUUID()
  @IsNotEmpty()
  authorId: string

  @Expose()
  @IsEnum(AuthorMangaType)
  type: string
}
