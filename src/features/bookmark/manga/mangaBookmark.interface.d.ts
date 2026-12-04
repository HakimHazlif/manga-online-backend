import { IManga } from '../../manga/manga.interface'
import { IBookmark } from '../bookmark.interface'

export interface IMangaBookmark extends IBookmark {
  mangaId: string
  manga: IManga
}
