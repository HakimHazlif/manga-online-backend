import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import { Op } from '../../core/constants/Operators'
import { FavoriteService } from './favorite.service'
import { IFavorite } from './favorite.interface'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'
import { UserInteractionController } from '../../core/controllers/userIntraction.controller'

export class FavoriteController extends UserInteractionController<
  IFavorite,
  FavoriteService
> {
  constructor(favoriteService: FavoriteService) {
    super(favoriteService)
  }

  findOwnFavorites = catchAsync(async (req, res, next) => {
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    const currentPath = req.baseUrl.split('/')[3]
    let bookmarkWere: {
      userId: number
      chapterId?: number | null
      mangaId?: number | null
    } = {
      userId: req.user!.id
    }

    if (currentPath === 'manga') bookmarkWere.chapterId = null
    else bookmarkWere.mangaId = null

    const [favorites, total] = await this.service.findAll(
      bookmarkWere,
      pagination,
      sortation
    )

    new OkResponseWithMetadata(
      res,
      favorites,
      pagination.offset,
      pagination.limit,
      total
    ).send()
  })
}
