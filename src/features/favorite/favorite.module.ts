import { chapterFavoriteService } from './chapter/chapterFavorite.module'
import { FavoriteController } from './favorite.controller'
import { mangaFavoriteService } from './manga/mangaFavorite.module'

export const favoriteController = new FavoriteController(
  mangaFavoriteService,
  chapterFavoriteService
)
