import express from 'express'
import { bookmarkController } from './bookmark.module'
import { BookmarkDto } from './dto/create-bookmark.dto'
import { validRequiredParams } from '../../middlewares/requests/validateRequestParams'
import { validateBodyDto } from '../../middlewares/requests/validateBodyDto.middleware'
import { authController } from '../user/auth/auth.module'

const router = express.Router({ mergeParams: true })

router.get('/count', bookmarkController.getCount)

router.use(authController.authProtect, validRequiredParams())

router
  .route('/')
  .get(bookmarkController.getOneOwn)
  .post(validateBodyDto(BookmarkDto), bookmarkController.addToList)
  .delete(bookmarkController.removeFromList)
  .patch(
    validateBodyDto(BookmarkDto, { allowEmptyObject: true }),
    bookmarkController.updateStatus
  )

export default router
