import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { CreateOrUpdateBookmarkDto } from './dto/create-bookmark.dto'
import { BookmarkStatus } from './enums/BookmarkStatus'
import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'
import { IBookmark } from './bookmark.interface'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { BaseController } from '../../core/controllers/base.controller'
import { WhereCondition } from '../../core/ports/RepositoryOptions'
import { MangaBookmarkService } from './manga/mangaBookmark.service'
import { MangaBookmarkController } from './manga/mangaBookmark.controller'
import { ChapterBookmarkController } from './chapter/chapterBookmark.controller'
import HttpRequest from '../../common/interfaces/HttpRequest'
import { IMangaBookmark } from './manga/mangaBookmark.interface'
import { ChapterBookmarkService } from './chapter/chapterBookmark.service'
import { IChapterBookmark } from './chapter/chapterBookmark.interface'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { NextFunction, Response } from 'express'

export type RequestHandler = (
  req: HttpRequest,
  res: Response,
  next: NextFunction
) => Promise<void>

export interface UserInteractionController {
  findOneOwn: RequestHandler
  findAllOwn: RequestHandler
  getCount: RequestHandler
  addToList: RequestHandler
  removeFromList: RequestHandler
}

// Instead of creating separate route files for manga bookmark and chapter bookmark, we use this class to combine the same calculations getting help from helper methods such as specifyService, addCorrectReferenceId, and extractRightRoute
export class BookmarkController implements UserInteractionController {
  constructor(
    private readonly mangaBookmarkService: MangaBookmarkService,
    private readonly chapterBookmarkService: ChapterBookmarkService
  ) {}

  findOneOwn = catchAsync(async (req, res, next) => {
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const where = this.addCorrectReferenceId({ userId }, req)

    const item = await this.specifyService(req).findOneBy({ where })

    new OkResponse(res, item).send()
  })

  findAllOwn = catchAsync(async (req, res, next) => {
    const filters: CreateOrUpdateBookmarkDto = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams<IBookmark> = res.locals.sorting
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const [bookmarks, total] = await this.specifyService(req).findAll(
      { userId, ...filters },
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      bookmarks,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  updateStatus = catchAsync(async (req, res, next) => {
    const { bookmarkId } = req.params
    const status = req.body.status as BookmarkStatus // It is validated

    const updatedBookmark = await this.specifyService(req).update({
      where: { id: bookmarkId },
      update: {
        status
      }
    })

    new OkResponse(res, updatedBookmark).send()
  })

  // GET /api/v1/manga/[id]/bookmarks/count
  // GET /api/v1/chapters/[id]/bookmarks/count
  getCount = catchAsync(async (req, res, next) => {
    let count = await this.specifyService(req).getItemCount(req.params.id)

    new OkResponse(res, { count }).send()
  })

  addToList = catchAsync(async (req, res, next) => {
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const newCollection = this.addCorrectReferenceId(
      { userId, status: req.body?.status || BookmarkStatus.OnHold },
      req
    )

    const item = await this.specifyService(req).createOne(newCollection)

    new CreatedResponse(res, item).send()
  })

  removeFromList = catchAsync(async (req, res, next) => {
    const userId: string | undefined = req.user?.id

    if (!userId) {
      return next(new AppError('جلسة منتهية. يرجى تسجيل الدخول مجددا', 403))
    }

    const item = this.addCorrectReferenceId({ userId }, req)

    await this.specifyService(req).deleteBy(item)

    res.sendStatus(204)
  })

  // API: /api/v1/manga/ => ['', 'api', 'v1', 'manga']
  // API: /api/v1/chapters/ => ['', 'api', 'v1', 'chapters']
  private specifyService(
    req: HttpRequest
  ): MangaBookmarkService | ChapterBookmarkService {
    const reference = this.extractRightRoute(req)

    return reference === 'manga'
      ? this.mangaBookmarkService
      : this.chapterBookmarkService
  }

  private addCorrectReferenceId(
    where: WhereCondition<IMangaBookmark>,
    req: HttpRequest
  ): WhereCondition<IMangaBookmark>
  private addCorrectReferenceId(
    where: WhereCondition<IChapterBookmark>,
    req: HttpRequest
  ): WhereCondition<IChapterBookmark>
  private addCorrectReferenceId(
    where: WhereCondition<IMangaBookmark> | WhereCondition<IChapterBookmark>,
    req: HttpRequest
  ): WhereCondition<IMangaBookmark> | WhereCondition<IChapterBookmark> {
    const reference = this.extractRightRoute(req)

    return reference === 'manga'
      ? { ...where, mangaId: req.params.id }
      : { ...where, chapterId: req.params.id }
  }

  private extractRightRoute(req: HttpRequest): 'manga' | 'chapters' {
    const currentPath = req.baseUrl.split('/')
    const reference = currentPath[3]

    if (reference !== 'manga' && reference !== 'chapters')
      throw new AppError('لا يمكن إيجاد طلبك سوى للفصول أو المانجا', 400)

    return reference
  }
}
