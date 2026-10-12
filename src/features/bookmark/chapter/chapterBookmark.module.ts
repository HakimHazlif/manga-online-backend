import { composer } from '../../../config/ormModule'
import { ChapterBookmarkController } from './chapterBookmark.controller'
import { ChapterBookmarkService } from './chapterBookmark.service'

const {
  service: chapterBookmarkService,
  controller: chapterBookmarkController,
  repository: chapterBookmarkRepository
} = composer.createModule(
  'ChapterBookmark',
  ChapterBookmarkService,
  ChapterBookmarkController
)

export {
  chapterBookmarkService,
  chapterBookmarkController,
  chapterBookmarkRepository
}
