import { BaseController } from '../core/base.controller'
import { BookmarkService } from '../services/bookmark.service'
import { BookmarkStatus } from '../types/bookmark.type'
import catchAsync from '../utils/catchAsync'
import {
  CreatedResponse,
  OkResponse,
  OkResponseWithMetadata
} from '../utils/successfulResponse.class'
import { CreateOrUpdateBookmarkDto } from '../dtos/bookmark/create-bookmark.dto'
import { PaginationParams } from '../common/pagination.params'
import { SortationParams } from '../common/sortation.params'
import AppError from '../utils/appError.class'
import { IBookmark } from '../types/entities/bookmark.interface'
import { Op } from '../core/Operators'

export class BookmarkController extends BaseController<
  IBookmark,
  BookmarkService
> {
  constructor(bookmarkService: BookmarkService) {
    super(bookmarkService)
  }

  addToBookmarks = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const newBookmark = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : Op.isNull(),
      chapterId:
        currentPath === 'chapters' ? Number(req.params.id) : Op.isNull(),
      status: (req.body?.status as BookmarkStatus) || BookmarkStatus.OnHold
    }

    const item = await this.service.createOne(newBookmark)

    new CreatedResponse(res, item).send()
  })

  findOwnBookmark = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const bookmarkWere = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : Op.isNull(),
      chapterId:
        currentPath === 'chapters' ? Number(req.params.id) : Op.isNull()
    }

    const bookmark = await this.service.findOneBy(bookmarkWere)

    new OkResponse(res, bookmark).send()
  })

  findOwnBookmarks = catchAsync(async (req, res, next) => {
    const filters: CreateOrUpdateBookmarkDto = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    const currentPath = req.baseUrl.split('/')[3]
    let bookmarkWere: {
      userId: number
      chapterId?: number | null
      mangaId?: number | null
    } & CreateOrUpdateBookmarkDto = {
      userId: req.user?.id as number,
      ...filters
    }

    if (currentPath === 'manga') bookmarkWere.chapterId = null
    else bookmarkWere.mangaId = null

    const [bookmarks, total] = await this.service.findAll(
      bookmarkWere,
      pagination,
      sortation
    )

    new OkResponseWithMetadata(
      res,
      bookmarks,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  updateBookmarkStatus = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]

    const bookmarkProps = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : Op.isNull(),
      chapterId:
        currentPath === 'chapters' ? Number(req.params.id) : Op.isNull()
    }

    const bookmark = await this.service.findOneBy(bookmarkProps)

    const updatedBookmark = await this.service.update(bookmark.id, {
      status: req.body.status
    })

    new OkResponse(res, updatedBookmark).send()
  })

  removeFromBookmarks = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const bookmark = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : Op.isNull(),
      chapterId:
        currentPath === 'chapters' ? Number(req.params.id) : Op.isNull()
    }

    await this.service.deleteBy(bookmark)

    res.sendStatus(204)
  })

  findMangaBookmarksCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const correctParams = ['manga', 'chapters']

    if (!correctParams.includes(currentPath))
      return next(
        new AppError(
          'لا يمكن إيجاد الإشارات المرجعية سوى للفصول أو المانجا',
          400
        )
      )

    const bookmarksCount = await this.service.getMangaBookmarksCount(
      Number(req.params.id)
    )

    new OkResponse(res, { bookmarksCount }).send()
  })
}
