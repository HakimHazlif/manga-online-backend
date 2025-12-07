import express from 'express'
import {
  authController,
  commentController,
  commentImageUploader,
  permissionsController
} from '../config/instances'
import { setPaginationSortation } from '../middlewares/query.middleware'
import { restrictToUser } from '../middlewares/protect.middleware'
import {
  validateBodyDto,
  validRequiredParams
} from '../middlewares/request.middleware'
import {
  CreateCommentDto,
  CreateImagesDto
} from '../dtos/comment/create-comment.dto'
import { UpdateCommentDto } from '../dtos/comment/update-comment.dto'
import replyRouter from './reply.route'
import { DeleteCommentImagesDto } from '../dtos/comment/delete-comment-images.dto'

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
    permissionsController.restrictTo('add_comment'),
    validRequiredParams(),
    commentImageUploader.uploadCommentImages,
    commentImageUploader.resizeCommentImages,
    validateBodyDto(CreateCommentDto),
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
    permissionsController.restrictTo('edit_comment'),
    // commentImageUploader.uploadCommentImages,
    // commentImageUploader.resizeCommentImages,
    validateBodyDto(UpdateCommentDto),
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

router
  .route('/:commentId/images')
  .post(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    // add a middleware that verify if commentId really exists before adding any image in a server
    // also get images.length to prevent a user of adding more than 10 images
    permissionsController.restrictTo('edit_comment'),
    commentController.doesTheCommentExist,
    commentImageUploader.uploadCommentImages,
    commentImageUploader.resizeCommentImages,
    validateBodyDto(CreateImagesDto),
    commentController.updateCommentBycreateImages
  )
  .delete(
    authController.authProtect,
    validRequiredParams([
      { param: 'id', isNumric: true },
      { param: 'commentId', isNumric: true }
    ]),
    permissionsController.restrictTo('edit_comment'),
    commentController.doesTheCommentExist,
    validateBodyDto(DeleteCommentImagesDto),
    commentController.updateCommentBydeleteImages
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
