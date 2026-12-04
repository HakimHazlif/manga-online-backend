import { AuthorMangaType } from '../../../prisma/generated/prisma'
import { IAuthor } from '../author/author.interface'
import { IManga } from '../manga/manga.interface'

export interface IAuthorManaga {
  mangaId: string
  authorId: string
  type: AuthorMangaType

  manga: IManga
  author: IAuthor
}
