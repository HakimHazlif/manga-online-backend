import { composer } from '../../../config/ormModule'
import { MangaFavoriteController } from './mangaFavorite.controller'
import { MangaFavoriteService } from './mangaFavorite.service'

const {
  service: mangaFavoriteService,
  controller: mangaFavoriteController,
  repository: mangaFavoriteRepository
} = composer.createModule(
  'MangaFavorite',
  MangaFavoriteService,
  MangaFavoriteController
)

export {
  mangaFavoriteService,
  mangaFavoriteController,
  mangaFavoriteRepository
}
