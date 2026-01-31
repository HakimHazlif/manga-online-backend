import { ormConfiguration } from '../config/db'
import { FavoriteController } from '../controllers/favorite.controller'
import { FavoriteService } from '../services/favorite.service'

const { service: favoriteService, controller: favoriteController } =
  ormConfiguration.createModule('Author', FavoriteService, FavoriteController)

export { favoriteService, favoriteController }
