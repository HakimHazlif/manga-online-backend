import express from 'express'
import { authController } from '../../config/instances'
import { favoriteController } from './favorite.module'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'

const router = express.Router({ mergeParams: true })

router.get('/count', favoriteController.findMangaFavoritesCount)

router.use(authController.authProtect, validRequiredParams())

router
  .route('/')
  .get(favoriteController.findOwnFavorite)
  .post(favoriteController.addToFavorites)
  .delete(favoriteController.removeFromFavorites)

export default router
