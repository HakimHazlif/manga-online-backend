import { Expose } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsString, IsUUID, Length } from 'class-validator'
import { AuthorMangaType } from '../../../../prisma/generated/prisma'

export class LinkAuthorMangaDto {
  @Expose()
  @IsNotEmpty()
  @IsUUID()
  mangaId: string

  @Expose()
  @IsNotEmpty()
  @IsEnum(AuthorMangaType)
  type: AuthorMangaType
}
