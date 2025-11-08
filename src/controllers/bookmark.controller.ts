import { BaseController } from '../core/base.controller'
import { FindBookmarkParamsDto } from '../dtos/bookmark/find-bookmark.dto'
import { Bookmark } from '../entities/bookmark.entity'
import { BookmarkService } from '../services/bookmark.service'

export class BookmarkController extends BaseController<
  Bookmark,
  BookmarkService,
  FindBookmarkParamsDto
> {
  constructor(bookmarkService: BookmarkService) {
    super(bookmarkService)
  }
}
