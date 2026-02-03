import { ormConfiguration } from '../../config/db'
import { BookmarkController } from './bookmark.controller'
import { BookmarkService } from './bookmark.service'

const { service: bookmarkService, controller: bookmarkController } =
  ormConfiguration.createModule('Bookmark', BookmarkService, BookmarkController)

export { bookmarkService, bookmarkController }
