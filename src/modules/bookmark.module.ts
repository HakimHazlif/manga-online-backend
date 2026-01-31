import { ormConfiguration } from '../config/db'
import { BookmarkController } from '../controllers/bookmark.controller'
import { BookmarkService } from '../services/bookmark.service'

const { service: bookmarkService, controller: bookmarkController } =
  ormConfiguration.createModule('Author', BookmarkService, BookmarkController)

export { bookmarkService, bookmarkController }
