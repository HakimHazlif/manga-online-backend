import { IsNull } from 'typeorm'
import { BaseController } from '../core/base.controller'
import { FindBookmarkParamsDto } from '../dtos/bookmark/find-bookmark.dto'
import { Bookmark } from '../entities/bookmark.entity'
import { BookmarkService } from '../services/bookmark.service'
import { BookmarkStatus } from '../types/bookmark.type'
import catchAsync from '../utils/catchAsync'
import { CreatedResponse } from '../utils/successfulResponse.class'

export class BookmarkController extends BaseController<
  Bookmark,
  BookmarkService,
  FindBookmarkParamsDto
> {
  constructor(bookmarkService: BookmarkService) {
    super(bookmarkService)
  }

  addBookmark = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const newBookmark = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : null,
      chapterId: currentPath === 'chapters' ? Number(req.params.id) : null,
      status: (req.body?.status as BookmarkStatus) || BookmarkStatus.OnHold
    }

    const item = await this.service.createOne(newBookmark)

    new CreatedResponse(res, item).send()
  })

  removeBookmark = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const newBookmark = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : IsNull(),
      chapterId: currentPath === 'chapters' ? Number(req.params.id) : IsNull(),
      status: (req.body?.status as BookmarkStatus) || BookmarkStatus.OnHold
    }

    const item = await this.service.deleteBy(newBookmark)

    new CreatedResponse(res, item).send()
  })
}
