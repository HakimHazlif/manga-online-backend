import express from 'express'
import { authController, bookmarkController } from '../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { CreateOrUpdateBookmarkDto } from '../dtos/bookmark/create-bookmark.dto'

const router = express.Router({ mergeParams: true })

router.use(authController.authProtect)

router
  .route('/')
  .get(validRequiredParams(), bookmarkController.findBookmark)
  .post(
    validRequiredParams(),
    validateBodyDto(CreateOrUpdateBookmarkDto),
    bookmarkController.addBookmark
  )
  .delete(validRequiredParams(), bookmarkController.removeBookmark)
  .patch(
    validRequiredParams(),
    validateBodyDto(CreateOrUpdateBookmarkDto),
    bookmarkController.updateBookmarkStatus
  )

export default router
