import { composer, ormModule } from '../../config/ormModule'
import { FavoriteController } from './favorite.controller'
import { FavoriteService } from './favorite.service'

const {
  service: favoriteService,
  controller: favoriteController,
  repository: favoriteRepository
} = composer.createModule('Favorite', FavoriteService, FavoriteController, {
  injectIntoService: [ormModule]
})

export { favoriteService, favoriteController, favoriteRepository }
