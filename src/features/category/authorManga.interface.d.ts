import { AuthorMangaType } from '../../../prisma/generated/prisma/enums'
import { TAuthor } from '../author/author.interface'
import { TManga } from '../manga/manga.interface'

export interface TAuthorManaga {
  mangaId: String
  authorId: String
  type: AuthorMangaType

  manga: TManga
  author: TAuthor
}
