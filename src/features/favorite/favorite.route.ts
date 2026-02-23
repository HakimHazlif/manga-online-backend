import express from 'express'
import { favoriteController } from './favorite.module'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { authController } from '../user/auth/auth.module'

const router = express.Router({ mergeParams: true })

router.get('/count', favoriteController.getInteractionCount)

router.use(authController.authProtect, validRequiredParams())

router
  .route('/')
  .get(favoriteController.findOwn)
  .post(favoriteController.addToCollection)
  .delete(favoriteController.removeFromCollection)

export default router
