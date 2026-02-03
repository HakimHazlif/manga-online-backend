import { ormConfiguration } from '../config/db'
import { BookmarkController } from '../controllers/bookmark.controller'
import { BookmarkService } from '../services/bookmark.service'

const { service: bookmarkService, controller: bookmarkController } =
  ormConfiguration.createModule('Bookmark', BookmarkService, BookmarkController)

export { bookmarkService, bookmarkController }
