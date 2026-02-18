import { composer } from '../../config/ormModule'
import { BookmarkController } from './bookmark.controller'
import { BookmarkService } from './bookmark.service'

const { service: bookmarkService, controller: bookmarkController } =
  composer.createModule('Bookmark', BookmarkService, BookmarkController)

export { bookmarkService, bookmarkController }
