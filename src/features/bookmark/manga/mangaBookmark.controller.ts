import { BaseController } from '../../../core/controllers/base.controller'
import { IMangaBookmark } from './mangaBookmark.interface'
import { MangaBookmarkService } from './mangaBookmark.service'

export class MangaBookmarkController extends BaseController<
  IMangaBookmark,
  MangaBookmarkService
> {
  constructor(protected readonly bookmarkService: MangaBookmarkService) {
    super(bookmarkService)
  }
}
