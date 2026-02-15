import catchAsync from '../../utils/catchAsync'
import { PaginationParams } from '../../common/pagination.params'
import { SortationParams } from '../../common/sortation.params'
import AppError from '../../utils/error/AppError'
import { Op } from '../../core/constants/Operators'
import { FavoriteService } from './favorite.service'
import { IFavorite } from './favorite.interface'
import { BaseController } from '../../core/controllers/base.controller'
import { CreatedResponse } from '../../utils/response/CreateResponse'
import { OkResponseWithMetadata } from '../../utils/response/OkResponseWithMetadata'
import { OkResponse } from '../../utils/response/OkResponse'

export class FavoriteController extends BaseController<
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

  findMangaFavoritesCount = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const correctParams = ['manga', 'chapters']

    if (!correctParams.includes(currentPath))
      return next(
        new AppError('لا يمكن إيجاد الإعجابات سوى للفصول أو المانجا', 400)
      )

    const favoritesCount = await this.service.getMangaFavoritesCount(
      Number(req.params.id)
    )

    new OkResponse(res, { favoritesCount }).send()
  })
}
