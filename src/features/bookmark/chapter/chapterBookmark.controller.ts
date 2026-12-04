import { BaseController } from '../../../core/controllers/base.controller'
import { IChapterBookmark } from './chapterBookmark.interface'
import { ChapterBookmarkService } from './chapterBookmark.service'

export class ChapterBookmarkController extends BaseController<
  IChapterBookmark,
  ChapterBookmarkService
> {
  constructor(protected readonly bookmarkService: ChapterBookmarkService) {
    super(bookmarkService)
  }
}
