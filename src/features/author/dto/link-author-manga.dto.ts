import { Expose } from 'class-transformer'
import { IsEnum, IsNotEmpty, IsString, Length } from 'class-validator'
import { AuthorMangaType } from '../../../../prisma/generated/prisma'

export class LinkAuthorMangaDto {
  @Expose()
  @IsNotEmpty()
  @IsString()
  mangaId: string

  @Expose()
  @IsNotEmpty()
  @IsEnum(AuthorMangaType)
  type: AuthorMangaType
}
