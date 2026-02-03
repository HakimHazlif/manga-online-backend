import express from 'express'
import { bookmarkController } from './bookmark.module'
import {
  validateBodyDto,
  validRequiredParams
} from '../../middlewares/request.middleware'
import { authController } from '../../config/instances'
import { CreateOrUpdateBookmarkDto } from '../../dtos/bookmark/create-bookmark.dto'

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
