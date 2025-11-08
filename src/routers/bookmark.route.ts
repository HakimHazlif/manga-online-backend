import express from 'express'
import { authController, bookmarkController } from '../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { CreateBookmarkDto } from '../dtos/bookmark/create-bookmark.dto'

const router = express.Router({ mergeParams: true })

router.use(authController.authProtect)

router
  .route('/')
  .post(
    validRequiredParams(),
    validateBodyDto(CreateBookmarkDto),
    bookmarkController.addBookmark
  )
  .delete(validRequiredParams(), bookmarkController.removeBookmark)

export default router
