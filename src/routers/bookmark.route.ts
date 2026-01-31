import express from 'express'
import { authController } from '../config/instances'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { CreateOrUpdateBookmarkDto } from '../dtos/bookmark/create-bookmark.dto'
import { bookmarkController } from '../modules/bookmark.module'

const router = express.Router({ mergeParams: true })

router.get('/count', bookmarkController.findMangaBookmarksCount)

router.use(authController.authProtect, validRequiredParams())

router
  .route('/')
  .get(bookmarkController.findOwnBookmark)
  .post(
    validateBodyDto(CreateOrUpdateBookmarkDto),
    bookmarkController.addToBookmarks
  )
  .delete(bookmarkController.removeFromBookmarks)
  .patch(
    validateBodyDto(CreateOrUpdateBookmarkDto),
    bookmarkController.updateBookmarkStatus
  )

export default router
