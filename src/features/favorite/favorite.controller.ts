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

  addToFavorites = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    // const newFavorite = {
    //   userId: req.user?.id as number,
    //   mangaId: currentPath === 'manga' ? Number(req.params.id) : Op.isNull(),
    //   chapterId:
    //     currentPath === 'chapters' ? Number(req.params.id) : Op.isNull()
    // }
    const newFavorite = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : null,
      chapterId: currentPath === 'chapters' ? Number(req.params.id) : null
    }

    const item = await this.service.createOne(newFavorite)

    new CreatedResponse(res, item).send()
  })

  findOwnFavorite = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const favoriteWhere = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : Op.isNull(),
      chapterId:
        currentPath === 'chapters' ? Number(req.params.id) : Op.isNull()
    }

    const bookmark = await this.service.findOneBy(favoriteWhere)

    new OkResponse(res, bookmark).send()
  })

  findOwnFavorites = catchAsync(async (req, res, next) => {
    const pagination: PaginationParams = res.locals.pagination
    const sortation: SortationParams = res.locals.sortation

    const currentPath = req.baseUrl.split('/')[3]
    let bookmarkWere: {
      userId: number
      chapterId?: number | null
      mangaId?: number | null
    } = {
      userId: req.user?.id as number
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

  removeFromFavorites = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const favorite = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : Op.isNull(),
      chapterId:
        currentPath === 'chapters' ? Number(req.params.id) : Op.isNull()
    }

    const item = await this.service.deleteBy(favorite)

    res.sendStatus(204)
  })
}
