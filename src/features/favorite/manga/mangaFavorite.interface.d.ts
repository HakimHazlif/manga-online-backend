import { IManga } from '../../manga/manga.interface'
import { IFavorite } from '../favorite.interface'

export interface IMangaFavorite extends IFavorite {
  mangaId: string
  manga: IManga
}
