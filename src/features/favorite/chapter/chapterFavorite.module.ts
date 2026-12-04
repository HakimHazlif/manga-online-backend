import { composer } from '../../../config/ormModule'
import { ChapterFavoriteController } from './chapterFavorite.controller'
import { ChapterFavoriteService } from './chapterFavorite.service'

const {
  service: chapterFavoriteService,
  controller: chapterFavoriteController,
  repository: chapterFavoriteRepository
} = composer.createModule(
  'ChapterFavorite',
  ChapterFavoriteService,
  ChapterFavoriteController
)

export {
  chapterFavoriteService,
  chapterFavoriteController,
  chapterFavoriteRepository
}
