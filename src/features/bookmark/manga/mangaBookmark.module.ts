import { composer } from '../../../config/ormModule'
import { MangaBookmarkController } from './mangaBookmark.controller'
import { MangaBookmarkService } from './mangaBookmark.service'

const {
  service: mangaBookmarkService,
  controller: mangaBookmarkController,
  repository: mangaBookmarkRepository
} = composer.createModule(
  'MangaBookmark',
  MangaBookmarkService,
  MangaBookmarkController
)

export {
  mangaBookmarkService,
  mangaBookmarkController,
  mangaBookmarkRepository
}
