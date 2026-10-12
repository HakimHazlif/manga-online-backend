import express from 'express'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { authController } from '../user/auth/auth.module'
import { favoriteController } from './favorite.module'

const router = express.Router({ mergeParams: true })

router.get('/count', favoriteController.getCount)

router.use(authController.authProtect, validRequiredParams())

router
  .route('/')
  .get(favoriteController.getOneOwn)
  .post(favoriteController.addToList)
  .delete(favoriteController.removeFromList)

export default router
