import express from 'express'
import { authController, commentController } from '../config/instances'
import { setPaginationSortation } from '../middlewares/query.middleware'
import { restrictTo, restrictToUser } from '../middlewares/protect.middleware'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { CreateCommentDto } from '../dtos/comment/create-comment.dto'
import { UpdateCommentDto } from '../dtos/comment/update-comment.dto'

const router = express.Router({ mergeParams: true })

router
  .route('/')
  .get(
    validRequiredParams(),
    setPaginationSortation,
    commentController.getCommentsByEntityId
  )
  .post(
    authController.authProtect,
    validRequiredParams(),
    validateBodyDto(CreateCommentDto),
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
    validateBodyDto(UpdateCommentDto),
    restrictTo('edit_comment'),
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

// by role paramas
router
  .route('/admin')
  .get(
    authController.authProtect,
    validRequiredParams(),
    restrictTo('view_all_comments'),
    restrictToUser,
    setPaginationSortation,
    commentController.getCommentsByEntityId
  )

router
  .route('/:commentId/admin')
  .patch(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    restrictTo('edit_comment'),
    restrictToUser,
    commentController.updateCommentStatusByAdmin
  )
  .delete(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    restrictTo('delete_comment'),
    restrictToUser,
    commentController.deleteCommentByAdmin
  )

export default router
