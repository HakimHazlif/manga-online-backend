import { BookmarkController } from './bookmark.controller'
import { chapterBookmarkService } from './chapter/chapterBookmark.module'
import { mangaBookmarkService } from './manga/mangaBookmark.module'

export const bookmarkController = new BookmarkController(
  mangaBookmarkService,
  chapterBookmarkService
)
