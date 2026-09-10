import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortingParams } from '../../common/sorting.params'
import { Op } from '../../core/constants/Operators'
import { FavoriteService } from './favorite.service'
import { IFavorite } from './favorite.interface'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { UserInteractionController } from '../../core/controllers/userIntraction.controller'
import AppError from '../../utils/error/AppError'

export class FavoriteController extends UserInteractionController<
  IFavorite,
  FavoriteService
> {
  constructor(favoriteService: FavoriteService) {
    super(favoriteService)
  }

  findOwnFavorites = catchAsync(async (req, res, next) => {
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
    } = {
      userId: req.user.id
    }

    if (currentPath === 'manga') bookmarkWere.chapterId = null
    else bookmarkWere.mangaId = null

    const [favorites, total] = await this.service.findAll(
      bookmarkWere,
      pagination,
      sorting
    )

    new OkResponseWithMetadata(
      res,
      favorites,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })

  // GET /api/v1/manga/[id]/favorites/count
  // GET /api/v1/chapters/[id]/favorites/count
  getFavoritesCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')
    const currentCategory = currentPath[3]
    const correctCategories = ['manga', 'chapters']

    if (!correctCategories.includes(currentCategory))
      return next(new AppError('لا يمكن إيجاد طلبك سوى للفصول أو المانجا', 400))

    let count
    if (currentCategory === 'manga') {
      count = await this.service.getFavoriteMangaCount(req.params.id)
    } else {
      count = await this.service.getFavoriteChaptersCount(req.params.id)
    }

    new OkResponse(res, { count }).send()
  })
}
