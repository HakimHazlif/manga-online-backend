import express from 'express'
import { bookmarkController } from './bookmark.module'
import { CreateOrUpdateBookmarkDto } from './dto/create-bookmark.dto'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router({ mergeParams: true })

router.get('/count', bookmarkController.getCount)

router.use(authController.authProtect, validRequiredParams())

router
  .route('/')
  .get(bookmarkController.findOneOwn)
  .post(
    validateBodyDto(CreateOrUpdateBookmarkDto),
    bookmarkController.addToList
  )
  .delete(bookmarkController.removeFromList)
  .patch(
    validateBodyDto(CreateOrUpdateBookmarkDto),
    bookmarkController.updateStatus
  )

export default router
