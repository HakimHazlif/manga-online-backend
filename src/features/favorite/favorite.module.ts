import ormModule from '../../config/ormModule'
import { FavoriteController } from './favorite.controller'
import { FavoriteService } from './favorite.service'

const { service: favoriteService, controller: favoriteController } =
  ormModule.createModule('Favorite', FavoriteService, FavoriteController)

export { favoriteService, favoriteController }
