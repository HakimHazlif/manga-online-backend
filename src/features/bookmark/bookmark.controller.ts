import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { CreateOrUpdateBookmarkDto } from './dto/create-bookmark.dto'
import { BookmarkStatus } from './enums/BookmarkStatus'
import AppError from '../../utils/error/AppError'
import catchAsync from '../../utils/catchAsync'
import { IBookmark } from './bookmark.interface'
import { BookmarkService } from './bookmark.service'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { UserInteractionController } from '../../core/controllers/userIntraction.controller'

export class BookmarkController extends UserInteractionController<
  IBookmark,
  BookmarkService
> {
  constructor(protected readonly bookmarkService: BookmarkService) {
    super(bookmarkService)
  }

  findOwnBookmarks = catchAsync(async (req, res, next) => {
    const filters: CreateOrUpdateBookmarkDto = res.locals.filterQueries
    const pagination: PaginationParams = res.locals.pagination
    const sorting: SortingParams = res.locals.sorting

    if (!req.user?.id) {
      return next(new AppError('ليس لديك الإذن بالوصول إلى هذه البيانات', 403))
    }

    const currentPath = req.baseUrl.split('/')[3]
    let bookmarkWere: {
      userId: string
      chapterId?: string | null
      mangaId?: string | null
    } & CreateOrUpdateBookmarkDto = {
      userId: req.user.id,
      ...filters
    }

    if (currentPath === 'manga') bookmarkWere.chapterId = null
    else bookmarkWere.mangaId = null

    const [bookmarks, total] = await this.service.findAll(
      bookmarkWere,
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

  updateBookmarkStatus = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]

    const bookmarkProps = {
      userId: req.user?.id,
      mangaId: currentPath === 'manga' ? req.params.id : null,
      chapterId: currentPath === 'chapters' ? req.params.id : null
    }

    const bookmark = await this.service.findOneBy(bookmarkProps)

    const updatedBookmark = await this.service.update(bookmark.id, {
      status: req.body.status
    })

    new OkResponse(res, updatedBookmark).send()
  })

  // GET /api/v1/manga/[id]/bookmarks/count
  // GET /api/v1/chapters/[id]/bookmarks/count
  getBookmarkedCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')
    const currentCategory = currentPath[3]
    const correctCategories = ['manga', 'chapters']

    if (!correctCategories.includes(currentCategory))
      return next(new AppError('لا يمكن إيجاد طلبك سوى للفصول أو المانجا', 400))

    let count
    if (currentCategory === 'manga') {
      count = await this.service.getBookmarkedMangaCount(req.params.id)
    } else {
      count = await this.service.getBookmarkedChaptersCount(req.params.id)
    }

    new OkResponse(res, { count }).send()
  })
}
