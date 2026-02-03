import { ormConfiguration } from '../../config/db'
import { FavoriteController } from './favorite.controller'
import { FavoriteService } from './favorite.service'

const { service: favoriteService, controller: favoriteController } =
  ormConfiguration.createModule('Favorite', FavoriteService, FavoriteController)

export { favoriteService, favoriteController }
