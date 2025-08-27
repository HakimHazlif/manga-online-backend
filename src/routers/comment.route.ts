import express from 'express'
import { authController, commentController } from '../config/instances'
import { setPaginationSortation } from '../middlewares/query.middleware'
import { restrictTo } from '../middlewares/protect.middleware'
import {
  sanitizeBodyFields,
  validRequiredParams
} from '../middlewares/request.middleware'

const router = express.Router({ mergeParams: true })

router
  .route('/')
  .get(setPaginationSortation, commentController.getCommentsByMergedId)
  .post(
    authController.authProtect,
    validRequiredParams(),
    restrictTo('add_comment'),
    commentController.create
  )

router
  .route('/:commentId')
  .patch(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    restrictTo('edit_comment'),
    sanitizeBodyFields(['commentableType', 'commentableId', 'userId']),
    commentController.updateOwnComment
  )
  .delete(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    restrictTo('edit_comment'),
    commentController.deleteOwnComment
  )

export default router
