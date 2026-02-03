import { ormConfiguration } from '../config/db'
import { FavoriteController } from '../controllers/favorite.controller'
import { FavoriteService } from '../services/favorite.service'

const { service: favoriteService, controller: favoriteController } =
  ormConfiguration.createModule('Favorite', FavoriteService, FavoriteController)

export { favoriteService, favoriteController }
