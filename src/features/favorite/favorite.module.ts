import { composer, ormModule } from '../../config/ormModule'
import { FavoriteController } from './favorite.controller'
import { FavoriteService } from './favorite.service'

const { service: favoriteService, controller: favoriteController } =
  composer.createModule('Favorite', FavoriteService, FavoriteController, {
    injectIntoService: [ormModule]
  })

export { favoriteService, favoriteController }
