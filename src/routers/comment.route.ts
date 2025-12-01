import express from 'express'
import {
  authController,
  commentController,
  permissionsController
} from '../config/instances'
import { setPaginationSortation } from '../middlewares/query.middleware'
import { restrictToUser } from '../middlewares/protect.middleware'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import { CreateCommentDto } from '../dtos/comment/create-comment.dto'
import { UpdateCommentDto } from '../dtos/comment/update-comment.dto'
import { CommentImage } from '../utils/ImageUploader.class'
import replyRouter from './reply.route'

const commentImage = new CommentImage()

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
    permissionsController.restrictTo('add_comment'),
    commentImage.uploadCommentImages,
    commentImage.resizeCommentImages,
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
    permissionsController.restrictTo('edit_comment'),
    commentImage.uploadCommentImages,
    commentImage.resizeCommentImages,
    commentController.updateOwnComment
  )
  .delete(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionsController.restrictTo('edit_comment'),
    commentController.deleteOwnComment
  )

// by role paramas
router
  .route('/admin')
  .get(
    authController.authProtect,
    validRequiredParams(),
    permissionsController.restrictTo('view_all_comments'),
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
    permissionsController.restrictTo('edit_comment'),
    restrictToUser,
    commentController.updateCommentStatusByAdmin
  )
  .delete(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionsController.restrictTo('delete_comment'),
    restrictToUser,
    commentController.deleteCommentByAdmin
  )

router.use('/:commentId/replies', replyRouter)

export default router
