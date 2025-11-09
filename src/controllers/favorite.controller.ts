import { IsNull } from 'typeorm'
import { BaseController } from '../core/base.controller'
import { Favorite } from '../entities/favorite.entity'
import { FavoriteService } from '../services/favorite.service'
import catchAsync from '../utils/catchAsync'
import { CreatedResponse, OkResponse } from '../utils/successfulResponse.class'

export class FavoriteController extends BaseController<
  Favorite,
  FavoriteService
> {
  constructor(favoriteService: FavoriteService) {
    super(favoriteService)
  }

  addToFavorites = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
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
      mangaId: currentPath === 'manga' ? Number(req.params.id) : IsNull(),
      chapterId: currentPath === 'chapters' ? Number(req.params.id) : IsNull()
    }

    const bookmark = await this.service.findOneBy(favoriteWhere)

    new OkResponse(res, bookmark).send()
  })

  removeFromFavorites = catchAsync(async (req, res, next) => {
    const currentPath = req.baseUrl.split('/')[3]
    const favorite = {
      userId: req.user?.id as number,
      mangaId: currentPath === 'manga' ? Number(req.params.id) : IsNull(),
      chapterId: currentPath === 'chapters' ? Number(req.params.id) : IsNull()
    }

    const item = await this.service.deleteBy(favorite)

    new CreatedResponse(res, item).send()
  })
}
