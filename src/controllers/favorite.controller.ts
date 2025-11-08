import { BaseController } from '../core/base.controller'
import { Favorite } from '../entities/favorite.entity'
import { FavoriteService } from '../services/favorite.service'

export class FavoriteController extends BaseController<
  Favorite,
  FavoriteService
> {
  constructor(favoriteService: FavoriteService) {
    super(favoriteService)
  }
}
